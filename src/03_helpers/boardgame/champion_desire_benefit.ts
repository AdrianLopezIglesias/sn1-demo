import type { board_game_move_def_type, board_game_move_effect_type } from "../../01_types/boardgame/board_game_combat_types";
import type { board_game_champion_component_type } from "../../01_types/components/board_game_champion_component";
import type { entity_manager_definition } from "../../02_engine/entity_manager";
import { find_champion, get_board_game_combat, other_board_game_player_id } from "./get_board_game_combat";
import { effect_amount_span } from "./effect_amount";

const damage_champion = 4;
const kill_champion = 50;
const damage_player = 12;
const lethal_player = 120;
const heal_champion = 6;
const heal_player = 8;
const status_injured = 12;
const status_haste = 10;
const status_poison = 10;
const cleanse = 8;
const summon = 18;

export function score_move_benefit(
    manager: entity_manager_definition,
    caster: board_game_champion_component_type,
    move: board_game_move_def_type,
    target:
        | { kind: "champion"; champion_id: string }
        | { kind: "player"; player_id: string }
        | { kind: "self" }
        | { kind: "champions"; champion_ids: string[] }
        | { kind: "none" },
): number {
    if (target.kind === "none") return 0;
    if (target.kind === "champions") {
        return target.champion_ids.reduce(
            (sum, id) =>
                sum +
                score_move_benefit(manager, caster, move, {
                    kind: "champion",
                    champion_id: id,
                }),
            0,
        );
    }
    let total = 0;
    for (const effect of move.effects) {
        total += score_effect(manager, caster, effect, target);
    }
    return total;
}

function score_effect(
    manager: entity_manager_definition,
    caster: board_game_champion_component_type,
    effect: board_game_move_effect_type,
    target: { kind: "champion"; champion_id: string } | { kind: "player"; player_id: string } | { kind: "self" },
): number {
    if (effect.kind === "damageChampion") {
        const champ = resolve_champ(manager, caster, target);
        if (!champ || champ.life_points <= 0) return 0;
        const span = effect_amount_span(effect);
        if (!span) return 0;
        const mid = (span.min + span.max) / 2;
        const dealt = Math.min(mid, champ.life_points);
        const kill = span.min >= champ.life_points ? kill_champion : span.max >= champ.life_points ? kill_champion * 0.45 : 0;
        return dealt * damage_champion + kill;
    }
    if (effect.kind === "healChampion") {
        const champ = resolve_champ(manager, caster, target);
        if (!champ || champ.life_points <= 0) return 0;
        const span = effect_amount_span(effect);
        if (!span) return 0;
        const missing = Math.max(0, champ.life_points_max - champ.life_points);
        if (missing <= 0) return 0;
        const mid = (span.min + span.max) / 2;
        return Math.min(mid, missing) * heal_champion;
    }
    if (effect.kind === "damagePlayer") {
        const combat = get_board_game_combat(manager);
        if (!combat) return 0;
        const player_id = target.kind === "player" ? target.player_id : other_board_game_player_id(manager, caster.player_id);
        if (!player_id) return 0;
        const life = combat.player_life[player_id] ?? 0;
        if (life <= 0) return 0;
        const span = effect_amount_span(effect);
        if (!span) return 0;
        const mid = (span.min + span.max) / 2;
        const dealt = Math.min(mid, life);
        const lethal = span.min >= life ? lethal_player : span.max >= life ? lethal_player * 0.45 : 0;
        return dealt * damage_player + lethal;
    }
    if (effect.kind === "healPlayer") {
        const combat = get_board_game_combat(manager);
        if (!combat) return 0;
        const player_id = caster.player_id;
        const life = combat.player_life[player_id] ?? 0;
        const missing = Math.max(0, combat.player_life_max - life);
        if (missing <= 0) return 0;
        const span = effect_amount_span(effect);
        if (!span) return 0;
        const mid = (span.min + span.max) / 2;
        return Math.min(mid, missing) * heal_player;
    }
    if (effect.kind === "applyStatus") {
        const champ = resolve_champ(manager, caster, target);
        if (!champ || champ.life_points <= 0) return 0;
        const span = effect_amount_span(effect);
        const level = span ? (span.min + span.max) / 2 : 1;
        const per = effect.status_id === "injured" ? status_injured : effect.status_id === "haste" ? status_haste : status_poison;
        return per * Math.max(1, level);
    }
    if (effect.kind === "removeStatusLevels") {
        const champ = resolve_champ(manager, caster, target);
        if (!champ) return 0;
        const has = champ.statuses.some((status) =>
            effect.polarity === "debuff" ? status.status_id === "injured" || status.status_id === "poison" : status.status_id === "haste",
        );
        return has ? cleanse * effect.levels : 0;
    }
    if (effect.kind === "summonChampion") return summon;
    return 0;
}

function resolve_champ(
    manager: entity_manager_definition,
    caster: board_game_champion_component_type,
    target: { kind: "champion"; champion_id: string } | { kind: "player"; player_id: string } | { kind: "self" },
): board_game_champion_component_type | undefined {
    if (target.kind === "self") return caster;
    if (target.kind === "champion") {
        return find_champion(manager, target.champion_id);
    }
    return undefined;
}

export function is_desire_move(move: board_game_move_def_type): boolean {
    return move.role !== "tool";
}
