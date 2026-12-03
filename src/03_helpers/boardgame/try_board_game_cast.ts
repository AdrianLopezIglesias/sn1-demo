import type { entity_manager_definition } from "../../02_engine/entity_manager";
import type { rng_definition } from "../../02_engine/rng";
import { find_board_game_move } from "../../07_data/boardgame001_moves";
import { find_champion, get_board_game_combat } from "./get_board_game_combat";
import { can_pay_board_game_mana } from "./mana_cost";
import { resolve_board_game_target } from "./resolve_board_game_target";
import { describe_board_game_move_effects } from "./apply_board_game_move";
import type { choose_target_payload_type } from "../../01_types/boardgame/cinema_fx_types";
import { enqueue_command, get_command_queue, get_event_queue } from "../dispatch/queue_helpers";
import { is_cinema_active } from "../../06_events/event_registry";
import { get_match_flow } from "./match_flow";

function has_cast_already_queued(commands: { commands: { action: string }[] }): boolean {
    return commands.commands.some(
        (command) =>
            command.action === "cast_champion_ability" ||
            command.action === "try_board_game_cast" ||
            command.action === "confirm_board_game_cast",
    );
}

export function try_board_game_cast(
    manager: entity_manager_definition,
    rng: rng_definition,
    champion_id: string,
    move_id: string,
): choose_target_payload_type | null {
    const combat = get_board_game_combat(manager);
    if (!combat || combat.pending_cast || combat.winner_player_id) return null;
    const events = get_event_queue(manager);
    if (events && is_cinema_active(events)) return null;

    const champ = find_champion(manager, champion_id);
    if (!champ || champ.life_points <= 0) return null;
    if (!champ.move_ids.includes(move_id)) return null;

    const commands = get_command_queue(manager);
    if (!commands) return null;

    const move = find_board_game_move(move_id);
    if (!move) return null;
    if (!can_pay_board_game_mana(champ.mana, move.cost)) return null;
    const flow = get_match_flow(manager);
    if (!flow || flow.action_points <= 0) return null;

    const resolved = resolve_board_game_target(manager, rng, champ, move.target, move.range, move.require_mana_color);
    if (resolved.kind === "none") return null;
    if (resolved.kind === "needPick" || resolved.kind === "needPickLocation") {
        const effect_text = describe_board_game_move_effects(move);
        const is_location = resolved.kind === "needPickLocation";
        const prompt_text = is_location ? "Choose a location" : "Choose a Champion";
        const option_champion_ids = is_location ? [] : resolved.option_champion_ids;
        const option_section_ids = is_location ? resolved.option_section_ids : [];
        combat.pending_cast = {
            caster_champion_id: champ.champion_id,
            move_id: move.move_id,
            option_champion_ids,
            option_section_ids,
        };
        combat.status_text = prompt_text;
        return {
            caster_champion_id: champ.champion_id,
            caster_name: champ.name,
            move_id: move.move_id,
            move_name: move.name,
            effect_text,
            prompt_text,
            option_champion_ids,
            option_section_ids,
        };
    }

    if (has_cast_already_queued(commands)) return null;
    enqueue_command(commands, {
        action: "cast_champion_ability",
        payload: {
            champion_id: champ.champion_id,
            move_id: move.move_id,
            resolved,
        },
    });
    return null;
}

function confirm_pending_cast(
    manager: entity_manager_definition,
    resolved: { kind: "champion"; champion_id: string } | { kind: "mapLocation"; section_id: string },
): void {
    const combat = get_board_game_combat(manager);
    if (!combat?.pending_cast || combat.winner_player_id) return;

    const pending = combat.pending_cast;
    const champ = find_champion(manager, pending.caster_champion_id);
    const move = find_board_game_move(pending.move_id);
    if (!champ || !move || champ.life_points <= 0) {
        combat.pending_cast = null;
        return;
    }
    if (!can_pay_board_game_mana(champ.mana, move.cost)) {
        combat.pending_cast = null;
        combat.status_text = "Not enough mana";
        return;
    }
    const flow = get_match_flow(manager);
    if (!flow || flow.action_points <= 0) {
        combat.pending_cast = null;
        combat.status_text = "Not enough AP";
        return;
    }

    combat.pending_cast = null;
    const commands = get_command_queue(manager);
    if (!commands || has_cast_already_queued(commands)) return;
    enqueue_command(commands, {
        action: "cast_champion_ability",
        payload: {
            champion_id: champ.champion_id,
            move_id: move.move_id,
            resolved,
        },
    });
}

export function confirm_board_game_cast(manager: entity_manager_definition, rng: rng_definition, target_champion_id: string): void {
    const combat = get_board_game_combat(manager);
    if (!combat?.pending_cast || combat.winner_player_id) return;
    if (!combat.pending_cast.option_champion_ids.includes(target_champion_id)) return;
    confirm_pending_cast(manager, {
        kind: "champion",
        champion_id: target_champion_id,
    });
    void rng;
}

export function confirm_board_game_cast_location(manager: entity_manager_definition, rng: rng_definition, target_section_id: string): void {
    const combat = get_board_game_combat(manager);
    if (!combat?.pending_cast || combat.winner_player_id) return;
    const options = combat.pending_cast.option_section_ids ?? [];
    if (!options.includes(target_section_id)) return;
    confirm_pending_cast(manager, {
        kind: "mapLocation",
        section_id: target_section_id,
    });
    void rng;
}
