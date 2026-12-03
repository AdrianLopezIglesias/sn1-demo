import type { board_game_mana_color_type } from "../../01_types/boardgame/board_game_combat_types";
import type { entity_manager_definition } from "../../02_engine/entity_manager";
import { board_game_mana_hex } from "./mana_colors";
import { mana_fire_colors } from "../fx/mana_chip_fire";
import { champion_marker_section_id } from "./section_range";

function darken_chip(hex: string, amount = 0.4): string {
    const raw = hex.startsWith("#") ? hex.slice(1) : hex;
    if (raw.length !== 6) return "#3a2a08";
    const f = 1 - amount;
    const r = Math.max(0, Math.round(parseInt(raw.slice(0, 2), 16) * f));
    const g = Math.max(0, Math.round(parseInt(raw.slice(2, 4), 16) * f));
    const b = Math.max(0, Math.round(parseInt(raw.slice(4, 6), 16) * f));
    const h = (n: number) => n.toString(16).padStart(2, "0");
    return `#${h(r)}${h(g)}${h(b)}`;
}

export function recolor_location_mana(
    manager: entity_manager_definition,
    champion_id: string,
    from: board_game_mana_color_type,
    to: board_game_mana_color_type,
): number {
    const section_id = champion_marker_section_id(manager, champion_id);
    if (!section_id) return 0;
    const hex = board_game_mana_hex[to];
    let count = 0;
    for (const e of manager.query(["board_game_piece"])) {
        const piece = e.components.board_game_piece!;
        if (piece.piece_type !== "mana_chip") continue;
        if (piece.section_id !== section_id) continue;
        if (piece.mana_color !== from) continue;
        piece.mana_color = to;
        const drawable = e.components.representation?.drawable;
        if (drawable && drawable.kind === "boardGameDisc") {
            drawable.fill_color = hex;
            drawable.border_color = darken_chip(hex);
        }
        const fx = e.components.fx_fire;
        if (fx) fx.colors = mana_fire_colors(to);
        count += 1;
    }
    return count;
}
