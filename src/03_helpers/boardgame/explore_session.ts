import type { entity_manager_definition } from "../../02_engine/entity_manager";
import type { entity_type } from "../../01_types/entity";
import type { board_game_champion_component_type } from "../../01_types/components/board_game_champion_component";
import type { explore_session_component_type } from "../../01_types/components/explore_session_component";
import type { explore_inventory_component_type } from "../../01_types/components/explore_inventory_component";
import type { explore_inventory_item_type } from "../../01_types/components/explore_inventory_component";
import { item_carry_bonus } from "../../07_data/explore_item_catalog";
import { get_board_view_well, world_to_board_screen } from "./board_camera";

export function is_start_fountain_room(manager: entity_manager_definition, section_id: string | null | undefined): boolean {
    if (!section_id) return false;
    return get_explore_session(manager)?.start_section_id === section_id;
}

export function get_explore_session(manager: entity_manager_definition): explore_session_component_type | undefined {
    return manager.query(["explore_session"])[0]?.components.explore_session;
}

export function get_selected_section_id(manager: entity_manager_definition): string | null {
    const session = get_explore_session(manager);
    if (!session) return null;
    return session.selected_section_id ?? find_explorer_marker(manager)?.components.board_game_piece?.section_id ?? null;
}

export function set_selected_section_id(manager: entity_manager_definition, section_id: string | null): void {
    const session = get_explore_session(manager);
    if (!session) return;
    session.selected_section_id = section_id ?? find_explorer_marker(manager)?.components.board_game_piece?.section_id ?? null;
}

export function find_explorer_champion(manager: entity_manager_definition): board_game_champion_component_type | undefined {
    const session = get_explore_session(manager);
    if (!session) return undefined;
    for (const e of manager.query(["board_game_champion"])) {
        const champ = e.components.board_game_champion!;
        if (champ.champion_id === session.explorer_champion_id) return champ;
    }
    return undefined;
}

export function find_explorer_entity(manager: entity_manager_definition): entity_type | undefined {
    const session = get_explore_session(manager);
    if (!session) return undefined;
    for (const e of manager.query(["board_game_champion"])) {
        if (e.components.board_game_champion!.champion_id === session.explorer_champion_id) {
            return e;
        }
    }
    return undefined;
}

export function find_explorer_inventory(manager: entity_manager_definition): explore_inventory_component_type | undefined {
    return find_explorer_entity(manager)?.components.explore_inventory;
}

export function explorer_screen_point(manager: entity_manager_definition): { x: number; y: number } | undefined {
    const loc = find_explorer_marker(manager)?.components.location;
    const cam = manager.query(["camera"])[0]?.components.camera;
    const well = get_board_view_well(manager);
    if (!loc || !cam || !well) return undefined;
    return world_to_board_screen(loc.x.value, loc.y.value, cam, well);
}

export function explorer_is_in_section(manager: entity_manager_definition, section_id: string | null | undefined): boolean {
    if (!section_id) return false;
    return find_explorer_marker(manager)?.components.board_game_piece?.section_id === section_id;
}

export function find_explorer_marker(manager: entity_manager_definition): entity_type | undefined {
    const session = get_explore_session(manager);
    if (!session) return undefined;
    for (const e of manager.query(["board_game_piece"])) {
        const piece = e.components.board_game_piece!;
        if (piece.piece_type === "champion_marker" && piece.champion_id === session.explorer_champion_id) {
            return e;
        }
    }
    return undefined;
}

export function inventory_weight(items: readonly explore_inventory_item_type[]): number {
    return items.reduce((sum, item) => sum + item.size, 0);
}

export function effective_carry_max(inventory: explore_inventory_component_type): number {
    const extra = inventory.items.reduce((sum, item) => sum + (item.carry_weight ?? item_carry_bonus(item.item_id)), 0);
    return inventory.max_weight + extra;
}

export function can_carry(inventory: explore_inventory_component_type, size: number): boolean {
    return inventory_weight(inventory.items) + size <= effective_carry_max(inventory);
}
