import type { room_theme_id_type } from "../../01_types/boardgame/room_theme_types";
import { room_theme_ids } from "../../01_types/boardgame/room_theme_types";
import { wildcard_theme_ids, themes_can_neighbor } from "../../07_data/room_theme_catalog";
import type { rng_definition } from "../../02_engine/rng";

export type theme_graph_room_type = {
    section_id: string;
    neighbor_section_ids: string[];
};

const core_themes: room_theme_id_type[] = room_theme_ids.filter((id) => !wildcard_theme_ids.includes(id));

function pick_from<T>(items: readonly T[], rng: rng_definition): T {
    return items[rng.generate_int(0, items.length - 1)];
}

function clone_domains(domains: Map<string, room_theme_id_type[]>): Map<string, room_theme_id_type[]> {
    const next = new Map<string, room_theme_id_type[]>();
    for (const [id, list] of domains) next.set(id, [...list]);
    return next;
}

function compatible(a: room_theme_id_type, b: room_theme_id_type): boolean {
    return themes_can_neighbor(a, b) || themes_can_neighbor(b, a);
}

function propagate(rooms: readonly theme_graph_room_type[], domains: Map<string, room_theme_id_type[]>): boolean {
    const by_id = new Map(rooms.map((r) => [r.section_id, r]));
    let guard = 0;
    let dirty = true;
    while (dirty && guard < 80) {
        dirty = false;
        guard += 1;
        for (const room of rooms) {
            const mine = domains.get(room.section_id) ?? [];
            if (mine.length === 0) return false;
            for (const nid of room.neighbor_section_ids) {
                if (!by_id.has(nid)) continue;
                const theirs = domains.get(nid) ?? [];
                const kept_mine = mine.filter((t) => theirs.some((u) => compatible(t, u)));
                const kept_theirs = theirs.filter((u) => mine.some((t) => compatible(t, u)));
                if (kept_mine.length === 0 || kept_theirs.length === 0) return false;
                if (kept_mine.length !== mine.length) {
                    domains.set(room.section_id, kept_mine);
                    dirty = true;
                }
                if (kept_theirs.length !== theirs.length) {
                    domains.set(nid, kept_theirs);
                    dirty = true;
                }
            }
        }
    }
    return true;
}

function lowest_entropy(domains: Map<string, room_theme_id_type[]>, assigned: Set<string>): string | null {
    let best: string | null = null;
    let best_len = Infinity;
    for (const [id, list] of domains) {
        if (assigned.has(id)) continue;
        if (list.length === 0) continue;
        if (list.length < best_len) {
            best = id;
            best_len = list.length;
        }
    }
    return best;
}

export function assign_room_themes(rooms: readonly theme_graph_room_type[], rng: rng_definition): Map<string, room_theme_id_type> {
    const assigned = new Map<string, room_theme_id_type>();
    if (rooms.length === 0) return assigned;

    const domains = new Map<string, room_theme_id_type[]>();
    for (const room of rooms) domains.set(room.section_id, [...core_themes]);
    if (!propagate(rooms, domains)) {
        for (const room of rooms) {
            assigned.set(room.section_id, pick_from(wildcard_theme_ids, rng));
        }
        return assigned;
    }

    const collapsed = new Set<string>();
    const stack: Map<string, room_theme_id_type[]>[] = [clone_domains(domains)];
    const order: string[] = [];

    while (collapsed.size < rooms.length) {
        const current = stack[stack.length - 1];
        const next_id = lowest_entropy(current, collapsed);
        if (!next_id) break;
        const options = current.get(next_id) ?? [];
        if (options.length === 0) {
            if (stack.length === 1) {
                assigned.set(next_id, pick_from(wildcard_theme_ids, rng));
                collapsed.add(next_id);
                continue;
            }
            stack.pop();
            const failed = order.pop();
            if (failed) {
                collapsed.delete(failed);
                assigned.delete(failed);
            }
            continue;
        }
        const choice = pick_from(options, rng);
        const trial = clone_domains(current);
        trial.set(next_id, [choice]);
        if (!propagate(rooms, trial)) {
            current.set(
                next_id,
                options.filter((id) => id !== choice),
            );
            continue;
        }
        stack.push(trial);
        collapsed.add(next_id);
        order.push(next_id);
        assigned.set(next_id, choice);
    }

    for (const room of rooms) {
        if (!assigned.has(room.section_id)) {
            assigned.set(room.section_id, pick_from(wildcard_theme_ids, rng));
        }
    }
    return assigned;
}
