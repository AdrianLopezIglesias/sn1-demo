import type { board_game_actor_id_type, board_game_piece_type, board_game_section_type } from "./board_game_types";
import type { phase_id_type } from "./phase_types";

/**
 * One policy row. First matching rule wins; no match => deny.
 * from_section_types is required: origin section type must be listed.
 */
export type board_section_rule_type = {
    piece_types: board_game_piece_type[] | "*";
    section_types: board_game_section_type[] | "*";
    from_section_types: board_game_section_type[];
    /** Active match phase ids (match_flow.phase_id). */
    phase_ids: phase_id_type[] | "*";
    actors: board_game_actor_id_type[] | "*";
    effect: "allow" | "deny";
};

export type evaluate_drop_context_type = {
    piece_type: board_game_piece_type;
    from_section_type: board_game_section_type;
    to_section_type: board_game_section_type;
    phase_id: phase_id_type;
    actor: board_game_actor_id_type;
};

export type evaluate_drop_result_type = {
    ok: boolean;
    reason?: string;
};
