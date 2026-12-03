import type { entity_manager_definition } from "../../02_engine/entity_manager";
import { active_champion } from "./action_panel";
import { find_champion, find_champion_marker } from "./get_board_game_combat";
import { get_match_flow } from "./match_flow";
import { is_champion_mana_full } from "./mana_cost";
import { is_walkable_board_section, section_neighbor_ids } from "./board_cells";
import { portal_destinations } from "./portal_travel";
import { can_cross, champion_has_key } from "./dungeon_doors";
import type { board_game_key_id_type } from "../../01_types/boardgame/dungeon_door_types";

export type champion_legal_action_type =
    | { kind: "walk"; section_id: string }
    | { kind: "portal"; section_id: string }
    | { kind: "pickMana"; mana_id: number }
    | { kind: "pickKey"; piece_id: number }
    | { kind: "end_turn" };

function neighbor_section_ids(manager: entity_manager_definition, section_id: string): string[] {
    for (const e of manager.query(["board_game_section"])) {
        const section = e.components.board_game_section!;
        if (section.section_id !== section_id) continue;
        return section_neighbor_ids(section);
    }
    return [];
}

function is_walkable_section_id(manager: entity_manager_definition, section_id: string): boolean {
    for (const e of manager.query(["board_game_section"])) {
        const section = e.components.board_game_section!;
        if (section.section_id !== section_id) continue;
        return is_walkable_board_section(section);
    }
    return false;
}

function mana_ids_on_section(manager: entity_manager_definition, section_id: string): number[] {
    const ids: number[] = [];
    for (const e of manager.query(["board_game_piece"])) {
        const piece = e.components.board_game_piece!;
        if (piece.piece_type !== "mana_chip" && piece.piece_type !== "scenery") {
            continue;
        }
        if (piece.section_id !== section_id) continue;
        ids.push(e.id);
    }
    return ids;
}

export function legal_champion_actions(manager: entity_manager_definition, champion_id: string): champion_legal_action_type[] {
    const flow = get_match_flow(manager);
    if (!flow || flow.phase_id !== "main") return [];
    if (flow.action_points <= 0) return [];
    const active = active_champion(manager);
    if (!active || active.champion_id !== champion_id) return [];
    const champ = find_champion(manager, champion_id);
    const marker = find_champion_marker(manager, champion_id);
    const piece = marker?.components.board_game_piece;
    if (!champ || !piece || champ.life_points <= 0) return [];

    const actions: champion_legal_action_type[] = [];
    const neighbor_ids = neighbor_section_ids(manager, piece.section_id);
    const seen = new Set<string>();
    for (const section_id of neighbor_ids) {
        if (!is_walkable_section_id(manager, section_id)) continue;
        if (!can_cross(manager, champion_id, piece.section_id, section_id)) continue;
        seen.add(section_id);
        actions.push({ kind: "walk", section_id });
    }
    for (const section_id of portal_destinations(manager, piece.section_id)) {
        if (seen.has(section_id)) continue;
        if (!is_walkable_section_id(manager, section_id)) continue;
        seen.add(section_id);
        actions.push({ kind: "portal", section_id });
    }
    if (piece.home_section_id && !is_champion_mana_full(champ.mana)) {
        for (const mana_id of mana_ids_on_section(manager, piece.section_id)) {
            actions.push({ kind: "pickMana", mana_id });
        }
    }
    for (const key_piece of manager.query(["board_game_piece"])) {
        const key = key_piece.components.board_game_piece!;
        if (key.piece_type !== "key_chip") continue;
        if (key.section_id !== piece.section_id) continue;
        if (!key.key_id) continue;
        if (champion_has_key(champ, key.key_id as board_game_key_id_type)) continue;
        actions.push({ kind: "pickKey", piece_id: key_piece.id });
    }
    actions.push({ kind: "end_turn" });
    return actions;
}
