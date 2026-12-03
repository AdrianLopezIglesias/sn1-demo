import type { entity_manager_definition } from "../../02_engine/entity_manager";
import { enqueue_registered_event } from "../../06_events/event_registry";
import { get_event_queue } from "../dispatch/queue_helpers";
import { get_board_game_combat, living_champions_for_player } from "./get_board_game_combat";

export function check_board_game_winner(manager: entity_manager_definition): void {
    const combat = get_board_game_combat(manager);
    if (!combat || combat.winner_player_id) return;

    const ids = Object.keys(combat.player_life);
    if (ids.length < 2) return;
    const [a, b] = ids;

    const a_life = combat.player_life[a] ?? 0;
    const b_life = combat.player_life[b] ?? 0;
    const a_champs = living_champions_for_player(manager, a).length;
    const b_champs = living_champions_for_player(manager, b).length;

    let winner: string | null = null;
    if (a_life <= 0 && b_life <= 0) winner = a;
    else if (a_life <= 0) winner = b;
    else if (b_life <= 0) winner = a;
    else if (a_champs <= 0 && b_champs <= 0) winner = a;
    else if (a_champs <= 0) winner = b;
    else if (b_champs <= 0) winner = a;

    if (!winner) return;
    combat.winner_player_id = winner;
    combat.pending_cast = null;
    combat.pending_transfer = null;
    combat.observed_entity = null;
    combat.needs_cast_check_champion_id = null;
    combat.status_text = `${winner} won!!`;
    const events = get_event_queue(manager);
    if (events) {
        enqueue_registered_event(events, {
            type: "message_prompt",
            payload: { text: `${winner} won!!` },
        });
    }
}
