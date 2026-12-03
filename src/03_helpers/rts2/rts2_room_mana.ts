import type { entity_type } from "../../01_types/entity";
import type { entity_manager_definition } from "../../02_engine/entity_manager";
import type { board_game_mana_color_type } from "../../01_types/boardgame/board_game_combat_types";
import type { board_game_mana_cost_type } from "../../01_types/boardgame/board_game_combat_types";
import type { chamber_rect_type } from "../../01_types/components/board_game_section_component";
import type { rng_definition } from "../../02_engine/rng";
import { board_game_mana_colors } from "../boardgame/mana_colors";
import { get_entity_center } from "../math/geometry";
import { section_id_at_world } from "./rts2_region_lookup";
import { unit_assigned_base_id } from "./rts2_duty";
import { rts2_chip_section, rts2_chips_in_section, rts2_gens_in_section } from "./rts2_spatial_cache";

export function base_home_section_id(base: entity_type): string | null {
    return base.components.rts2_base_home?.section_id ?? base.components.rts2_base_regions?.home_section_id ?? null;
}

export function chamber_rects_for_section(manager: entity_manager_definition, section_id: string): chamber_rect_type[] | null {
    for (const ent of manager.query(["board_game_section"])) {
        const section = ent.components.board_game_section!;
        if (section.kind !== "chamber") continue;
        if (section.section_id !== section_id) continue;
        return section.rects;
    }
    return null;
}

export function chips_in_section(manager: entity_manager_definition, section_id: string): entity_type[] {
    return rts2_chips_in_section(manager, section_id);
}

export function generators_in_section(manager: entity_manager_definition, section_id: string): entity_type[] {
    return rts2_gens_in_section(manager, section_id);
}

export function mana_colors_in_section(manager: entity_manager_definition, section_id: string): board_game_mana_color_type[] {
    const colors: board_game_mana_color_type[] = [];
    for (const chip of chips_in_section(manager, section_id)) {
        colors.push(chip.components.mana_chip!.color);
    }
    return colors;
}

export function chip_is_at_assigned_base(manager: entity_manager_definition, unit: entity_type, chip: entity_type): boolean {
    const assigned_id = unit_assigned_base_id(unit);
    if (assigned_id == null) return false;
    const base = manager.get(assigned_id);
    if (!base) return false;
    const home_id = base_home_section_id(base);
    if (!home_id) return false;
    return rts2_chip_section(manager, chip) === home_id;
}

export function chip_is_at_base_home(manager: entity_manager_definition, chip: entity_type): boolean {
    const section_id = rts2_chip_section(manager, chip);
    if (!section_id) return false;
    for (const base of manager.query(["controllable"])) {
        if (base_home_section_id(base) === section_id) return true;
    }
    return false;
}

export function chip_is_at_friendly_closed_base(manager: entity_manager_definition, unit: entity_type, chip: entity_type): boolean {
    const team_id = unit.components.team?.id;
    if (!team_id) return false;
    const section_id = rts2_chip_section(manager, chip);
    if (!section_id) return false;
    for (const base of manager.query(["controllable"])) {
        const ctrl = base.components.controllable!;
        if (ctrl.owner !== team_id) continue;
        if (base_home_section_id(base) !== section_id) continue;
        return base.components.rts2_base_home?.offer_resources !== true;
    }
    return false;
}

function empty_held(): Record<board_game_mana_color_type, number> {
    return { red: 0, green: 0, blue: 0, yellow: 0, purple: 0 };
}

function base_bag_for_section(manager: entity_manager_definition, section_id: string) {
    for (const base of manager.query(["controllable", "mana"])) {
        if (base_home_section_id(base) !== section_id) continue;
        return base.components.mana!;
    }
    return null;
}

function count_colors(chips: entity_type[]): Record<board_game_mana_color_type, number> {
    const held = empty_held();
    for (const chip of chips) {
        const c = chip.components.mana_chip!;
        held[c.color] += c.amount ?? 1;
    }
    return held;
}

function section_mana_held(manager: entity_manager_definition, section_id: string): Record<board_game_mana_color_type, number> {
    const bag = base_bag_for_section(manager, section_id);
    if (bag) {
        const held = empty_held();
        for (const color of board_game_mana_colors) held[color] = bag[color];
        return held;
    }
    return count_colors(chips_in_section(manager, section_id));
}

export function mana_cost_amount(cost: board_game_mana_cost_type): number {
    let n = cost.any ?? 0;
    for (const color of board_game_mana_colors) {
        n += cost[color] ?? 0;
    }
    return n;
}

export function room_mana_pay_cost(
    manager: entity_manager_definition,
    section_id: string,
    cost: board_game_mana_cost_type,
    allow_any_fallback: boolean,
): board_game_mana_cost_type | null {
    if (can_pay_room_mana(manager, section_id, cost)) return cost;
    if (!allow_any_fallback) return null;
    const n = mana_cost_amount(cost);
    if (n <= 0) return null;
    const fallback: board_game_mana_cost_type = { any: n };
    if (!can_pay_room_mana(manager, section_id, fallback)) return null;
    return fallback;
}

export function can_afford_check(manager: entity_manager_definition, section_id: string, cost: board_game_mana_cost_type): boolean {
    return can_pay_room_mana(manager, section_id, cost);
}

export function can_pay_room_mana(manager: entity_manager_definition, section_id: string, cost: board_game_mana_cost_type): boolean {
    const held = section_mana_held(manager, section_id);
    let reserved = 0;
    for (const color of board_game_mana_colors) {
        const need = cost[color] ?? 0;
        if (held[color] < need) return false;
        reserved += need;
    }
    const total = board_game_mana_colors.reduce((s, c) => s + held[c], 0);
    return total - reserved >= (cost.any ?? 0);
}

export function pay_room_mana(
    manager: entity_manager_definition,
    section_id: string,
    cost: board_game_mana_cost_type,
    rng: rng_definition,
): boolean {
    if (!can_pay_room_mana(manager, section_id, cost)) return false;
    const bag = base_bag_for_section(manager, section_id);
    if (bag) {
        for (const color of board_game_mana_colors) {
            bag[color] -= cost[color] ?? 0;
        }
        let any_left = cost.any ?? 0;
        while (any_left > 0) {
            const bag_colors = board_game_mana_colors.filter((c) => bag[c] > 0);
            if (bag_colors.length === 0) break;
            const pick = bag_colors[rng.generate_int(0, bag_colors.length - 1)]!;
            bag[pick] -= 1;
            any_left -= 1;
        }
        return true;
    }
    const chips = chips_in_section(manager, section_id);
    const take = (color: board_game_mana_color_type, n: number) => {
        let left = n;
        for (const chip of chips) {
            if (left <= 0) break;
            const c = chip.components.mana_chip!;
            if (c.color !== color) continue;
            if (c.claimed_by != null) continue;
            const pile = c.amount ?? 1;
            const grab = Math.min(left, pile);
            c.amount = pile - grab;
            left -= grab;
            if (c.amount <= 0) manager.destroy(chip.id);
        }
    };
    for (const color of board_game_mana_colors) {
        take(color, cost[color] ?? 0);
    }
    return true;
}
