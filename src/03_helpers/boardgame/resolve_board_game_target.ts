import type {
    board_game_mana_color_type,
    board_game_move_target_type,
    board_game_resolved_target_type,
} from "../../01_types/boardgame/board_game_combat_types";
import type { board_game_champion_component_type } from "../../01_types/components/board_game_champion_component";
import type { entity_manager_definition } from "../../02_engine/entity_manager";
import type { rng_definition } from "../../02_engine/rng";
import { champion_entities, other_board_game_player_id } from "./get_board_game_combat";
import {
    champion_marker_section_id,
    filter_sections_by_mana_color,
    is_champion_in_move_range,
    sections_in_move_range,
} from "./section_range";

function living(manager: entity_manager_definition): board_game_champion_component_type[] {
    return champion_entities(manager)
        .map((e) => e.components.board_game_champion!)
        .filter((c) => c.life_points > 0);
}

function by_lowest_life(champs: board_game_champion_component_type[]): board_game_champion_component_type | undefined {
    if (champs.length === 0) return undefined;
    const sorted = [...champs].sort((a, b) => {
        if (a.life_points !== b.life_points) return a.life_points - b.life_points;
        return a.champion_id.localeCompare(b.champion_id);
    });
    return sorted[0];
}

function enemies_of(
    caster: board_game_champion_component_type,
    all: board_game_champion_component_type[],
): board_game_champion_component_type[] {
    return all.filter((c) => c.player_id !== caster.player_id);
}

function allies_of(
    caster: board_game_champion_component_type,
    all: board_game_champion_component_type[],
): board_game_champion_component_type[] {
    return all.filter((c) => c.player_id === caster.player_id && c.champion_id !== caster.champion_id);
}

function in_range_of(
    manager: entity_manager_definition,
    caster: board_game_champion_component_type,
    champs: board_game_champion_component_type[],
    range: number | undefined,
): board_game_champion_component_type[] {
    return champs.filter((c) => is_champion_in_move_range(manager, caster.champion_id, c.champion_id, range));
}

export function board_game_move_has_targets(
    manager: entity_manager_definition,
    caster: board_game_champion_component_type,
    target: board_game_move_target_type,
    range?: number,
    require_mana_color?: board_game_mana_color_type,
): boolean {
    const all = living(manager);
    if (target === "allEnemies" || target === "targetEnemy" || target === "randomEnemy" || target === "weakestEnemy") {
        return in_range_of(manager, caster, enemies_of(caster, all), range).length > 0;
    }
    if (target === "targetMapLocation") {
        const from_id = champion_marker_section_id(manager, caster.champion_id);
        if (!from_id) return false;
        const options = filter_sections_by_mana_color(
            manager,
            sections_in_move_range(manager, from_id, range, caster.champion_id),
            require_mana_color,
        );
        return options.length > 0;
    }
    if (target === "self") {
        return caster.life_points > 0 && is_champion_in_move_range(manager, caster.champion_id, caster.champion_id, range);
    }
    if (target === "rival") {
        return !!other_board_game_player_id(manager, caster.player_id);
    }
    if (target === "targetAlly" || target === "weakestAlly") {
        const allies = in_range_of(manager, caster, allies_of(caster, all), range);
        if (allies.length > 0) return true;
        return is_champion_in_move_range(manager, caster.champion_id, caster.champion_id, range);
    }
    return in_range_of(manager, caster, all, range).length > 0;
}

export function resolve_board_game_target(
    manager: entity_manager_definition,
    rng: rng_definition,
    caster: board_game_champion_component_type,
    target: board_game_move_target_type,
    range?: number,
    require_mana_color?: board_game_mana_color_type,
): board_game_resolved_target_type {
    const all = living(manager);
    if (target === "allEnemies") {
        const ids = in_range_of(manager, caster, enemies_of(caster, all), range).map((c) => c.champion_id);
        if (ids.length === 0) return { kind: "none" };
        return { kind: "champions", champion_ids: ids };
    }
    if (target === "targetMapLocation") {
        const from_id = champion_marker_section_id(manager, caster.champion_id);
        if (!from_id) return { kind: "none" };
        const option_section_ids = filter_sections_by_mana_color(
            manager,
            sections_in_move_range(manager, from_id, range, caster.champion_id),
            require_mana_color,
        );
        if (option_section_ids.length === 0) return { kind: "none" };
        return { kind: "needPickLocation", option_section_ids };
    }
    if (target === "self") {
        if (caster.life_points <= 0) return { kind: "none" };
        if (!is_champion_in_move_range(manager, caster.champion_id, caster.champion_id, range)) {
            return { kind: "none" };
        }
        return { kind: "champion", champion_id: caster.champion_id };
    }
    if (target === "rival") {
        const other = other_board_game_player_id(manager, caster.player_id);
        if (!other) return { kind: "none" };
        return { kind: "player", player_id: other };
    }
    if (target === "weakestEnemy") {
        const pick = by_lowest_life(in_range_of(manager, caster, enemies_of(caster, all), range));
        if (!pick) return { kind: "none" };
        return { kind: "champion", champion_id: pick.champion_id };
    }
    if (target === "randomEnemy") {
        const foes = in_range_of(manager, caster, enemies_of(caster, all), range);
        if (foes.length === 0) return { kind: "none" };
        const pick = foes[rng.generate_int(0, foes.length - 1)];
        return { kind: "champion", champion_id: pick.champion_id };
    }
    if (target === "weakestAlly") {
        const pool = in_range_of(manager, caster, allies_of(caster, all), range);
        const pick =
            pool.length > 0
                ? by_lowest_life(pool)
                : is_champion_in_move_range(manager, caster.champion_id, caster.champion_id, range)
                  ? caster
                  : undefined;
        if (!pick || pick.life_points <= 0) return { kind: "none" };
        return { kind: "champion", champion_id: pick.champion_id };
    }
    if (target === "targetEnemy") {
        const ids = in_range_of(manager, caster, enemies_of(caster, all), range).map((c) => c.champion_id);
        if (ids.length === 0) return { kind: "none" };
        return { kind: "needPick", option_champion_ids: ids };
    }
    if (target === "targetAlly") {
        const ids = in_range_of(manager, caster, allies_of(caster, all), range).map((c) => c.champion_id);
        if (ids.length === 0) return { kind: "none" };
        return { kind: "needPick", option_champion_ids: ids };
    }
    const ids = in_range_of(manager, caster, all, range).map((c) => c.champion_id);
    if (ids.length === 0) return { kind: "none" };
    return { kind: "needPick", option_champion_ids: ids };
}
