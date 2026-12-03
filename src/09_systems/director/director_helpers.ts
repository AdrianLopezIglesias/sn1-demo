import type { entity_type } from "../../01_types/entity";
import type { entity_manager_definition } from "../../02_engine/entity_manager";
import type { rts2_resource_id_type } from "../../01_types/rts2/rts2_resource_id";
import { is } from "../../03_helpers/sn1/is";
import { is_missing } from "../../03_helpers/sn1/is";
import { not } from "../../03_helpers/sn1/not";
import type { board_game_mana_color_type } from "../../01_types/boardgame/board_game_combat_types";
import { board_game_mana_colors, empty_board_game_mana } from "../../03_helpers/boardgame/mana_colors";
import { base_home_section_id, chips_in_section } from "../../03_helpers/rts2/rts2_room_mana";
import { harvest_rooms_around_base } from "../../03_helpers/rts2/rts2_region_lookup";
import { unit_identity } from "../../03_helpers/rts2/rts2_duty";
import { unit_is_dead } from "../../03_helpers/hp/unit_is_dead";
import { unit_socket_kind } from "../../07_data/sockets/socket_catalog";
import type { rts2_director_profile_id_type } from "../../01_types/rts2/rts2_director";
import { sim_config } from "../../../sim_config";

export function available_generator_stock(manager: entity_manager_definition, resource_id: rts2_resource_id_type): number {
    let stored_total = 0;
    for (const gen_ent of manager.query(["rts2_mana_generator"])) {
        const gen = gen_ent.components.rts2_mana_generator;
        if (is_missing(gen)) {
            continue;
        }
        const resource_is_this = is(gen.resource_id, "equal_to", resource_id);
        if (resource_is_this) {
            stored_total += gen.stored;
        }
    }
    return stored_total;
}

export function resource_is_available(manager: entity_manager_definition, resource_id: rts2_resource_id_type): boolean {
    const stored_total = available_generator_stock(manager, resource_id);
    return is(stored_total, "larger_than", 0);
}

export function any_resource_is_available(manager: entity_manager_definition, resource_ids: readonly rts2_resource_id_type[]): boolean {
    for (const resource_id of resource_ids) {
        const is_available = resource_is_available(manager, resource_id);
        if (is_available) {
            return true;
        }
    }
    return false;
}

export function owned_bases(manager: entity_manager_definition, team_id: string): entity_type[] {
    return manager.query(["controllable", "location"]).filter((base) => {
        const ctrl = base.components.controllable!;
        return ctrl.owner === team_id && !ctrl.conversion;
    });
}

export function team_units(manager: entity_manager_definition, team_id: string): entity_type[] {
    return manager.query(["team", "hp"]).filter((unit) => {
        if (unit.components.controllable) return false;
        if (unit_is_dead(unit)) return false;
        return unit.components.team!.id === team_id;
    });
}

export function area_color_score(manager: entity_manager_definition, base_id: number): Record<board_game_mana_color_type, number> {
    const scores = empty_board_game_mana();
    const rooms = harvest_rooms_around_base(manager, base_id) ?? new Set<string>();
    const base = manager.get(base_id);
    const home_id = base ? base_home_section_id(base) : null;
    for (const section_id of rooms) {
        if (home_id && section_id === home_id) continue;
        for (const chip of chips_in_section(manager, section_id)) {
            const color = chip.components.mana_chip?.color;
            if (!color) continue;
            scores[color] += 1;
        }
    }
    return scores;
}

export function area_chip_count(manager: entity_manager_definition, base_id: number): number {
    const scores = area_color_score(manager, base_id);
    let n = 0;
    for (const color of board_game_mana_colors) n += scores[color];
    return n;
}

export function recipe_id_for_unit(unit: entity_type): string {
    return unit_identity(unit) ?? (unit.components.team?.unit_id === "tank" ? "tank" : "civilian");
}

export function recipe_counts(units: entity_type[]): Record<string, number> {
    const counts: Record<string, number> = {};
    for (const unit of units) {
        const id = recipe_id_for_unit(unit);
        counts[id] = (counts[id] ?? 0) + 1;
    }
    return counts;
}

export function owned_base_sockets(manager: entity_manager_definition, team_id: string): entity_type[] {
    const kitchens: entity_type[] = [];
    const bases = owned_bases(manager, team_id);
    for (const base of bases) {
        const kind = unit_socket_kind(base);
        const base_is_shop = is(kind, "equal_to", "base");
        if (not(base_is_shop)) {
            continue;
        }
        kitchens.push(base);
    }
    return kitchens;
}

export function team_home_base(manager: entity_manager_definition, team_id: string): entity_type | null {
    const kitchens = owned_base_sockets(manager, team_id);
    const first_kitchen = kitchens[0];
    if (not(is_missing(first_kitchen))) {
        return first_kitchen;
    }
    const bases = owned_bases(manager, team_id);
    const first_base = bases[0];
    if (is_missing(first_base)) {
        return null;
    }
    return first_base;
}

export function team_director_profile(manager: entity_manager_definition, team_id: string): rts2_director_profile_id_type {
    for (const ent of manager.query(["player"])) {
        const player = ent.components.player;
        if (player?.team_id !== team_id) continue;
        if (player.director_profile) return player.director_profile;
    }
    return sim_config.rts2.director_profile;
}
