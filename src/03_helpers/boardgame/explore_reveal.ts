import type { entity_manager_definition } from "../../02_engine/entity_manager";
import type { explore_reveal_state_type } from "../../01_types/components/explore_reveal_component";
import { section_neighbor_ids } from "./board_cells";
import { find_explorer_champion, find_explorer_marker } from "./explore_session";

export function explore_reveal_by_section(manager: entity_manager_definition): Map<string, explore_reveal_state_type> {
    const out = new Map<string, explore_reveal_state_type>();
    for (const e of manager.query(["board_game_section", "explore_reveal"])) {
        out.set(e.components.board_game_section!.section_id, e.components.explore_reveal!.state);
    }
    return out;
}

export function room_reveal_state(manager: entity_manager_definition, section_id: string): explore_reveal_state_type {
    for (const e of manager.query(["board_game_section", "explore_reveal"])) {
        if (e.components.board_game_section!.section_id !== section_id) continue;
        return e.components.explore_reveal!.state;
    }
    return "blackmask";
}

export function is_room_visible(manager: entity_manager_definition, section_id: string): boolean {
    return room_reveal_state(manager, section_id) === "visible";
}

export function is_room_blackmask(manager: entity_manager_definition, section_id: string): boolean {
    return room_reveal_state(manager, section_id) === "blackmask";
}

export function rooms_in_vision(manager: entity_manager_definition, origin_id: string, vision_range: number): Set<string> {
    const hops = Math.max(0, vision_range - 1);
    const neighbors = new Map<string, string[]>();
    for (const e of manager.query(["board_game_section"])) {
        const s = e.components.board_game_section!;
        neighbors.set(s.section_id, section_neighbor_ids(s));
    }

    const seen = new Set<string>([origin_id]);
    let frontier = [origin_id];
    for (let d = 0; d < hops; d++) {
        const next: string[] = [];
        for (const id of frontier) {
            for (const n of neighbors.get(id) ?? []) {
                if (seen.has(n)) continue;
                seen.add(n);
                next.push(n);
            }
        }
        frontier = next;
    }
    return seen;
}

export function refresh_explore_reveal(manager: entity_manager_definition): void {
    const marker = find_explorer_marker(manager);
    const here_id = marker?.components.board_game_piece?.section_id;
    if (!here_id) return;
    const champ = find_explorer_champion(manager);
    const vision_range = champ?.vision_range ?? 2;
    const in_sight = rooms_in_vision(manager, here_id, vision_range);

    for (const e of manager.query(["board_game_section", "explore_reveal"])) {
        const id = e.components.board_game_section!.section_id;
        const reveal = e.components.explore_reveal!;
        if (in_sight.has(id)) {
            reveal.state = "visible";
            continue;
        }
        if (reveal.state === "visible" || reveal.state === "fow") {
            reveal.state = "fow";
        }
    }
}
