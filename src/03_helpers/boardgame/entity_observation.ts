import type { entity_manager_definition } from "../../02_engine/entity_manager";
import type { board_game_champion_component_type } from "../../01_types/components/board_game_champion_component";
import type { observed_entity_type } from "../../01_types/boardgame/observed_entity";
import { find_champion, get_board_game_combat } from "./get_board_game_combat";
import { champion_card_h, champion_card_w } from "./champion_card_layout";
import { hand_card_h, hand_card_w } from "./hand_cards";
import { find_view_by_name } from "../view/view_helpers";
import { find_section_at } from "./find_section_at";
import { get_board_view_well, world_to_board_screen } from "./board_camera";

export function get_observed_entity(manager: entity_manager_definition): observed_entity_type | null {
    return get_board_game_combat(manager)?.observed_entity ?? null;
}

export function is_entity_observation_mode(manager: entity_manager_definition): boolean {
    return !!get_observed_entity(manager);
}

export function set_observed_entity(manager: entity_manager_definition, entity: observed_entity_type | null): void {
    const combat = get_board_game_combat(manager);
    if (!combat) return;
    combat.observed_entity = entity;
}

export function observed_entity_key(entity: observed_entity_type): string {
    if (entity.kind === "champion") return `champion:${entity.champion_id}`;
    if (entity.kind === "portal") return `portal:${entity.section_id}`;
    return `${entity.kind}:${entity.piece_id}`;
}

export function observation_card_size(entity: observed_entity_type | null): { w: number; h: number } {
    if (!entity || entity.kind === "champion") {
        return { w: champion_card_w, h: champion_card_h };
    }
    return { w: hand_card_w, h: hand_card_h };
}

export function observation_card_rect(
    manager: entity_manager_definition,
    entity?: observed_entity_type | null,
): { x: number; y: number; w: number; h: number } {
    const view = find_view_by_name(manager, "main")?.components.view;
    const vw = view?.width ?? 1900;
    const vh = view?.height ?? 900;
    const observed = entity === undefined ? get_observed_entity(manager) : entity;
    const { w, h } = observation_card_size(observed);
    return {
        x: Math.round((vw - w) / 2),
        y: Math.round((vh - h) / 2),
        w,
        h,
    };
}

export function point_in_observation_card(manager: entity_manager_definition, x: number, y: number): boolean {
    const r = observation_card_rect(manager);
    return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
}

export function champion_home_card_rect(
    manager: entity_manager_definition,
    champion_id: string,
): { x: number; y: number; w: number; h: number } | null {
    for (const e of manager.query(["board_game_section", "board_game_champion"])) {
        const champ = e.components.board_game_champion!;
        if (champ.champion_id !== champion_id) continue;
        const s = e.components.board_game_section!;
        if (s.kind !== "box") continue;
        const w = s.width ?? s.size;
        const h = s.height ?? s.size;
        return {
            x: s.center.x - w / 2,
            y: s.center.y - h / 2,
            w,
            h,
        };
    }
    return null;
}

export function champion_marker_at_world(
    manager: entity_manager_definition,
    x: number,
    y: number,
): board_game_champion_component_type | undefined {
    let best: { champ: board_game_champion_component_type; d: number } | null = null;
    for (const e of manager.query(["board_game_piece", "location"])) {
        const piece = e.components.board_game_piece!;
        if (piece.piece_type !== "champion_marker" || !piece.champion_id) continue;
        const loc = e.components.location!;
        const d = Math.hypot(x - loc.x.value, y - loc.y.value);
        if (d > piece.radius + 8) continue;
        const champ = find_champion(manager, piece.champion_id);
        if (!champ) continue;
        if (!best || d < best.d) best = { champ, d };
    }
    return best?.champ;
}

function piece_at_world(
    manager: entity_manager_definition,
    x: number,
    y: number,
    piece_type: "mana_chip" | "key_chip" | "scenery",
): number | null {
    let best: { id: number; d: number } | null = null;
    for (const e of manager.query(["board_game_piece", "location"])) {
        const piece = e.components.board_game_piece!;
        if (piece.piece_type !== piece_type) continue;
        const loc = e.components.location!;
        const d = Math.hypot(x - loc.x.value, y - loc.y.value);
        if (d > piece.radius + 8) continue;
        if (!best || d < best.d) best = { id: e.id, d };
    }
    return best?.id ?? null;
}

export function pick_observed_entity_at(manager: entity_manager_definition, world_x: number, world_y: number): observed_entity_type | null {
    const champ = champion_marker_at_world(manager, world_x, world_y);
    if (champ) return { kind: "champion", champion_id: champ.champion_id };
    const key_id = piece_at_world(manager, world_x, world_y, "key_chip");
    if (key_id != null) return { kind: "key", piece_id: key_id };
    const mana_id = piece_at_world(manager, world_x, world_y, "mana_chip");
    if (mana_id != null) return { kind: "mana", piece_id: mana_id };
    const section_id = find_section_at(manager, world_x, world_y);
    if (!section_id) return null;
    for (const e of manager.query(["board_game_section"])) {
        const s = e.components.board_game_section!;
        if (s.section_id !== section_id || s.kind !== "chamber") continue;
        if (!s.portal_color) return null;
        return { kind: "portal", section_id };
    }
    return null;
}

export function observed_entity_origin(manager: entity_manager_definition, entity: observed_entity_type): { x: number; y: number } | null {
    if (entity.kind === "champion") {
        return champion_home_card_rect(manager, entity.champion_id);
    }
    const cam = manager.query(["camera"])[0]?.components.camera;
    const well = get_board_view_well(manager);
    if (!cam) return null;
    let wx = 0;
    let wy = 0;
    if (entity.kind === "portal") {
        for (const e of manager.query(["board_game_section"])) {
            const s = e.components.board_game_section!;
            if (s.section_id !== entity.section_id) continue;
            wx = s.center.x;
            wy = s.center.y;
            break;
        }
    } else {
        const piece = manager.get(entity.piece_id);
        const loc = piece?.components.location;
        if (!loc) return null;
        wx = loc.x.value;
        wy = loc.y.value;
    }
    if (well) return world_to_board_screen(wx, wy, cam, well);
    return { x: wx / cam.zoom + 0, y: wy / cam.zoom };
}
