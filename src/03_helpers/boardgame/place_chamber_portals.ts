import type { rng_definition } from "../../02_engine/rng";
import type { board_game_portal_color_type } from "../../01_types/boardgame/board_game_types";
import { board_game_portal_colors } from "./portal_colors";
import { chamber_hop_distance, hops_are_far_enough, type portal_graph_room_type } from "./portal_travel";

export type placed_portal_type = {
    section_id: string;
    color: board_game_portal_color_type;
};

export type place_chamber_portals_opts_type = {
    group_sizes: readonly number[];
    min_hops: number;
    avoid_section_id?: string;
};

function shuffle_copy<T>(items: readonly T[], rng: rng_definition): T[] {
    const out = [...items];
    for (let i = out.length - 1; i > 0; i--) {
        const j = rng.generate_int(0, i);
        const tmp = out[i];
        out[i] = out[j];
        out[j] = tmp;
    }
    return out;
}

function group_fits(rooms: readonly portal_graph_room_type[], picked: readonly string[], candidate: string, min_hops: number): boolean {
    for (const other of picked) {
        const hops = chamber_hop_distance(rooms, candidate, other);
        if (!hops_are_far_enough(hops, min_hops)) return false;
    }
    return true;
}

function pick_group(
    rooms: readonly portal_graph_room_type[],
    unused: readonly string[],
    size: number,
    min_hops: number,
    rng: rng_definition,
): string[] | null {
    if (size < 2 || unused.length < size) return null;
    for (let attempt = 0; attempt < 240; attempt++) {
        const order = shuffle_copy(unused, rng);
        const group: string[] = [];
        for (const id of order) {
            if (!group_fits(rooms, group, id, min_hops)) continue;
            group.push(id);
            if (group.length === size) return group;
        }
    }
    return null;
}

export function place_chamber_portals(
    rooms: readonly portal_graph_room_type[],
    rng: rng_definition,
    opts: place_chamber_portals_opts_type,
): placed_portal_type[] {
    const used = new Set<string>();
    const placed: placed_portal_type[] = [];
    let color_index = 0;

    for (const raw_size of opts.group_sizes) {
        const size = Math.max(2, Math.min(3, Math.floor(raw_size)));
        if (color_index >= board_game_portal_colors.length) break;
        const color = board_game_portal_colors[color_index];

        const preferred = rooms.map((r) => r.section_id).filter((id) => !used.has(id) && id !== opts.avoid_section_id);
        let group = pick_group(rooms, preferred, size, opts.min_hops, rng);
        if (!group && size === 3) {
            group = pick_group(rooms, preferred, 2, opts.min_hops, rng);
        }
        if (!group) {
            const fallback = rooms.map((r) => r.section_id).filter((id) => !used.has(id));
            group = pick_group(rooms, fallback, size, opts.min_hops, rng);
            if (!group && size === 3) {
                group = pick_group(rooms, fallback, 2, opts.min_hops, rng);
            }
        }
        if (!group) continue;

        color_index++;
        for (const section_id of group) {
            used.add(section_id);
            placed.push({ section_id, color });
        }
    }
    return placed;
}
