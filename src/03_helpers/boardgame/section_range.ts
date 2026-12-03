import type { board_game_mana_color_type } from "../../01_types/boardgame/board_game_combat_types";
import type { entity_manager_definition } from "../../02_engine/entity_manager";
import { is_walkable_board_section, section_neighbor_ids } from "./board_cells";
import { can_cross } from "./dungeon_doors";
import { find_champion_marker } from "./get_board_game_combat";

export const unlimited_move_range = 99;

export function is_unlimited_move_range(range: number | undefined): boolean {
    return range === undefined || range >= unlimited_move_range;
}

export function max_hops_for_move_range(range: number): number {
    return Math.max(0, range - 1);
}

export function champion_marker_section_id(manager: entity_manager_definition, champion_id: string): string | undefined {
    return find_champion_marker(manager, champion_id)?.components.board_game_piece?.section_id;
}

export function walkable_neighbor_map(manager: entity_manager_definition, champion_id?: string): Map<string, string[]> {
    const neighbors = new Map<string, string[]>();
    for (const e of manager.query(["board_game_section"])) {
        const section = e.components.board_game_section!;
        if (!is_walkable_board_section(section)) continue;
        const next = champion_id
            ? section_neighbor_ids(section).filter((id) => can_cross(manager, champion_id, section.section_id, id))
            : section_neighbor_ids(section);
        neighbors.set(section.section_id, next);
    }
    return neighbors;
}

export function section_hop_distance(
    manager: entity_manager_definition,
    from_id: string,
    to_id: string,
    champion_id?: string,
): number | null {
    if (from_id === to_id) return 0;
    const neighbors = walkable_neighbor_map(manager, champion_id);
    if (!neighbors.has(from_id) || !neighbors.has(to_id)) return null;
    const seen = new Set<string>([from_id]);
    const queue: { id: string; hops: number }[] = [{ id: from_id, hops: 0 }];
    while (queue.length > 0) {
        const cur = queue.shift()!;
        for (const next of neighbors.get(cur.id) ?? []) {
            if (seen.has(next)) continue;
            if (next === to_id) return cur.hops + 1;
            seen.add(next);
            queue.push({ id: next, hops: cur.hops + 1 });
        }
    }
    return null;
}

export function section_ids_with_mana_color(manager: entity_manager_definition, color: board_game_mana_color_type): Set<string> {
    const ids = new Set<string>();
    for (const e of manager.query(["board_game_piece"])) {
        const piece = e.components.board_game_piece!;
        if (piece.piece_type !== "mana_chip") continue;
        if (piece.mana_color !== color) continue;
        ids.add(piece.section_id);
    }
    return ids;
}

export function filter_sections_by_mana_color(
    manager: entity_manager_definition,
    section_ids: readonly string[],
    color?: board_game_mana_color_type,
): string[] {
    if (!color) return [...section_ids];
    const with_color = section_ids_with_mana_color(manager, color);
    return section_ids.filter((id) => with_color.has(id));
}

export function sections_in_move_range(
    manager: entity_manager_definition,
    from_section_id: string,
    range: number | undefined,
    champion_id?: string,
): string[] {
    const neighbors = walkable_neighbor_map(manager, champion_id);
    const all_ids = [...neighbors.keys()];
    if (all_ids.length === 0) return [];
    if (is_unlimited_move_range(range)) return all_ids;
    const hop_cap = max_hops_for_move_range(range ?? 0);
    if (!neighbors.has(from_section_id)) return [];
    const seen = new Map<string, number>([[from_section_id, 0]]);
    const queue = [from_section_id];
    while (queue.length > 0) {
        const cur = queue.shift()!;
        const hops = seen.get(cur) ?? 0;
        if (hops >= hop_cap) continue;
        for (const next of neighbors.get(cur) ?? []) {
            if (seen.has(next)) continue;
            seen.set(next, hops + 1);
            queue.push(next);
        }
    }
    return [...seen.keys()];
}

export function is_section_in_move_range(
    manager: entity_manager_definition,
    from_section_id: string,
    to_section_id: string,
    range: number | undefined,
    champion_id?: string,
): boolean {
    if (is_unlimited_move_range(range)) {
        return walkable_neighbor_map(manager).has(to_section_id);
    }
    const hops = section_hop_distance(manager, from_section_id, to_section_id, champion_id);
    if (hops === null) return false;
    return hops <= max_hops_for_move_range(range ?? 0);
}

export function is_champion_in_move_range(
    manager: entity_manager_definition,
    caster_champion_id: string,
    target_champion_id: string,
    range: number | undefined,
): boolean {
    if (range === 0) return caster_champion_id === target_champion_id;
    if (is_unlimited_move_range(range)) return true;
    const from_id = champion_marker_section_id(manager, caster_champion_id);
    const to_id = champion_marker_section_id(manager, target_champion_id);
    if (!from_id || !to_id) return false;
    return is_section_in_move_range(manager, from_id, to_id, range, caster_champion_id);
}
