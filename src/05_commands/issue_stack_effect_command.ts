import type { command_handler_type } from "./command_handler";
import type { board_game_actor_id_type, board_game_section_type } from "../01_types/boardgame/board_game_types";
import { evaluate_drop } from "../03_helpers/boardgame/evaluate_drop";
import { boardgame001_rules } from "../07_data/boardgame001_rules";
import { current_player_id, get_match_flow, get_phase_def, other_player_id, push_effect } from "../03_helpers/boardgame/match_flow";

/**
 * Issue a place effect onto the effect stack (not resolve queue yet).
 * Payload: { piece_id, section_id, actor? }
 * On success: priority passes to the other player for Accept/Decline.
 */
export const issue_stack_effect_command: command_handler_type = {
    execute(manager, _rng, _tick, payload) {
        if (!payload) return;
        const flow = get_match_flow(manager);
        if (!flow) return;

        const phase_def = get_phase_def(flow.phase_id);
        if (!phase_def?.uses_priority) return;
        if (flow.effect_stack.length > 0) return;

        const piece_id = payload.piece_id;
        const section_id = payload.section_id;
        if (typeof piece_id !== "number" || typeof section_id !== "string") return;

        const turn_player = current_player_id(flow);
        if (flow.priority_player_id !== turn_player) return;

        const piece_ent = manager.get(piece_id);
        const piece = piece_ent?.components.board_game_piece;
        if (!piece) return;

        let from_section_type: board_game_section_type | undefined;
        let to_section_type: board_game_section_type | undefined;
        for (const e of manager.query(["board_game_section"])) {
            const s = e.components.board_game_section!;
            if (s.section_id === piece.section_id) from_section_type = s.section_type;
            if (s.section_id === section_id) to_section_type = s.section_type;
        }
        if (!from_section_type || !to_section_type) return;

        const actor = (payload.actor as board_game_actor_id_type | undefined) ?? "local_player";
        const decision = evaluate_drop(
            {
                piece_type: piece.piece_type,
                from_section_type,
                to_section_type,
                phase_id: flow.phase_id,
                actor,
            },
            boardgame001_rules,
        );
        if (!decision.ok) return;

        push_effect(flow, {
            kind: "place_board_game_piece",
            issuer_player_id: turn_player,
            payload: {
                piece_id,
                section_id,
                actor: "system",
                fx: true,
                skip_policy: true,
            },
        });

        piece_ent.components.levitating = {
            radius_x: 5,
            radius_y: 12,
            period_ticks: 72,
            angle: 0,
            edge_slowdown: 0.28,
        };

        const other = other_player_id(flow, turn_player);
        if (other) flow.priority_player_id = other;
    },
};
