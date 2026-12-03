import type { board_game_move_def_type, board_game_resolved_target_type } from "../../01_types/boardgame/board_game_combat_types";
import type { ability_power_apply_type } from "../../01_types/boardgame/cinema_fx_types";
import type { board_game_champion_component_type } from "../../01_types/components/board_game_champion_component";
import type { entity_manager_definition } from "../../02_engine/entity_manager";
import { get_board_game_combat } from "./get_board_game_combat";
import { resolve_effect_value } from "./effect_amount";
import type { command_queue_component_type } from "../../01_types/components/command_queue_component";
import { enqueue_command } from "../dispatch/queue_helpers";

export function build_move_applies(
    manager: entity_manager_definition,
    caster: board_game_champion_component_type,
    move: board_game_move_def_type,
    resolved: Exclude<board_game_resolved_target_type, { kind: "needPick" } | { kind: "needPickLocation" } | { kind: "none" }>,
    plus_count: number,
): ability_power_apply_type[] {
    const combat = get_board_game_combat(manager);
    const applies: ability_power_apply_type[] = [];
    const target_champ_ids =
        resolved.kind === "champion" ? [resolved.champion_id] : resolved.kind === "champions" ? resolved.champion_ids : [];
    const target_player_id =
        resolved.kind === "player"
            ? resolved.player_id
            : combat
              ? Object.keys(combat.player_life).find((id) => id !== caster.player_id)
              : undefined;

    for (const effect of move.effects) {
        const rolled = resolve_effect_value(effect, plus_count);
        if (effect.kind === "damagePlayer" && target_player_id) {
            applies.push({
                action: "damage_player",
                payload: { player_id: target_player_id, amount: rolled ?? 0 },
            });
        } else if (effect.kind === "healPlayer") {
            applies.push({
                action: "heal_player",
                payload: { player_id: caster.player_id, amount: rolled ?? 0 },
            });
        } else if (effect.kind === "damageChampion") {
            for (const champion_id of target_champ_ids) {
                applies.push({
                    action: "damage_champion",
                    payload: { champion_id, amount: rolled ?? 0 },
                });
            }
        } else if (effect.kind === "healChampion") {
            for (const champion_id of target_champ_ids) {
                applies.push({
                    action: "heal_champion",
                    payload: { champion_id, amount: rolled ?? 0 },
                });
            }
        } else if (effect.kind === "applyStatus") {
            for (const champion_id of target_champ_ids) {
                applies.push({
                    action: "apply_champion_status",
                    payload: {
                        champion_id,
                        status_id: effect.status_id,
                        level: Math.max(1, rolled ?? 1),
                        duration_turns: effect.duration_turns,
                    },
                });
            }
        } else if (effect.kind === "removeStatusLevels") {
            for (const champion_id of target_champ_ids) {
                applies.push({
                    action: "remove_champion_status",
                    payload: {
                        champion_id,
                        polarity: effect.polarity,
                        levels: effect.levels,
                        pick: effect.pick,
                    },
                });
            }
        } else if (effect.kind === "transportChampion" && resolved.kind === "mapLocation") {
            applies.push({
                action: "transport_champion",
                payload: {
                    champion_id: caster.champion_id,
                    section_id: resolved.section_id,
                },
            });
        } else if (effect.kind === "recolor_location_mana") {
            applies.push({
                action: "recolor_location_mana",
                payload: {
                    champion_id: caster.champion_id,
                    from: effect.from,
                    to: effect.to,
                },
            });
        } else if (effect.kind === "summonChampion") {
            applies.push({
                action: "summon_champion",
                payload: {
                    caster_champion_id: caster.champion_id,
                    template_id: effect.template_id,
                },
            });
        } else if (effect.kind === "grantMana") {
            applies.push({
                action: "grant_champion_mana",
                payload: {
                    champion_id: caster.champion_id,
                    color: effect.color,
                    amount: rolled ?? effect.amount,
                },
            });
        }
    }
    return applies;
}

export function enqueue_move_applies(queue: command_queue_component_type, applies: readonly ability_power_apply_type[]): void {
    for (const apply of applies) {
        enqueue_command(queue, {
            action: apply.action,
            payload: apply.payload,
        });
    }
}
