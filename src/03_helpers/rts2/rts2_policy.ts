import type { entity_type } from "../../01_types/entity";
import type { identity_id_type } from "../../01_types/rts2/rts2_duty";
import type { mana_component_type } from "../../01_types/components/mana_component";
import { type rts2_resource_id_type, rts2_resource_ids } from "../../01_types/rts2/rts2_resource_id";
import type { rts2_stock_policy_type } from "../../07_data/sim_config/rts2_scene_config";
import { sim_config } from "../../../sim_config";
import { board_game_mana_colors } from "../boardgame/mana_colors";
import { board_game_mana_held } from "../boardgame/mana_cost";
import { unit_identity } from "./rts2_duty";

export function rts2_bag_held(bag: mana_component_type | undefined): number {
    if (!bag) return 0;
    let n = 0;
    for (const color of board_game_mana_colors) n += bag[color] ?? 0;
    for (const id of rts2_resource_ids) n += bag[id] ?? 0;
    return n;
}

export function stock_extra(unit: entity_type, resource_id: rts2_resource_id_type): number {
    const bag = unit.components.mana;
    if (!bag) return 0;
    const keep = stock_keep(unit, resource_id);
    if (keep <= 0) return 0;
    return Math.max(0, (bag[resource_id] ?? 0) - keep);
}

export function has_stock_extra(unit: entity_type): boolean {
    const policy = unit_stock_policy(unit);
    for (const id of Object.keys(policy.minimum_to_keep) as rts2_resource_id_type[]) {
        if (stock_extra(unit, id) > 0) return true;
    }
    return false;
}

export function unit_stock_policy(unit: entity_type): rts2_stock_policy_type {
    const identity: identity_id_type = unit_identity(unit) ?? "civilian";
    return sim_config.rts2.policy[identity];
}

export function stock_keep(unit: entity_type, resource_id: string): number {
    const value = unit_stock_policy(unit).minimum_to_keep[resource_id as rts2_resource_id_type];
    if (value === undefined) {
        return 0;
    }
    return value;
}

export function stock_required_pickup(unit: entity_type, resource_id: string): number {
    const value = unit_stock_policy(unit).required_pickup[resource_id as rts2_resource_id_type];
    if (value === undefined) {
        return 0;
    }
    return value;
}

export function stock_fill(unit: entity_type, resource_id: string): number {
    return stock_keep(unit, resource_id) + stock_required_pickup(unit, resource_id);
}

export function reserved_held(unit: entity_type): number {
    const bag = unit.components.mana;
    if (!bag) return 0;
    const policy = unit_stock_policy(unit);
    let reserved = 0;
    for (const [id, keep] of Object.entries(policy.minimum_to_keep)) {
        if ((keep ?? 0) <= 0) continue;
        reserved += Math.min(bag[id as rts2_resource_id_type] ?? 0, keep ?? 0);
    }
    return reserved;
}

export function cargo_held(unit: entity_type): number {
    const bag = unit.components.mana;
    if (!bag) return 0;
    return Math.max(0, board_game_mana_held(bag) - reserved_held(unit));
}
