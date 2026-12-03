import type { entity_type } from "../../01_types/entity";
import type { board_game_champion_component_type } from "../../01_types/components/board_game_champion_component";
import type { board_game_combat_component_type } from "../../01_types/components/board_game_combat_component";
import type { entity_manager_definition } from "../../02_engine/entity_manager";

export function get_board_game_combat(manager: entity_manager_definition): board_game_combat_component_type | undefined {
    return manager.query(["board_game_combat"])[0]?.components.board_game_combat;
}

export function champion_entities(manager: entity_manager_definition): entity_type[] {
    return manager.query(["board_game_champion"]);
}

export function find_champion_entity(manager: entity_manager_definition, champion_id: string): entity_type | undefined {
    return champion_entities(manager).find((e) => e.components.board_game_champion!.champion_id === champion_id);
}

export function find_champion(manager: entity_manager_definition, champion_id: string): board_game_champion_component_type | undefined {
    return find_champion_entity(manager, champion_id)?.components.board_game_champion;
}

export function find_champion_marker(manager: entity_manager_definition, champion_id: string): entity_type | undefined {
    return manager.query(["board_game_piece"]).find((e) => {
        const piece = e.components.board_game_piece!;
        return piece.piece_type === "champion_marker" && piece.champion_id === champion_id;
    });
}

export function allies_on_same_section(manager: entity_manager_definition, champion_id: string): board_game_champion_component_type[] {
    const self_champ = find_champion(manager, champion_id);
    if (!self_champ) return [];
    return champions_on_same_section(manager, champion_id).filter((champ) => champ.player_id === self_champ.player_id);
}

export function champions_on_same_section(manager: entity_manager_definition, champion_id: string): board_game_champion_component_type[] {
    const self_marker = find_champion_marker(manager, champion_id);
    const self_piece = self_marker?.components.board_game_piece;
    if (!self_piece) return [];

    const others: board_game_champion_component_type[] = [];
    for (const e of manager.query(["board_game_piece"])) {
        const piece = e.components.board_game_piece!;
        if (piece.piece_type !== "champion_marker") continue;
        if (piece.champion_id === champion_id) continue;
        if (piece.section_id !== self_piece.section_id) continue;
        const other = piece.champion_id ? find_champion(manager, piece.champion_id) : undefined;
        if (other && other.life_points > 0) others.push(other);
    }
    return others;
}

export function champion_by_home_section(
    manager: entity_manager_definition,
    section_id: string,
): board_game_champion_component_type | undefined {
    for (const e of manager.query(["board_game_section", "board_game_champion"])) {
        if (e.components.board_game_section!.section_id === section_id) {
            return e.components.board_game_champion;
        }
    }
    return undefined;
}

export function is_board_game_frozen(manager: entity_manager_definition): boolean {
    const combat = get_board_game_combat(manager);
    const events = manager.query(["event_queue"])[0]?.components.event_queue;
    return !!combat?.pending_cast || !!combat?.pending_transfer || !!combat?.winner_player_id || !!events?.active_event;
}

export function living_champions_for_player(manager: entity_manager_definition, player_id: string): board_game_champion_component_type[] {
    return champion_entities(manager)
        .map((e) => e.components.board_game_champion!)
        .filter((c) => c.player_id === player_id && c.life_points > 0);
}

export function other_board_game_player_id(manager: entity_manager_definition, player_id: string): string | null {
    const ids = new Set(champion_entities(manager).map((e) => e.components.board_game_champion!.player_id));
    for (const id of ids) {
        if (id !== player_id) return id;
    }
    return null;
}
