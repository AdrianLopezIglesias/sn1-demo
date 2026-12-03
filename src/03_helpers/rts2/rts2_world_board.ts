import type { rts2_dock_component_type } from "../../01_types/components/rts2_dock_component";
import type { entity_type } from "../../01_types/entity";
import { explore_cost_resource_id } from "../../07_data/identities/sight";
import type { entity_manager_definition } from "../../02_engine/entity_manager";
import type { rts2_resource_id_type } from "../../01_types/rts2/rts2_resource_id";
import { rts2_skill_ids, type rts2_skill_id_type } from "../../01_types/rts2/rts2_skill";
import {
    by_rts2_display_order,
    by_skill_output_sort,
    get_rts2_skill,
    rts2_craft_tier,
    rts2_craft_tiers,
    rts2_item_tree,
    rts2_resource_ids_display_order,
} from "../../07_data/skills/skill_catalog";
import { get_rts2_resource } from "../../07_data/resources/resource_catalog";
import { unit_is_dead } from "../hp/unit_is_dead";
import { has_sight, room_of } from "./rts2_sight";
import { held_resource_amount } from "./rts2_desire";
import { desire_knob_hunger, unit_knobs_for_identity } from "./rts2_desire_knobs";
import { unit_identity } from "./rts2_duty";
import { crafter_skill_ids, unit_needs_plan } from "./rts2_crafter";
import { craft_success_chance, mastery_points, skill_mastery } from "./rts2_mastery";
import { unit_needs_input } from "./rts2_unit_needs";
import { needs_plan } from "./rts2_needs_plan";
import { trade_counts_by_resource, type trade_counts_type } from "./rts2_trade_ledger";

// The world board: how much of each good exists, who holds it and what it is worth to each worker,
// and for each recipe, who knows it and what her plan decides about it right now.

// ---------- who is who ----------

// A living worker: she has a duty and a bag.
function world_workers(manager: entity_manager_definition): entity_type[] {
    return manager.query(["rts2_duty", "mana"]).filter((unit) => !unit_is_dead(unit));
}

// The rooms some living worker knows. Null when no living worker has sight: then the whole map counts as known.
export function world_known_room_ids(manager: entity_manager_definition): Set<string> | null {
    const sighted = world_workers(manager).filter(has_sight);
    if (sighted.length === 0) return null;
    const known = new Set<string>();
    for (const worker of sighted) {
        for (const room_id of Object.keys(worker.components.rts2_sight!.known_rooms)) known.add(room_id);
    }
    return known;
}

// How many living workers know each room, and how many living workers have sight at all.
export function world_room_knowers(manager: entity_manager_definition): { knowers: Record<string, number>; sighted: number } {
    const knowers: Record<string, number> = {};
    const sighted = world_workers(manager).filter(has_sight);
    for (const worker of sighted) {
        for (const room_id of Object.keys(worker.components.rts2_sight!.known_rooms)) knowers[room_id] = (knowers[room_id] ?? 0) + 1;
    }
    return { knowers, sighted: sighted.length };
}

// True when some living worker knows the room (or nobody has sight at all).
export function world_knows_room(known: Set<string> | null, room_id: string): boolean {
    return known === null || known.has(room_id);
}

function is_worker(entity: entity_type): boolean {
    return entity.components.rts2_duty !== undefined;
}

function is_base(entity: entity_type): boolean {
    return entity.components.controllable !== undefined;
}

function bag_amount(entity: entity_type, resource_id: string): number {
    const amount = (entity.components.mana as Record<string, unknown> | undefined)?.[resource_id];
    return typeof amount === "number" ? amount : 0;
}

// ---------- goods ----------

// Where every unit of one good sits right now.
// workers and bases: in their bags. stations: in the bags of crafters that are neither (a water heater).
// spawners: stored in spawners of that good, waiting to be picked. brewing: held inside a craft that is still running.
export type world_resource_row_type = {
    resource_id: rts2_resource_id_type;
    total: number;
    workers: number;
    bases: number;
    stations: number;
    spawners: number;
    brewing: number;
    // How many spawners of that good stand on the map. Not counted in the total: it is places, not units.
    spawner_count: number;
    // How many of those spawners stand in a room some living worker knows. A spawner only its dead finders knew counts as unknown again.
    spawner_known: number;
    // How many living workers know a recipe that makes it. Not counted in the total: it is people, not units.
    crafters: number;
};

function empty_resource_row(resource_id: rts2_resource_id_type): world_resource_row_type {
    return { resource_id, total: 0, workers: 0, bases: 0, stations: 0, spawners: 0, spawner_count: 0, spawner_known: 0, brewing: 0, crafters: 0 };
}

// One row per good, in the display order (higher tiers first), each with every unit in the world counted once.
export function world_resource_rows(manager: entity_manager_definition): world_resource_row_type[] {
    const rows = new Map<rts2_resource_id_type, world_resource_row_type>();
    for (const resource_id of rts2_resource_ids_display_order) {
        rows.set(resource_id, empty_resource_row(resource_id));
    }
    for (const holder of manager.query(["mana"])) {
        if (is_worker(holder) && unit_is_dead(holder)) continue;
        const has_crafter = holder.components.rts2_crafter !== undefined;
        const is_station = has_crafter && !is_worker(holder) && !is_base(holder);
        if (!is_worker(holder) && !is_base(holder) && !is_station) continue;
        for (const row of rows.values()) {
            const amount = bag_amount(holder, row.resource_id);
            if (amount <= 0) continue;
            if (is_worker(holder)) row.workers += amount;
            else if (is_base(holder)) row.bases += amount;
            else row.stations += amount;
        }
        for (const thread of holder.components.rts2_crafter?.threads ?? []) {
            for (const [id, amount] of Object.entries(thread.bag)) {
                const row = rows.get(id as rts2_resource_id_type);
                if (row !== undefined && typeof amount === "number") row.brewing += amount;
            }
        }
    }
    const known = world_known_room_ids(manager);
    for (const spawner of manager.query(["rts2_mana_generator"])) {
        const generator = spawner.components.rts2_mana_generator!;
        const row = rows.get(generator.resource_id);
        if (row === undefined) continue;
        row.spawners += generator.stored;
        row.spawner_count += 1;
        const room_id = room_of(manager, spawner);
        if (room_id === null || world_knows_room(known, room_id)) row.spawner_known += 1;
    }
    for (const worker of world_workers(manager)) {
        for (const resource_id of craftable_ids(worker)) {
            const row = rows.get(resource_id);
            if (row !== undefined) row.crafters += 1;
        }
    }
    for (const row of rows.values()) {
        row.total = row.workers + row.bases + row.stations + row.spawners + row.brewing;
    }
    return [...rows.values()];
}

// Units of each good every living worker got (in) and gave (out), summed over their ledgers.
// A handover between two living workers counts once in and once out.
export function world_trade_counts(manager: entity_manager_definition): trade_counts_type {
    const counts: trade_counts_type = new Map();
    for (const worker of world_workers(manager)) trade_counts_by_resource(worker, counts);
    return counts;
}

// Every good she knows a recipe for, once each.
function craftable_ids(worker: entity_type): Set<rts2_resource_id_type> {
    const ids = new Set<rts2_resource_id_type>();
    for (const skill_id of crafter_skill_ids(worker)) {
        const output = get_rts2_skill(skill_id)?.recipe.output.resource_id;
        if (output !== undefined) ids.add(output);
    }
    return ids;
}

// ---------- her crafting ability for one good ----------

// basic: no recipe makes it. unknown: recipes make it, but she knows none of them.
// known: her best recipe for it (the highest success chance), with her mastery level and her chance.
export type craft_ability_type =
    | { kind: "basic" }
    | { kind: "unknown" }
    | { kind: "known"; skill_id: rts2_skill_id_type; level: number; chance: number };

export function craft_ability(worker: entity_type, resource_id: string): craft_ability_type {
    const makers = rts2_skill_ids.filter((skill_id) => get_rts2_skill(skill_id)?.recipe.output.resource_id === resource_id);
    if (makers.length === 0) return { kind: "basic" };
    const known = makers.filter((skill_id) => crafter_skill_ids(worker).includes(skill_id));
    if (known.length === 0) return { kind: "unknown" };
    const best = known
        .map((skill_id) => ({ kind: "known" as const, skill_id, level: mastery_points(worker, skill_id), chance: craft_success_chance(worker, skill_id) }))
        .sort((a, b) => b.chance - a.chance)[0]!;
    return best;
}

// One worker's side of one good: how much she holds, her min (too little) and max (enough),
// and what her next unit is worth to her on her want curve. Without a knob for it, all three are 0.
export type world_worker_resource_row_type = {
    unit_id: number;
    held: number;
    too_little: number;
    enough: number;
    next_worth: number;
};

// Every living worker for one good, the one who wants her next unit most first.
export function world_worker_resource_rows(manager: entity_manager_definition, resource_id: string): world_worker_resource_row_type[] {
    const rows: world_worker_resource_row_type[] = [];
    for (const worker of world_workers(manager)) {
        const held = held_resource_amount(worker, resource_id);
        const identity = unit_identity(worker);
        const knob = identity === null ? undefined : unit_knobs_for_identity(worker, identity).find((entry) => entry.resource_id === resource_id);
        rows.push({
            unit_id: worker.id,
            held,
            too_little: knob?.too_little ?? 0,
            enough: knob?.enough ?? 0,
            next_worth: knob === undefined ? 0 : desire_knob_hunger(knob, held),
        });
    }
    return rows.sort((a, b) => b.next_worth - a.next_worth || b.held - a.held || a.unit_id - b.unit_id);
}

// ---------- recipes ----------

// One recipe across the colony: how many workers know it, how many are brewing it now,
// and every attempt and success her mastery has counted.
export type world_skill_row_type = {
    skill_id: rts2_skill_id_type;
    know: number;
    brewing: number;
    attempts: number;
    successes: number;
};

// Every recipe in the display order of what it makes: the crafting tab's list, for drawing and for clicks.
export const world_skill_ids_sorted: readonly rts2_skill_id_type[] = [...rts2_skill_ids].sort(by_skill_output_sort);

export function world_skill_rows(manager: entity_manager_definition): world_skill_row_type[] {
    const workers = world_workers(manager);
    return world_skill_ids_sorted.map((skill_id) => {
        const row: world_skill_row_type = { skill_id, know: 0, brewing: 0, attempts: 0, successes: 0 };
        for (const worker of workers) {
            if (!crafter_skill_ids(worker).includes(skill_id)) continue;
            row.know += 1;
            const threads = worker.components.rts2_crafter?.threads ?? [];
            row.brewing += threads.filter((thread) => thread.skill_id === skill_id).length;
            const mastery = skill_mastery(worker, skill_id);
            row.attempts += mastery?.attempts ?? 0;
            row.successes += mastery?.successes ?? 0;
        }
        return row;
    });
}

// What her plan decides about one recipe right now, checked in this order:
// brewing: a thread is making it. busy: her threads are full with another recipe. no crafter: she knows it but carries no crafter.
// missing: her bag lacks an ingredient. would start: her plan picks it. held back: her plan would pick it if it never failed.
// not wanted: nothing she wants needs it, or something she wants more gets the ingredients first.
export type world_plan_verdict_type = "brewing" | "busy" | "no crafter" | "missing" | "would start" | "held back" | "not wanted";

export type world_worker_skill_row_type = {
    unit_id: number;
    level: number;
    chance: number;
    missing: rts2_resource_id_type[];
    verdict: world_plan_verdict_type;
    // The recipe filling her threads when the verdict is busy.
    busy_with: rts2_skill_id_type | null;
};

function missing_inputs(worker: entity_type, skill_id: rts2_skill_id_type): rts2_resource_id_type[] {
    const skill = get_rts2_skill(skill_id);
    if (skill === undefined) return [];
    const provided = worker.components.rts2_crafter?.provides ?? [];
    const missing: rts2_resource_id_type[] = [];
    for (const [id, amount] of Object.entries(skill.recipe.inputs)) {
        const resource_id = id as rts2_resource_id_type;
        if (amount === undefined || provided.includes(resource_id)) continue;
        if (held_resource_amount(worker, resource_id) < amount) missing.push(resource_id);
    }
    return missing;
}

// Her plan again, as if this recipe could never fail: true when it would then start.
function starts_when_sure(worker: entity_type, skill_id: rts2_skill_id_type): boolean {
    const input = unit_needs_input(worker, crafter_skill_ids(worker));
    if (input === null) return false;
    const sure = needs_plan({ ...input, success: { ...input.success, [skill_id]: 1 } });
    return sure.crafts.some((craft) => craft.skill_id === skill_id);
}

function plan_verdict(worker: entity_type, skill_id: rts2_skill_id_type, missing: readonly rts2_resource_id_type[]): { verdict: world_plan_verdict_type; busy_with: rts2_skill_id_type | null } {
    const crafter = worker.components.rts2_crafter;
    if (crafter === undefined) return { verdict: "no crafter", busy_with: null };
    if (crafter.threads.some((thread) => thread.skill_id === skill_id)) return { verdict: "brewing", busy_with: null };
    const free_thread = crafter.threads.some((thread) => thread.skill_id === null);
    if (!free_thread) {
        const other = crafter.threads.find((thread) => thread.skill_id !== null)?.skill_id ?? null;
        return { verdict: "busy", busy_with: other };
    }
    if (missing.length > 0) return { verdict: "missing", busy_with: null };
    if (unit_needs_plan(worker).crafts.some((craft) => craft.skill_id === skill_id)) return { verdict: "would start", busy_with: null };
    if (starts_when_sure(worker, skill_id)) return { verdict: "held back", busy_with: null };
    return { verdict: "not wanted", busy_with: null };
}

// Every living worker who knows one recipe, the most practiced first.
export function world_worker_skill_rows(manager: entity_manager_definition, skill_id: rts2_skill_id_type): world_worker_skill_row_type[] {
    const rows: world_worker_skill_row_type[] = [];
    for (const worker of world_workers(manager)) {
        if (!crafter_skill_ids(worker).includes(skill_id)) continue;
        const missing = missing_inputs(worker, skill_id);
        rows.push({
            unit_id: worker.id,
            level: mastery_points(worker, skill_id),
            chance: craft_success_chance(worker, skill_id),
            missing,
            ...plan_verdict(worker, skill_id, missing),
        });
    }
    return rows.sort((a, b) => b.level - a.level || a.unit_id - b.unit_id);
}

// ---------- what the board lists ----------

// The picked good when it is listed, otherwise the first listed one, or null when nothing is listed.
export function world_picked_id<T extends string>(listed_ids: readonly T[], picked_id: string | null | undefined): T | null {
    const listed = listed_ids.find((id) => id === picked_id);
    return listed ?? listed_ids[0] ?? null;
}

// The recipes the crafting list shows: those whose output the filter shows, in the display order.
export function world_listed_skill_ids(filter: list_filter_type): rts2_skill_id_type[] {
    return world_skill_ids_sorted.filter((skill_id) => list_filter_allows(filter, get_rts2_skill(skill_id)?.recipe.output.resource_id ?? ""));
}

// The goods the world list shows: every good the filter allows (every good with no filter), even at 0 in the whole world,
// so a good nobody holds yet still shows up as a 0. The list pages when it is long.
export function world_listed_goods(manager: entity_manager_definition, _picked_resource_id: string | null | undefined, filter: list_filter_type): world_resource_row_type[] {
    return world_resource_rows(manager).filter((row) => list_filter_allows(filter, row.resource_id));
}

// What the Global panel lists, in order, for drawing and for clicks.
export function world_listed_ids(
    manager: entity_manager_definition,
    tab: "goods" | "crafting",
    picked_resource_id: string | null | undefined,
    filter: list_filter_type,
): string[] {
    if (tab === "crafting") return world_listed_skill_ids(filter);
    return world_listed_goods(manager, picked_resource_id, filter).map((row) => row.resource_id);
}

// ---------- the list filter ----------
// The resource lists (her wishlist and the Global panel) share one filter, set from the dropdown or by picking an item:
// a tier from the dropdown shows only that tier's goods; an item picked on a list shows it and everything needed to make it.

export type list_filter_type = { tier: number | null; item: string | null };

export const no_list_filter: list_filter_type = { tier: null, item: null };

// The filter the dock holds. Anything that is not a number or a string (an older save's list) counts as no filter.
export function list_filter_of(dock: { tier_filter?: unknown; filter_item_id?: unknown }): list_filter_type {
    const item = typeof dock.filter_item_id === "string" ? dock.filter_item_id : null;
    if (item !== null) return { tier: null, item };
    return { tier: typeof dock.tier_filter === "number" ? dock.tier_filter : null, item: null };
}

export function list_filter_is_on(filter: list_filter_type): boolean {
    return filter.tier !== null || filter.item !== null;
}

// True when the list shows this good.
export function list_filter_allows(filter: list_filter_type, resource_id: string): boolean {
    if (filter.item !== null) return rts2_item_tree(filter.item).has(resource_id);
    if (filter.tier !== null) return rts2_craft_tier(resource_id) === filter.tier;
    return true;
}

// The dropdown's choices, in order: every tier, then each tier from basic up.
export const tier_filter_options: readonly (number | null)[] = [null, ...rts2_craft_tiers];

export function tier_filter_label(tier: number | null): string {
    if (tier === null) return "all tiers";
    return tier === 1 ? "T1 basic" : `T${tier}`;
}

// What the dropdown reads: the picked item and its parts, or the picked tier.
export function list_filter_label(filter: list_filter_type): string {
    if (filter.item !== null) return `${get_rts2_resource(filter.item)?.name ?? filter.item} + parts`;
    return tier_filter_label(filter.tier);
}

// Her wishlist's goods, in the order the list draws them: the ones the filter allows, in the display order.
// Her resource list shows every good she has a need for, plus curiosity (spent to explore), which no need asks for.
export function wishlist_resource_ids(unit: entity_type, filter: list_filter_type): rts2_resource_id_type[] {
    const ids = (unit.components.desire_knobs?.knobs ?? []).map((knob) => knob.resource_id);
    const curiosity = explore_cost_resource_id as rts2_resource_id_type;
    if (unit.components.rts2_sight !== undefined && !ids.includes(curiosity)) ids.push(curiosity);
    return ids.filter((resource_id) => list_filter_allows(filter, resource_id)).sort(by_rts2_display_order);
}

// The partner the trades panel is narrowed to, while it still belongs to the selected worker.
export function trade_partner_of(dock_state: rts2_dock_component_type, worker_id: number): number | null {
    const picked = dock_state.trade_partner;
    if (!picked || picked.worker_id !== worker_id) return null;
    return picked.partner_id;
}

// ---------- the trades panel's scope ----------

export type trades_scope_type = "all" | "item" | "item_parts";
export const trades_scopes: readonly { id: trades_scope_type; label: string }[] = [
    { id: "all", label: "all" },
    { id: "item", label: "item" },
    { id: "item_parts", label: "+parts" },
];

export function trades_scope_of(dock_state: rts2_dock_component_type): trades_scope_type {
    return dock_state.trades_scope ?? "item_parts";
}

// What the trades panel shows under a scope, read against the resource list's filter:
// all: every good. item: only the picked item (with a tier picked instead: that tier). item_parts: what the filter shows.
// With no filter on, every scope shows every good.
export function trades_scope_view(scope: trades_scope_type, filter: list_filter_type): { shows: (resource_id: string) => boolean; on: boolean; label: string } {
    if (scope === "all" || !list_filter_is_on(filter)) return { shows: () => true, on: false, label: "" };
    if (scope === "item" && filter.item !== null) {
        const item = filter.item;
        return { shows: (id) => id === item, on: true, label: get_rts2_resource(item)?.name ?? item };
    }
    return { shows: (id) => list_filter_allows(filter, id), on: true, label: list_filter_label(filter) };
}
