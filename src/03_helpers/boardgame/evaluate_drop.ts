import type {
    board_section_rule_type,
    evaluate_drop_context_type,
    evaluate_drop_result_type,
} from "../../01_types/boardgame/board_section_rule";
import type { board_game_actor_id_type, board_game_piece_type, board_game_section_type } from "../../01_types/boardgame/board_game_types";
import type { phase_id_type } from "../../01_types/boardgame/phase_types";

function matches_list<T extends string>(list: T[] | "*", value: T): boolean {
    if (list === "*") return true;
    return list.includes(value);
}

function matches_from(from_section_types: board_game_section_type[], from: board_game_section_type): boolean {
    return from_section_types.includes(from);
}

function rule_matches(rule: board_section_rule_type, ctx: evaluate_drop_context_type): boolean {
    return (
        matches_list<board_game_piece_type>(rule.piece_types, ctx.piece_type) &&
        matches_list<board_game_section_type>(rule.section_types, ctx.to_section_type) &&
        matches_from(rule.from_section_types, ctx.from_section_type) &&
        matches_list<phase_id_type>(rule.phase_ids, ctx.phase_id) &&
        matches_list<board_game_actor_id_type>(rule.actors, ctx.actor)
    );
}

/** Default-deny drop policy. First matching rule decides allow/deny. */
export function evaluate_drop(ctx: evaluate_drop_context_type, rules: readonly board_section_rule_type[]): evaluate_drop_result_type {
    for (const rule of rules) {
        if (!rule_matches(rule, ctx)) continue;
        if (rule.effect === "allow") {
            return { ok: true };
        }
        return { ok: false, reason: "rule_deny" };
    }
    return { ok: false, reason: "no_matching_rule" };
}
