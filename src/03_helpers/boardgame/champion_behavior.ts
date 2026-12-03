import type { board_game_champion_component_type } from "../../01_types/components/board_game_champion_component";
import type { match_flow_state_type } from "../../01_types/boardgame/phase_types";
import type { entity_manager_definition } from "../../02_engine/entity_manager";
import { sim_config } from "../../../sim_config";
import { active_champion } from "./action_panel";
import { get_board_game_combat } from "./get_board_game_combat";
import { get_match_flow } from "./match_flow";
import { get_command_queue, get_event_queue } from "../dispatch/queue_helpers";
import { is_cinema_active } from "../../06_events/event_registry";

export const ai_random_behavior = "AI-random";
export const ai_logistic_behavior = "AI-logistic";

export function default_champion_behavior(player_id: string): string | null {
    return null;
    //return player_id === "p1" ? null : ai_logistic_behavior;
}

export function champion_has_behavior(champ: board_game_champion_component_type | undefined): boolean {
    return champ != null && champ.behavior != null;
}

export function active_champion_is_behavior_controlled(manager: entity_manager_definition): boolean {
    return champion_has_behavior(active_champion(manager));
}

export function has_scheduled_command(manager: entity_manager_definition): boolean {
    const queue = get_command_queue(manager);
    if (!queue) return true;
    return queue.commands.length > 0 || (queue.immediate?.length ?? 0) > 0;
}

export function has_blocking_prompt(manager: entity_manager_definition): boolean {
    const combat = get_board_game_combat(manager);
    const events = get_event_queue(manager);
    return !!combat?.winner_player_id || !!events?.active_event || (!!events && is_cinema_active(events));
}

export function can_resolve_champion_behavior(manager: entity_manager_definition): boolean {
    const flow = get_match_flow(manager);
    if (!flow || flow.phase_id !== "main") return false;
    if (flow.active_marker_piece_id == null) return false;
    if (flow.action_points <= 0) return false;
    const champ = active_champion(manager);
    if (!champion_has_behavior(champ)) return false;
    if (!champ || champ.life_points <= 0) return false;
    if (has_scheduled_command(manager)) return false;
    if (has_blocking_prompt(manager)) return false;
    return true;
}

export function champion_behavior_think_ticks(): number {
    return sim_config.boardgame003?.behavior_think_ticks ?? 60;
}

export function clear_champion_behavior_think(flow: match_flow_state_type): void {
    flow.behavior_think_ready_tick = undefined;
}

export function is_champion_behavior_think_ready(flow: match_flow_state_type, tick: number): boolean {
    return flow.behavior_think_ready_tick != null && tick >= flow.behavior_think_ready_tick;
}

export function begin_champion_behavior_think(manager: entity_manager_definition, flow: match_flow_state_type, tick: number): void {
    flow.behavior_think_ready_tick = tick + champion_behavior_think_ticks();
    const combat = get_board_game_combat(manager);
    const champ = active_champion(manager);
    if (combat && champ) {
        combat.status_text = `${champ.name} is thinking`;
    }
}
