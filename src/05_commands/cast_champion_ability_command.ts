import type { command_handler_type } from "./command_handler";
import type {
    board_game_mana_color_type,
    board_game_move_def_type,
    board_game_resolved_target_type,
} from "../01_types/boardgame/board_game_combat_types";
import type { ability_cinema_payload_type } from "../01_types/boardgame/cinema_fx_types";
import { find_board_game_move } from "../07_data/boardgame001_moves";
import { find_champion, find_champion_entity, get_board_game_combat } from "../03_helpers/boardgame/get_board_game_combat";
import { describe_board_game_move } from "../03_helpers/boardgame/apply_board_game_move";
import {
    cost_ring_colors,
    effect_amount_span,
    move_has_power_roll,
    plus_count_of,
    power_lock_count,
    resolve_effect_value,
    roll_power_locks,
    span_is_ranged,
} from "../03_helpers/boardgame/effect_amount";
import { build_move_applies, enqueue_move_applies } from "../03_helpers/boardgame/enqueue_move_effects";
import { can_pay_board_game_mana, flatten_spent_mana, pay_board_game_mana } from "../03_helpers/boardgame/mana_cost";
import { get_match_flow, spend_action_point } from "../03_helpers/boardgame/match_flow";
import { enqueue_command, get_command_queue, get_event_queue } from "../03_helpers/dispatch/queue_helpers";
import { enqueue_registered_event } from "../06_events/event_registry";

export type cast_champion_ability_command_type = command_handler_type;

function parse_resolved(
    raw: unknown,
): Exclude<board_game_resolved_target_type, { kind: "needPick" } | { kind: "needPickLocation" } | { kind: "none" }> | null {
    if (!raw || typeof raw !== "object") return null;
    const rec = raw as Record<string, unknown>;
    if (rec.kind === "player" && typeof rec.player_id === "string") {
        return { kind: "player", player_id: rec.player_id };
    }
    if (rec.kind === "champion" && typeof rec.champion_id === "string") {
        return { kind: "champion", champion_id: rec.champion_id };
    }
    if (rec.kind === "mapLocation" && typeof rec.section_id === "string") {
        return { kind: "mapLocation", section_id: rec.section_id };
    }
    if (rec.kind === "champions" && Array.isArray(rec.champion_ids)) {
        const champion_ids = rec.champion_ids.filter((id): id is string => typeof id === "string");
        if (champion_ids.length === 0) return null;
        return { kind: "champions", champion_ids };
    }
    return null;
}

export const cast_champion_ability_command: cast_champion_ability_command_type = {
    execute(manager, rng, _tick, payload) {
        if (!payload || typeof payload.champion_id !== "string") return;
        if (typeof payload.move_id !== "string") return;
        const resolved = parse_resolved(payload.resolved);
        if (!resolved) return;

        const combat = get_board_game_combat(manager);
        const caster = find_champion(manager, payload.champion_id);
        const move = find_board_game_move(payload.move_id);
        if (!combat || !caster || !move || caster.life_points <= 0) return;
        if (!can_pay_board_game_mana(caster.mana, move.cost)) return;
        const flow = get_match_flow(manager);
        if (!flow || !spend_action_point(flow)) return;

        const spent = pay_board_game_mana(caster.mana, move.cost, rng);
        const spent_chips = flatten_spent_mana(spent);
        const is_damage = move.effects.some((e) => e.kind === "damagePlayer" || e.kind === "damageChampion");
        const impact_points: { x: number; y: number }[] = [];
        const impact_champion_ids =
            resolved.kind === "champion" ? [resolved.champion_id] : resolved.kind === "champions" ? resolved.champion_ids : [];
        for (const champion_id of impact_champion_ids) {
            const ent = find_champion_entity(manager, champion_id);
            const section = ent?.components.board_game_section;
            if (section) impact_points.push({ ...section.center });
        }
        if (resolved.kind === "mapLocation") {
            for (const e of manager.query(["board_game_section"])) {
                const section = e.components.board_game_section!;
                if (section.section_id !== resolved.section_id) continue;
                impact_points.push({ ...section.center });
                break;
            }
        } else if (resolved.kind === "player") {
            const box = combat.player_boxes[resolved.player_id];
            if (box) {
                impact_points.push({ x: box.x + box.w / 2, y: box.y + box.h / 2 });
            }
        }

        const cinema: ability_cinema_payload_type = {
            caster_champion_id: caster.champion_id,
            caster_name: caster.name,
            caster_player_id: caster.player_id,
            move_name: move.name,
            effect_text: describe_board_game_move(manager, caster, move, resolved),
            spent_chips: spent_chips as board_game_mana_color_type[],
            is_damage,
            impact_points,
        };

        combat.status_text = `${caster.name} is casting ${move.name}!!!`;

        const events = get_event_queue(manager);
        const commands = get_command_queue(manager);
        if (!events || !commands) return;

        enqueue_registered_event(events, {
            type: "ability_cast_started",
            payload: cinema,
        });

        const needs_roll = move_has_power_roll(move.effects);
        const locks = needs_roll ? roll_power_locks(rng) : [];
        const plus_count = needs_roll ? plus_count_of(locks) : power_lock_count;
        const applies = build_move_applies(manager, caster, move, resolved, plus_count);

        if (needs_roll) {
            const colors = cost_ring_colors(move.cost);
            enqueue_registered_event(events, {
                type: "ability_power_roll",
                payload: {
                    locks,
                    plus_count,
                    rolled_label: rolled_power_label(move, plus_count),
                    outer_color: colors.outer,
                    inner_color: colors.inner,
                    glyph_color: colors.glyph,
                    applies,
                    cinema,
                },
            });
            enqueue_registered_event(events, {
                type: "ability_power_resolved",
                payload: { applies, cinema },
            });
        } else {
            enqueue_move_applies(commands, applies);
            if (!is_damage) {
                enqueue_command(commands, {
                    action: "present_ability_effect",
                    payload: cinema,
                });
            }
        }
    },
};

function rolled_power_label(move: board_game_move_def_type, plus_count: number): string {
    for (const effect of move.effects) {
        const span = effect_amount_span(effect);
        if (!span || !span_is_ranged(span)) continue;
        const value = resolve_effect_value(effect, plus_count);
        if (value == null) continue;
        if (effect.kind === "healPlayer" || effect.kind === "healChampion") {
            return `+${value}`;
        }
        if (effect.kind === "applyStatus") {
            return `${effect.status_id} ${value}`;
        }
        return `${value}`;
    }
    return `${plus_count}/5`;
}
