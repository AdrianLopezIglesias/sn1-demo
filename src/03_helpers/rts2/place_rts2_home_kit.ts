import type { entity_manager_definition } from "../../02_engine/entity_manager";
import type { rng_definition } from "../../02_engine/rng";
import type { generated_chamber_type } from "../boardgame/generate_chamber_dungeon";
import type { rts2_resource_id_type } from "../../01_types/rts2/rts2_resource_id";
import type { rts2_generator_spec_type } from "../../07_data/sim_config/rts2_scene_config";
import { sim_config } from "../../../sim_config";
import { random_point_in_rects } from "../boardgame/chamber_geometry";
import { spawn_rts_mana_generator } from "../../08_spwaners/spawn_rts_mana_generator";
import { rts2_spawner_rings } from "../../07_data/policy/spawner_rings";

type spawn_job_type = {
    resource_id: rts2_resource_id_type;
    spec: rts2_generator_spec_type;
};

export type rts2_home_kit_result_type = {
    // Every room that got a source.
    reserved: Set<string>;
    // For each home, the rooms holding sources (the same list for every home).
    kits: Map<string, string[]>;
};

function shuffle<T>(items: T[], rng: rng_definition): void {
    for (let i = items.length - 1; i > 0; i--) {
        const j = rng.generate_int(0, i);
        const held = items[i]!;
        items[i] = items[j]!;
        items[j] = held;
    }
}

// One job per source listed in the scene's generators, for every good.
function collect_jobs(): spawn_job_type[] {
    const jobs: spawn_job_type[] = [];
    const listed = sim_config.rts2.map.generators as Partial<Record<rts2_resource_id_type, readonly rts2_generator_spec_type[]>>;
    for (const [resource_id, specs] of Object.entries(listed)) {
        for (const spec of specs ?? []) {
            jobs.push({ resource_id: resource_id as rts2_resource_id_type, spec });
        }
    }
    return jobs;
}

function spawn_in_room(manager: entity_manager_definition, rng: rng_definition, room: generated_chamber_type, job: spawn_job_type): void {
    const p = random_point_in_rects(room.rects, rng, 24);
    spawn_rts_mana_generator(manager, p.x, p.y, job.resource_id, {
        kind: job.spec.kind,
        spawn_rate_hours: job.spec.spawn_rate_hours,
        max_storage: job.spec.max_storage,
        spawn_quantity: job.spec.spawn_quantity,
        spawn_progress: 1,
    });
}

// How many steps each room is from the nearest home: rooms next door are 1, the ones beyond 2, and so on.
// Rooms no path reaches are left out.
function steps_from_homes(chambers: readonly generated_chamber_type[], home_ids: ReadonlySet<string>): Map<string, number> {
    const by_id = new Map(chambers.map((room) => [room.section_id, room]));
    const steps = new Map<string, number>([...home_ids].map((id) => [id, 0]));
    const queue = [...home_ids];
    for (let index = 0; index < queue.length; index++) {
        const id = queue[index]!;
        for (const neighbor_id of by_id.get(id)?.neighbor_section_ids ?? []) {
            if (steps.has(neighbor_id) || !by_id.has(neighbor_id)) continue;
            steps.set(neighbor_id, steps.get(id)! + 1);
            queue.push(neighbor_id);
        }
    }
    return steps;
}

// The ring a room sits in. A room no path reaches goes to the ring that runs to the edge of the map.
function ring_index_of(steps: number | undefined): number {
    if (steps === undefined) return rts2_spawner_rings.findIndex((ring) => ring.to_steps === null);
    return rts2_spawner_rings.findIndex((ring) => steps >= ring.from_steps && (ring.to_steps === null || steps <= ring.to_steps));
}

// Splits count over the shares, whole numbers that add up to count: each takes its share rounded down,
// and what is left goes one at a time to the largest remainders (the inner ring first on a tie).
function split_by_share(count: number, shares: readonly number[]): number[] {
    const total = shares.reduce((sum, share) => sum + share, 0);
    if (total <= 0) return shares.map(() => 0);
    const exact = shares.map((share) => (count * share) / total);
    const counts = exact.map(Math.floor);
    let left = count - counts.reduce((sum, value) => sum + value, 0);
    const by_remainder = exact.map((value, index) => ({ index, rest: value - Math.floor(value) })).sort((a, b) => b.rest - a.rest || a.index - b.index);
    for (const { index } of by_remainder) {
        if (left <= 0) break;
        counts[index] = counts[index]! + 1;
        left -= 1;
    }
    return counts;
}

// Every good's spawners are split over the rings around the homes by each ring's share (see spawner_rings.ts),
// so most of them sit a few rooms out and none next to a home. A ring with no rooms passes its share to the others.
// Inside a ring, its rooms and its spawners are shuffled once; then the spawners fill the rooms in that order, one each.
// Only when every room of the ring holds one does the next spawner go to a room that already has one, in the same order again.
export function place_rts2_home_kits(
    manager: entity_manager_definition,
    rng: rng_definition,
    chambers: readonly generated_chamber_type[],
    homes: Iterable<generated_chamber_type>,
): rts2_home_kit_result_type {
    const home_list = [...homes];
    const home_ids = new Set(home_list.map((home) => home.section_id));
    const steps = steps_from_homes(chambers, home_ids);
    const ring_rooms: generated_chamber_type[][] = rts2_spawner_rings.map(() => []);
    for (const room of chambers) {
        if (home_ids.has(room.section_id)) continue;
        ring_rooms[ring_index_of(steps.get(room.section_id))]?.push(room);
    }
    for (const rooms of ring_rooms) shuffle(rooms, rng);
    const shares = rts2_spawner_rings.map((ring, index) => (ring_rooms[index]!.length > 0 ? ring.share : 0));

    const ring_jobs: spawn_job_type[][] = rts2_spawner_rings.map(() => []);
    const jobs_by_good = new Map<rts2_resource_id_type, spawn_job_type[]>();
    for (const job of collect_jobs()) {
        jobs_by_good.set(job.resource_id, [...(jobs_by_good.get(job.resource_id) ?? []), job]);
    }
    for (const jobs of jobs_by_good.values()) {
        const counts = split_by_share(jobs.length, shares);
        let next = 0;
        counts.forEach((count, ring_index) => {
            ring_jobs[ring_index]!.push(...jobs.slice(next, next + count));
            next += count;
        });
    }

    const used: string[] = [];
    ring_jobs.forEach((jobs, ring_index) => {
        const rooms = ring_rooms[ring_index]!;
        if (rooms.length === 0) return;
        shuffle(jobs, rng);
        jobs.forEach((job, index) => {
            const room = rooms[index % rooms.length]!;
            spawn_in_room(manager, rng, room, job);
            used.push(room.section_id);
        });
    });
    const kits = new Map<string, string[]>();
    for (const home of home_list) {
        kits.set(home.section_id, used);
    }
    return { reserved: new Set(used), kits };
}
