import type {
    board_game_move_def_type,
    board_game_move_target_type,
    board_game_resolved_target_type,
} from "../../01_types/boardgame/board_game_combat_types";
import type { board_game_champion_component_type } from "../../01_types/components/board_game_champion_component";
import type { entity_manager_definition } from "../../02_engine/entity_manager";
import type { rng_definition } from "../../02_engine/rng";
import { find_champion, get_board_game_combat } from "./get_board_game_combat";
import { check_board_game_winner } from "./check_board_game_winner";
import { apply_or_stack_status } from "./board_game_status";
import { champion_template_by_id } from "../../07_data/boardgame001_champions";
import { effect_amount_span, format_amount_span, plus_count_of, resolve_effect_value, roll_power_locks } from "./effect_amount";

export function describe_board_game_move_target(target: board_game_move_target_type): string {
    if (target === "self") return "Self";
    if (target === "rival") return "Rival player";
    if (target === "weakestEnemy") return "Weakest enemy";
    if (target === "randomEnemy") return "Random enemy";
    if (target === "targetEnemy") return "Choose an enemy";
    if (target === "weakestAlly") return "Weakest ally";
    if (target === "targetAlly") return "Choose an ally";
    if (target === "targetMapLocation") return "Choose a location";
    if (target === "allEnemies") return "All enemy champions in range";
    return "Choose a champion";
}

export function describe_board_game_move_range(range: number | undefined): string {
    if (range === undefined) return "";
    if (range >= 99) return "Range: any";
    if (range === 0) return "Range: self";
    if (range === 1) return "Range: section";
    return `Range: ${range}`;
}

export function describe_board_game_move_target_lines(move: board_game_move_def_type): string[] {
    const lines = [describe_board_game_move_target(move.target)];
    const range = describe_board_game_move_range(move.range);
    if (range) lines.push(range);
    if (move.require_mana_color) {
        lines.push(`Needs ${move.require_mana_color} in room`);
    }
    return lines;
}

export function describe_board_game_move_effects(move: board_game_move_def_type): string {
    const notes: string[] = [];
    for (const effect of move.effects) {
        if (effect.kind === "damagePlayer") {
            const span = effect_amount_span(effect);
            notes.push(`deal ${span ? format_amount_span(span) : "?"} player life`);
        } else if (effect.kind === "healPlayer") {
            const span = effect_amount_span(effect);
            notes.push(`heal ${span ? format_amount_span(span) : "?"} player life`);
        } else if (effect.kind === "damageChampion") {
            const span = effect_amount_span(effect);
            notes.push(`deal ${span ? format_amount_span(span) : "?"} damage`);
        } else if (effect.kind === "healChampion") {
            const span = effect_amount_span(effect);
            notes.push(`heal ${span ? format_amount_span(span) : "?"}`);
        } else if (effect.kind === "applyStatus") {
            const span = effect_amount_span(effect);
            notes.push(`${effect.status_id} ${span ? format_amount_span(span) : "?"}`);
        } else if (effect.kind === "removeStatusLevels") {
            notes.push(`strip ${effect.levels} ${effect.polarity} levels at random`);
        } else if (effect.kind === "transportChampion") {
            notes.push("transport caster to location");
        } else if (effect.kind === "recolor_location_mana") {
            notes.push(`turn ${effect.from} mana ${effect.to}`);
        } else if (effect.kind === "summonChampion") {
            const summoned = champion_template_by_id(effect.template_id);
            notes.push(`summon ${summoned?.name ?? effect.template_id}`);
        } else if (effect.kind === "grantMana") {
            notes.push(`gain ${effect.amount} ${effect.color}`);
        }
    }
    return notes.length > 0 ? notes.join(", ") : move.name;
}

export function describe_board_game_move(
    manager: entity_manager_definition,
    caster: board_game_champion_component_type,
    move: board_game_move_def_type,
    resolved: Exclude<board_game_resolved_target_type, { kind: "needPick" } | { kind: "needPickLocation" } | { kind: "none" }>,
): string {
    const combat = get_board_game_combat(manager);
    if (!combat) return move.name;
    const notes: string[] = [];
    let target_champ: board_game_champion_component_type | undefined;
    if (resolved.kind === "champion") {
        target_champ = find_champion(manager, resolved.champion_id);
    }
    for (const effect of move.effects) {
        const span = effect_amount_span(effect);
        const shown = span ? format_amount_span(span) : "?";
        if (effect.kind === "damagePlayer") {
            const player_id =
                resolved.kind === "player" ? resolved.player_id : other_player_from_caster(caster.player_id, combat.player_life);
            if (!player_id) continue;
            notes.push(`-${shown} ${player_id} life`);
        } else if (effect.kind === "healPlayer") {
            notes.push(`+${shown} ${caster.player_id} life`);
        } else if (effect.kind === "damageChampion" && target_champ) {
            notes.push(`-${shown} ${target_champ.name}`);
        } else if (effect.kind === "damageChampion" && resolved.kind === "champions") {
            notes.push(`-${shown} rival champions`);
        } else if (effect.kind === "healChampion" && target_champ) {
            notes.push(`+${shown} ${target_champ.name}`);
        } else if (effect.kind === "applyStatus" && target_champ) {
            notes.push(`${effect.status_id} ${shown} ${target_champ.name}`);
        } else if (effect.kind === "removeStatusLevels" && target_champ) {
            notes.push(`strip ${effect.levels} ${effect.polarity} ${target_champ.name}`);
        } else if (effect.kind === "transportChampion" && resolved.kind === "mapLocation") {
            notes.push(`to ${resolved.section_id}`);
        } else if (effect.kind === "recolor_location_mana") {
            notes.push(`${effect.from} to ${effect.to}`);
        } else if (effect.kind === "summonChampion") {
            const summoned = champion_template_by_id(effect.template_id);
            notes.push(`summon ${summoned?.name ?? effect.template_id}`);
        } else if (effect.kind === "grantMana") {
            notes.push(`+${effect.amount} ${effect.color}`);
        }
    }
    return notes.length > 0 ? notes.join("   ") : move.name;
}

export function apply_board_game_move(
    manager: entity_manager_definition,
    rng: rng_definition,
    caster: board_game_champion_component_type,
    move: board_game_move_def_type,
    resolved: Exclude<board_game_resolved_target_type, { kind: "needPick" } | { kind: "needPickLocation" } | { kind: "none" }>,
): void {
    const combat = get_board_game_combat(manager);
    if (!combat) return;

    const notes: string[] = [];
    let target_champ: board_game_champion_component_type | undefined;
    if (resolved.kind === "champion") {
        target_champ = find_champion(manager, resolved.champion_id);
    }

    const plus_count = plus_count_of(roll_power_locks(rng));
    for (const effect of move.effects) {
        const rolled = resolve_effect_value(effect, plus_count) ?? 0;
        if (effect.kind === "damagePlayer") {
            const player_id =
                resolved.kind === "player" ? resolved.player_id : other_player_from_caster(caster.player_id, combat.player_life);
            if (!player_id) continue;
            const before = combat.player_life[player_id] ?? 0;
            combat.player_life[player_id] = Math.max(0, before - rolled);
            notes.push(`-${rolled} ${player_id} life`);
        } else if (effect.kind === "healPlayer") {
            const before = combat.player_life[caster.player_id] ?? 0;
            combat.player_life[caster.player_id] = Math.min(combat.player_life_max, before + rolled);
            notes.push(`+${combat.player_life[caster.player_id] - before} ${caster.player_id} life`);
        } else if (effect.kind === "damageChampion" && target_champ) {
            target_champ.life_points = Math.max(0, target_champ.life_points - rolled);
            notes.push(`-${rolled} ${target_champ.name}`);
        } else if (effect.kind === "healChampion" && target_champ) {
            const before = target_champ.life_points;
            target_champ.life_points = Math.min(target_champ.life_points_max, before + rolled);
            notes.push(`+${target_champ.life_points - before} ${target_champ.name}`);
        } else if (effect.kind === "applyStatus" && target_champ) {
            apply_or_stack_status(target_champ, effect.status_id, Math.max(1, rolled), combat.turn_clock, effect.duration_turns ?? 0);
            notes.push(`${effect.status_id} ${target_champ.name}`);
        } else if (effect.kind === "removeStatusLevels" && target_champ) {
            notes.push(`strip ${effect.levels} ${effect.polarity} ${target_champ.name}`);
        } else if (effect.kind === "transportChampion" && resolved.kind === "mapLocation") {
            notes.push(`to ${resolved.section_id}`);
        }
    }

    combat.status_text = `${caster.name} ${move.name}  ${notes.join("  ")}`;
    check_board_game_winner(manager);
}

function other_player_from_caster(caster_player_id: string, player_life: Record<string, number>): string | null {
    for (const id of Object.keys(player_life)) {
        if (id !== caster_player_id) return id;
    }
    return null;
}
