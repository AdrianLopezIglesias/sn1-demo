import type { entity_type } from "../../01_types/entity";
import type { entity_manager_definition } from "../../02_engine/entity_manager";
import { get_word_grid_champions } from "./get_word_grid";
import { card_contains, move_button_rect } from "./word_grid_hud";
import { moves_for_champion } from "../../07_data/word_grid_moves";

export function champion_at_point(manager: entity_manager_definition, x: number, y: number): entity_type | undefined {
    for (const e of get_word_grid_champions(manager)) {
        const loc = e.components.location;
        if (!loc) continue;
        if (card_contains(loc.x.value, loc.y.value, x, y)) return e;
    }
    return undefined;
}

export function move_at_point(
    manager: entity_manager_definition,
    x: number,
    y: number,
): { champion_id: string; move_id: string } | undefined {
    for (const e of get_word_grid_champions(manager)) {
        const loc = e.components.location;
        const champ = e.components.word_grid_champion;
        if (!loc || !champ) continue;
        const moves = moves_for_champion(champ.name);
        for (let i = 0; i < moves.length; i++) {
            const r = move_button_rect(loc.x.value, loc.y.value, i);
            if (x >= r.x && y >= r.y && x <= r.x + r.w && y <= r.y + r.h) {
                return { champion_id: champ.champion_id, move_id: moves[i].move_id };
            }
        }
    }
    return undefined;
}
