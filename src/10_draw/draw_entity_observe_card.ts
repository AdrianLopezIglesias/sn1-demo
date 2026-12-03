import type { entity_manager_definition } from "../02_engine/entity_manager";
import type { observed_entity_type } from "../01_types/boardgame/observed_entity";
import type { board_game_mana_color_type } from "../01_types/boardgame/board_game_combat_types";
import { find_champion } from "../03_helpers/boardgame/get_board_game_combat";
import { portal_color_of_section, portal_destinations } from "../03_helpers/boardgame/portal_travel";
import { draw_champion_card, type card_hotspot_type } from "./draw_champion_card";
import { draw_key_item_card, draw_mana_ability_card, draw_portal_ability_card } from "./draw_ability_card";

const mana_title: Record<board_game_mana_color_type, string> = {
    red: "Red Mana",
    green: "Green Mana",
    blue: "Blue Mana",
    yellow: "Yellow Mana",
    purple: "Purple Mana",
};

export function draw_observed_entity_card(
    ctx: CanvasRenderingContext2D,
    manager: entity_manager_definition,
    entity: observed_entity_type,
    x: number,
    y: number,
    w: number,
    h: number,
    is_option: boolean,
    tick = 0,
): card_hotspot_type[] {
    if (entity.kind === "champion") {
        const champ = find_champion(manager, entity.champion_id);
        if (!champ) return [];
        return draw_champion_card(ctx, manager, champ, x, y, w, h, is_option);
    }
    if (entity.kind === "mana") {
        const piece = manager.get(entity.piece_id)?.components.board_game_piece;
        const color = piece?.mana_color;
        if (!color) return [];
        draw_mana_ability_card(ctx, color, x, y, w, h, { read_only: true });
        return [
            {
                x: x + 8,
                y: y + 8,
                w: w - 16,
                h: h * 0.55,
                title: mana_title[color],
                body: "A floor chip. Right-click in the same room to pick it (1 AP).",
            },
            {
                x: x + 8,
                y: y + h * 0.55,
                w: w - 16,
                h: h * 0.4,
                title: "Bank",
                body: `Adds 1 ${color} to the picker. Does not walk you into the room.`,
            },
        ];
    }
    if (entity.kind === "key") {
        draw_key_item_card(ctx, x, y, w, h);
        return [
            {
                x: x + 8,
                y: y + 8,
                w: w - 16,
                h: h * 0.55,
                title: "Gold Key",
                body: "Held in the hand. Lets that champion enter gold-locked rooms.",
            },
            {
                x: x + 8,
                y: y + h * 0.55,
                w: w - 16,
                h: h * 0.4,
                title: "Pick",
                body: "Right-click the chip in the same room to take it (1 AP). It is not spent.",
            },
        ];
    }
    const dests = portal_destinations(manager, entity.section_id);
    const color = portal_color_of_section(manager, entity.section_id) ?? "yellow";
    draw_portal_ability_card(ctx, color, dests, x, y, w, h, tick);
    const hotspots: card_hotspot_type[] = [
        {
            x: x + 8,
            y: y + 8,
            w: w - 16,
            h: 56,
            title: "Portal",
            body: "Right-click a same-color portal room to travel (1 AP). Mixed colors do not link.",
        },
    ];
    let ly = y + h - 94;
    for (const dest of dests.slice(0, 4)) {
        const label = dest.replace("room_", "Room ");
        hotspots.push({
            x: x + 8,
            y: ly,
            w: w - 16,
            h: 14,
            title: label,
            body: "A same-color portal room. Right-click it from this room to travel.",
        });
        ly += 14;
    }
    return hotspots;
}
