import type { entity_type } from "../../01_types/entity";
import type { entity_manager_definition } from "../../02_engine/entity_manager";
import { section_neighbor_ids } from "./board_cells";
import { card_band, live_hand_cards } from "./hand_cards";
import { find_explorer_marker } from "./explore_session";
import { is_room_blackmask } from "./explore_reveal";

export const explore_walk_letters = ["Q", "W", "E", "R", "T", "Y", "U"] as const;

export const explore_walk_codes: readonly string[] = explore_walk_letters.map((letter) => `Key${letter}`);

export type explore_walk_hint_type = {
    letter: string;
    code: string;
    section_id: string;
    x: number;
    y: number;
};

export type explore_card_hint_type = {
    digit: string;
    code: string;
    entity: entity_type;
};

export function explore_walk_hints(manager: entity_manager_definition): explore_walk_hint_type[] {
    const here_id = find_explorer_marker(manager)?.components.board_game_piece?.section_id;
    if (!here_id) return [];
    let neighbors: string[] = [];
    const centers = new Map<string, { x: number; y: number }>();
    for (const e of manager.query(["board_game_section"])) {
        const s = e.components.board_game_section!;
        if (s.kind !== "chamber" || s.chamber_role !== "room") continue;
        centers.set(s.section_id, s.center);
        if (s.section_id === here_id) neighbors = section_neighbor_ids(s);
    }
    const dests = neighbors.filter((id) => id !== here_id && !is_room_blackmask(manager, id));
    dests.sort((a, b) => {
        const ca = centers.get(a);
        const cb = centers.get(b);
        if (!ca || !cb) return 0;
        if (ca.x !== cb.x) return ca.x - cb.x;
        return ca.y - cb.y;
    });
    const hints: explore_walk_hint_type[] = [];
    for (let i = 0; i < dests.length && i < explore_walk_letters.length; i++) {
        const section_id = dests[i]!;
        const center = centers.get(section_id);
        if (!center) continue;
        const letter = explore_walk_letters[i]!;
        hints.push({
            letter,
            code: `Key${letter}`,
            section_id,
            x: center.x,
            y: center.y,
        });
    }
    return hints;
}

export function explore_walk_hint_by_code(manager: entity_manager_definition, code: string): explore_walk_hint_type | undefined {
    return explore_walk_hints(manager).find((hint) => hint.code === code);
}

export function explore_room_card_hints(manager: entity_manager_definition): explore_card_hint_type[] {
    const cards = live_hand_cards(manager)
        .filter((e) => {
            const card = e.components.hand_card!;
            return card_band(card) === "selected_room" && card.anchor !== "exit";
        })
        .sort((a, b) => a.components.hand_card!.slot_index - b.components.hand_card!.slot_index);
    const hints: explore_card_hint_type[] = [];
    for (let i = 0; i < cards.length && i < 9; i++) {
        const digit = String(i + 1);
        hints.push({
            digit,
            code: `Digit${digit}`,
            entity: cards[i]!,
        });
    }
    return hints;
}
