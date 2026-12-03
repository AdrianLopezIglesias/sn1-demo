import type { entity_type } from "../../01_types/entity";
import { sees_entity } from "./rts2_sight";
import { rts2_gens_of_resource } from "./rts2_spatial_cache";
import type { entity_manager_definition } from "../../02_engine/entity_manager";

import type { drop_cargo_piece_type } from "../../01_types/components/goal_component";
import type { rts2_resource_id_type } from "../../01_types/rts2/rts2_resource_id";
import type { goal_score_type } from "../../01_types/goal_score";
import { goal_score } from "../../01_types/goal_score";
import type { rts2_goal_proposal_type } from "../../01_types/rts2/rts2_resolver";
import { get_entity_center } from "../math/geometry";
import { rts2_bag_held, stock_fill, stock_keep } from "./rts2_policy";
import { unit_assigned_base_id } from "./rts2_duty";
import { all_of } from "../sn1/any_of";
import { is } from "../sn1/is";
import { get_property } from "../sn1/get_property";
import { is_array, is_missing, is_number } from "../sn1/is";
import { not } from "../sn1/not";
import { sim_config } from "../../../sim_config";
import { firm_market_is_running } from "./rts2_economy";

export const coffee_ingredient_ids: readonly rts2_resource_id_type[] = ["coffee", "mug", "water", "heat"];

export const coffee_material_ids: readonly rts2_resource_id_type[] = [...coffee_ingredient_ids, "hot_water"];

export const coffee_ingredients_required_pickup = 5;

export type resource_source_type = {
    id: number;
    resource_id: rts2_resource_id_type;
    dist: number;
};

export function pocket_want(unit: entity_type, resource_id: rts2_resource_id_type): number {
    const held = unit.components.mana?.[resource_id] ?? 0;
    const keep = stock_keep(unit, resource_id);
    if (keep > 0) return Math.max(0, keep - held);
    return Math.max(0, 1 - held);
}

export function ids_below_fill(unit: entity_type, ids: readonly rts2_resource_id_type[]): rts2_resource_id_type[] {
    const bag = unit.components.mana;
    const out: rts2_resource_id_type[] = [];
    for (const id of ids) {
        const fill = stock_fill(unit, id);
        if (fill <= 0) continue;
        if ((bag?.[id] ?? 0) < fill) out.push(id);
    }
    return out;
}

export function job_dump_ids(_unit: entity_type): readonly string[] {
    return [];
}

export function materials_held(unit: entity_type, ids: readonly rts2_resource_id_type[]): number {
    const bag = unit.components.mana;
    if (!bag) return 0;
    let n = 0;
    for (const id of ids) n += bag[id] ?? 0;
    return n;
}

export function drop_ids(unit: entity_type): readonly string[] {
    const ids = [...job_dump_ids(unit)];
    if (materials_held(unit, coffee_material_ids) >= coffee_ingredients_required_pickup) {
        for (const id of coffee_material_ids) {
            if (!ids.includes(id)) ids.push(id);
        }
    }
    return ids;
}

export function unit_is_within_drop_range_of_assigned_base(manager: entity_manager_definition, unit: entity_type): boolean {
    const assigned_base_id = unit_assigned_base_id(unit);
    if (assigned_base_id === null) {
        return false;
    }
    const assigned_base = manager.get(assigned_base_id);
    if (assigned_base === undefined) {
        return false;
    }
    if (assigned_base.components.location === undefined) {
        return false;
    }
    if (unit.components.location === undefined) {
        return false;
    }
    const from = get_entity_center(unit);
    const to = get_entity_center(assigned_base);
    const distance = Math.hypot(to.x - from.x, to.y - from.y);
    const drop_range = sim_config.rts2.map.mana.drop_range;
    if (distance > drop_range) {
        return false;
    }
    return true;
}

export function extras_held(unit: entity_type, ids: readonly rts2_resource_id_type[]): number {
    const bag = unit.components.mana;
    if (!bag) return 0;
    let n = 0;
    for (const id of ids) {
        n += Math.max(0, (bag[id] ?? 0) - stock_keep(unit, id));
    }
    return n;
}

export function trip_full(unit: entity_type, ids: readonly rts2_resource_id_type[]): boolean {
    const bag = unit.components.mana;
    if (!bag) return false;
    for (const id of ids) {
        const fill = stock_fill(unit, id);
        if (fill <= 0) continue;
        if ((bag[id] ?? 0) < fill) return false;
    }
    return true;
}

export function can_pick(entity: entity_type): boolean {
    const bag = entity.components.mana;
    if (!bag) return false;
    return rts2_bag_held(bag) < bag.maximum;
}

export function nearest_generator(
    manager: entity_manager_definition,
    entity: entity_type,
    ids: readonly rts2_resource_id_type[],
): resource_source_type | null {
    const my = get_entity_center(entity);
    let best: resource_source_type | null = null;
    for (const gen_ent of manager.query(["rts2_mana_generator", "location"])) {
        const gen = gen_ent.components.rts2_mana_generator!;
        if (!ids.includes(gen.resource_id)) continue;
        // She only knows spawners in rooms she has walked into.
        if (!sees_entity(manager, entity, gen_ent)) continue;
        if (gen.stored <= 0) continue;
        const to = get_entity_center(gen_ent);
        const dist = Math.hypot(to.x - my.x, to.y - my.y);
        if (best && dist >= best.dist) continue;
        best = { id: gen_ent.id, resource_id: gen.resource_id, dist };
    }
    return best;
}

export function nearest_owned_base_stock(
    manager: entity_manager_definition,
    entity: entity_type,
    ids: readonly rts2_resource_id_type[],
): resource_source_type | null {
    const team_id = entity.components.team?.id;
    if (!team_id) return null;
    const my = get_entity_center(entity);
    let best: resource_source_type | null = null;
    for (const base of manager.query(["controllable", "mana", "location"])) {
        const ctrl = base.components.controllable!;
        if (ctrl.owner !== team_id || ctrl.conversion) continue;
        const bag = base.components.mana!;
        const to = get_entity_center(base);
        const dist = Math.hypot(to.x - my.x, to.y - my.y);
        for (const id of ids) {
            if ((bag[id] ?? 0) <= 0) continue;
            if (pocket_want(entity, id) <= 0) continue;
            if (best && dist >= best.dist) continue;
            best = { id: base.id, resource_id: id, dist };
        }
    }
    return best;
}

function list_self_sources(
    manager: entity_manager_definition,
    entity: entity_type,
    ids: readonly rts2_resource_id_type[],
    require_want: boolean,
): resource_source_type[] {
    const my = get_entity_center(entity);
    const sources: resource_source_type[] = [];
    const wanted_gens = ids.flatMap((id) => rts2_gens_of_resource(manager, id));
    for (const gen_ent of wanted_gens) {
        const gen = gen_ent.components.rts2_mana_generator;
        if (is_missing(gen)) {
            continue;
        }
        const resource_is_wanted = ids.includes(gen.resource_id);
        const gen_has_store = gen.stored > 0;
        // She only knows spawners in rooms she has walked into.
        const gen_is_usable = resource_is_wanted && gen_has_store && sees_entity(manager, entity, gen_ent);
        if (gen_is_usable) {
            const to = get_entity_center(gen_ent);
            const dist = Math.hypot(to.x - my.x, to.y - my.y);
            sources.push({
                id: gen_ent.id,
                resource_id: gen.resource_id,
                dist,
            });
        }
    }
    const team_id = get_property(entity, "components.team.id");
    const firm_is_on = firm_market_is_running();
    for (const crafter_ent of manager.query(["rts2_crafter", "mana", "location"])) {
        // Every worker carries her own small crafter. A worker's bag, hers or a teammate's, is not a place to pick from:
        // a teammate walks around, so picking from her turns into a chase. Units move between workers only by sharing.
        const crafter_is_a_worker = not(is_missing(crafter_ent, "components.rts2_duty"));
        if (crafter_is_a_worker) {
            continue;
        }
        const crafter_is_shop_base = not(is_missing(crafter_ent, "components.controllable"));
        const skip_shop_crafter = all_of(firm_is_on, crafter_is_shop_base);
        if (skip_shop_crafter) {
            continue;
        }
        const bag = crafter_ent.components.mana;
        if (is_missing(bag)) {
            continue;
        }
        const to = get_entity_center(crafter_ent);
        const dist = Math.hypot(to.x - my.x, to.y - my.y);
        for (const id of ids) {
            const stored = bag[id] || 0;
            const crafter_has_store = stored > 0;
            const unit_wants_this = pocket_want(entity, id) > 0;
            const stock_is_usable = crafter_has_store && (unit_wants_this || not(require_want));
            if (stock_is_usable) {
                sources.push({
                    id: crafter_ent.id,
                    resource_id: id,
                    dist,
                });
            }
        }
    }
    if (is_missing(team_id)) {
        return sources;
    }
    if (firm_is_on) {
        return sources;
    }
    for (const base of manager.query(["controllable", "mana", "location"])) {
        const ctrl = base.components.controllable;
        if (is_missing(ctrl)) {
            continue;
        }
        const base_is_not_ours = ctrl.owner !== team_id || ctrl.conversion;
        if (base_is_not_ours) {
            continue;
        }
        const bag = base.components.mana;
        if (is_missing(bag)) {
            continue;
        }
        const to = get_entity_center(base);
        const dist = Math.hypot(to.x - my.x, to.y - my.y);
        for (const id of ids) {
            const stored = bag[id] || 0;
            const base_has_store = stored > 0;
            const unit_wants_this = pocket_want(entity, id) > 0;
            const stock_is_usable = base_has_store && (unit_wants_this || not(require_want));
            if (stock_is_usable) {
                sources.push({
                    id: base.id,
                    resource_id: id,
                    dist,
                });
            }
        }
    }
    return sources;
}

export function self_source_by_id(
    manager: entity_manager_definition,
    entity: entity_type,
    ids: readonly rts2_resource_id_type[],
    source_id: unknown,
    require_want: boolean,
): resource_source_type | null {
    if (is_missing(source_id)) {
        return null;
    }
    const sources = list_self_sources(manager, entity, ids, require_want);
    for (const source of sources) {
        const is_the_source = is(source.id, "equal_to", source_id);
        if (is_the_source) {
            return source;
        }
    }
    return null;
}

export function nearest_self_source(
    manager: entity_manager_definition,
    entity: entity_type,
    ids: readonly rts2_resource_id_type[],
    require_want: boolean = true,
): resource_source_type | null {
    const sources = list_self_sources(manager, entity, ids, require_want);
    const no_sources = is(sources.length, "equal_to", 0);
    if (no_sources) {
        return null;
    }
    sources.sort((left, right) => left.dist - right.dist);
    const closest_source = sources[0];
    if (is_missing(closest_source)) {
        return null;
    }
    return closest_source;
}

export function pick_cargo_amount(cargo: unknown, resource_id: unknown): number {
    if (not(is_array(cargo))) {
        return 0;
    }
    for (const piece of cargo) {
        const piece_id = get_property(piece, "resource_id");
        const id_is_listed = is(piece_id, "equal_to", resource_id);
        if (not(id_is_listed)) {
            continue;
        }
        const amount = get_property(piece, "amount");
        if (not(is_number(amount))) {
            return 0;
        }
        return amount;
    }
    return 0;
}

export function pick_cargo_includes(cargo: unknown, resource_id: unknown): boolean {
    const amount = pick_cargo_amount(cargo, resource_id);
    return is(amount, "larger_than", 0);
}

export function pick_resource_proposal(
    entity: entity_type,
    source: resource_source_type,
    amount: number,
    score: goal_score_type,
): rts2_goal_proposal_type {
    const cargo: drop_cargo_piece_type[] = [
        {
            resource_id: source.resource_id,
            amount,
        },
    ];
    const current_goal = entity.components.goal;
    const current_type = get_property(entity, "components.goal.type");
    const current_target_id = get_property(entity, "components.goal.target_id");
    const current_cargo = get_property(entity, "components.goal.cargo");
    const current_is_pick = is(current_type, "equal_to", "pickMana");
    const same_target = is(current_target_id, "equal_to", source.id);
    const same_cargo = drop_cargo_lists_are_the_same(current_cargo, cargo);
    const keep_current_pick = all_of(current_is_pick, same_target, same_cargo);
    const reuse_current_pick = all_of(keep_current_pick, not(is_missing(current_goal)));
    let chosen_goal = {
        type: "pickMana" as const,
        assigner: "ai" as const,
        status: "progress" as const,
        score: goal_score(1),
        target_id: source.id,
        resource_id: source.resource_id,
        cargo,
    };
    if (reuse_current_pick) {
        chosen_goal = current_goal as typeof chosen_goal;
    }
    return { score, goal: chosen_goal };
}

export function drop_resource_lists_are_the_same(left: unknown, right: unknown): boolean {
    if (not(is_array(left))) {
        return false;
    }
    if (not(is_array(right))) {
        return false;
    }
    if (is(left.length, "different_than", right.length)) {
        return false;
    }
    for (let index = 0; index < left.length; index++) {
        const left_id = left[index];
        const right_id = right[index];
        const ids_match = is(left_id, "equal_to", right_id);
        if (not(ids_match)) {
            return false;
        }
    }
    return true;
}

export function drop_cargo_lists_are_the_same(left: unknown, right: unknown): boolean {
    if (not(is_array(left))) {
        return false;
    }
    if (not(is_array(right))) {
        return false;
    }
    if (is(left.length, "different_than", right.length)) {
        return false;
    }
    for (let index = 0; index < left.length; index++) {
        const left_piece = left[index];
        const right_piece = right[index];
        const left_id = get_property(left_piece, "resource_id");
        const right_id = get_property(right_piece, "resource_id");
        const left_amount = get_property(left_piece, "amount");
        const right_amount = get_property(right_piece, "amount");
        const ids_match = is(left_id, "equal_to", right_id);
        const amounts_match = is(left_amount, "equal_to", right_amount);
        const pieces_match = all_of(ids_match, amounts_match);
        if (not(pieces_match)) {
            return false;
        }
    }
    return true;
}

// The two cargo lists name the same resources, whatever the amounts.
// A pick of 3 sun and a pick of 2 sun from the same spawner are the same trip; a pick of sun and one of water are not.
export function cargo_lists_carry_the_same_resources(left: unknown, right: unknown): boolean {
    if (not(is_array(left))) {
        return false;
    }
    if (not(is_array(right))) {
        return false;
    }
    const left_ids = new Set((left as unknown[]).map((piece: unknown) => get_property(piece, "resource_id")));
    const right_ids = new Set((right as unknown[]).map((piece: unknown) => get_property(piece, "resource_id")));
    if (is(left_ids.size, "different_than", right_ids.size)) {
        return false;
    }
    for (const id of left_ids) {
        if (not(right_ids.has(id))) {
            return false;
        }
    }
    return true;
}

export function drop_at_base_proposal(
    entity: entity_type,
    base_id: number,
    cargo: readonly drop_cargo_piece_type[],
    score: goal_score_type,
): rts2_goal_proposal_type {
    const copied_cargo: drop_cargo_piece_type[] = [];
    for (const piece of cargo) {
        copied_cargo.push({
            resource_id: piece.resource_id,
            amount: piece.amount,
        });
    }
    const current_goal = entity.components.goal;
    const current_type = get_property(entity, "components.goal.type");
    const current_target_id = get_property(entity, "components.goal.target_id");
    const current_cargo = get_property(entity, "components.goal.cargo");
    const current_is_drop = is(current_type, "equal_to", "dropMana");
    const same_target = is(current_target_id, "equal_to", base_id);
    const same_cargo = drop_cargo_lists_are_the_same(current_cargo, copied_cargo);
    const keep_current_drop = all_of(current_is_drop, same_target, same_cargo);
    const reuse_current_drop = all_of(keep_current_drop, not(is_missing(current_goal)));
    let chosen_goal = {
        type: "dropMana" as const,
        assigner: "ai" as const,
        status: "progress" as const,
        score: goal_score(1),
        target_id: base_id,
        cargo: copied_cargo,
    };
    if (reuse_current_drop) {
        chosen_goal = current_goal as typeof chosen_goal;
    }
    return { score, goal: chosen_goal };
}
