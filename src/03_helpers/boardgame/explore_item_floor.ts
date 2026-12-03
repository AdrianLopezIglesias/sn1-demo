import { pipe } from "remeda";
import type { entity_type } from "../../01_types/entity";
import type { explore_item_component_type } from "../../01_types/components/explore_item_component";
import type { entity_manager_definition } from "../../02_engine/entity_manager";
import type { rng_definition } from "../../02_engine/rng";
import { with_location } from "../../04_builders/with_location";
import { with_representation } from "../../04_builders/with_representation";
import { with_view_membership } from "../../04_builders/with_view_membership";
import { with_board_game_piece } from "../../04_builders/with_board_game_piece";
import { with_explore_item } from "../../04_builders/with_explore_item";
import { get_explore_item_definition, is_explore_diamond } from "../../07_data/explore_item_catalog";
import { random_point_in_rects } from "./chamber_geometry";
import { find_view_by_name } from "../view/view_helpers";

export const explore_item_radius = 14;
export const explore_tool_fill = "#8b5a2b";
export const explore_diamond_fill = "#f4f0e6";

function map_token_colors(item_id: string): { fill: string; font: string } {
    if (is_explore_diamond(item_id)) {
        return { fill: explore_diamond_fill, font: "#1a1410" };
    }
    return { fill: explore_tool_fill, font: "#ffffff" };
}

export function find_chamber_rects(
    manager: entity_manager_definition,
    section_id: string,
): { x: number; y: number; w: number; h: number }[] | null {
    for (const e of manager.query(["board_game_section"])) {
        const s = e.components.board_game_section!;
        if (s.section_id !== section_id || s.kind !== "chamber") continue;
        return s.rects;
    }
    return null;
}

export function place_explore_item_in_room(
    manager: entity_manager_definition,
    entity: entity_type,
    section_id: string,
    rng: rng_definition,
): boolean {
    const rects = find_chamber_rects(manager, section_id);
    const item = entity.components.explore_item;
    const piece = entity.components.board_game_piece;
    if (!rects || !item || !piece) return false;
    const p = random_point_in_rects(rects, rng, 12);
    item.stowed = false;
    piece.section_id = section_id;
    piece.can_pick = true;
    if (entity.components.location) {
        entity.components.location.x.set(p.x);
        entity.components.location.y.set(p.y);
    } else {
        with_location(p.x, p.y, 0)(entity);
    }
    delete entity.components.representation;
    const map = find_view_by_name(manager, "map");
    const token = map_token_colors(item.item_id);
    pipe(
        entity,
        with_view_membership(map?.id ?? 0),
        with_representation(
            {
                kind: "boardGameDisc",
                size: explore_item_radius,
                shape: item.size >= 5 ? "square" : "diamond",
                fill_color: token.fill,
                border_color: "#1a1410",
                font_color: token.font,
                label: String(item.size),
            },
            { x: p.x, y: p.y, space: "world" },
        ),
    );
    return true;
}

export function spawn_explore_floor_item(
    manager: entity_manager_definition,
    section_id: string,
    item_id: string,
    x: number,
    y: number,
    view_id: number,
    extras?: {
        name?: string;
        size?: number;
        vital_mods?: explore_item_component_type["vital_mods"];
        carry_weight?: number;
    },
): entity_type | null {
    const def = get_explore_item_definition(item_id);
    const name = extras?.name ?? def?.name;
    const size = extras?.size ?? def?.size;
    if (!name || size == null) return null;
    return pipe(
        manager.spawn(),
        with_location(x, y, 0),
        with_board_game_piece(section_id, "explore_item", explore_item_radius, {
            can_pick: true,
        }),
        with_explore_item({
            item_id,
            name,
            size,
            stowed: false,
            vital_mods: extras?.vital_mods ?? def?.vital_mods,
            carry_weight: extras?.carry_weight ?? def?.carry_weight,
        }),
        with_view_membership(view_id),
        with_representation(
            {
                kind: "boardGameDisc",
                size: explore_item_radius,
                shape: size >= 5 ? "square" : "diamond",
                fill_color: map_token_colors(item_id).fill,
                border_color: "#1a1410",
                font_color: map_token_colors(item_id).font,
                label: String(size),
            },
            { x, y, space: "world" },
        ),
    );
}
