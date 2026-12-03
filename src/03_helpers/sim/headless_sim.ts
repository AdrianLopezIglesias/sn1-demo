import { sim_config } from "../../../sim_config";
import { rts2_resource_ids } from "../../01_types/rts2/rts2_resource_id";
import type { rts2_resource_id_type } from "../../01_types/rts2/rts2_resource_id";
import { entity_manager_definition } from "../../02_engine/entity_manager";
import { rng_definition } from "../../02_engine/rng";
import { tick_engine_definition } from "../../02_engine/tick_engine";
import { install_system_groups } from "../../02_engine/system_registry";
import { is } from "../sn1/is";
import { get_property } from "../sn1/get_property";
import { is_missing, is_number, is_string } from "../sn1/is";
import { not } from "../sn1/not";
import { query_operation_lines } from "../../11_market/ledger";
import { install_headless_environment } from "./headless_environment";

export type headless_sim_options_type = {
    ticks: number;
    seed: number;
    market_system_enabled: boolean;
    room_count: number;
    board_width: number;
    board_height: number;
    area_min_rooms: number;
    area_max_rooms: number;
    units_per_team: number;
};

export type headless_sim_report_type = {
    options: headless_sim_options_type;
    ticks: number;
    elapsed_ms: number;
    market_system_enabled: boolean;
    civilians: number;
    bases: number;
    generators: number;
    transformers: number;
    goals: Record<string, number>;
    worker_bags: Record<string, number>;
    base_bags: Record<string, number>;
    transformer_bags: Record<string, number>;
    generator_sun: number;
    market_ledger_lines: number;
};

export const default_headless_sim_options: headless_sim_options_type = {
    ticks: 250,
    seed: 1,
    market_system_enabled: false,
    room_count: 12,
    board_width: 2400,
    board_height: 2400,
    area_min_rooms: 4,
    area_max_rooms: 6,
    units_per_team: 4,
};

export function live_rts2_headless_options(): headless_sim_options_type {
    return {
        ticks: default_headless_sim_options.ticks,
        seed: sim_config.seed,
        market_system_enabled: sim_config.rts2.market_system_enabled,
        room_count: sim_config.rts2.room_count,
        board_width: sim_config.rts2.board_width,
        board_height: sim_config.rts2.board_height,
        area_min_rooms: sim_config.rts2.area_min_rooms,
        area_max_rooms: sim_config.rts2.area_max_rooms,
        units_per_team: sim_config.rts2.units_per_team,
    };
}

const notable_resource_ids: readonly rts2_resource_id_type[] = ["sun", "water", "hot_water", "coffee", "coffee_beverage", "sassy"];

function apply_headless_scene_config(options: headless_sim_options_type) {
    sim_config.rts2.room_count = options.room_count;
    sim_config.rts2.board_width = options.board_width;
    sim_config.rts2.board_height = options.board_height;
    sim_config.rts2.area_min_rooms = options.area_min_rooms;
    sim_config.rts2.area_max_rooms = options.area_max_rooms;
    sim_config.rts2.units_per_team = options.units_per_team;
    sim_config.rts2.market_system_enabled = options.market_system_enabled;
    sim_config.seed = options.seed;
}

function empty_resource_totals(): Record<string, number> {
    const totals: Record<string, number> = {};
    for (const resource_id of rts2_resource_ids) {
        totals[resource_id] = 0;
    }
    return totals;
}

function bag_totals(manager: entity_manager_definition, query: string[]): Record<string, number> {
    const totals = empty_resource_totals();
    for (const entity of manager.query(query)) {
        const bag = entity.components.mana;
        if (is_missing(bag)) {
            continue;
        }
        for (const resource_id of rts2_resource_ids) {
            const held = get_property(bag, resource_id, 0);
            if (not(is_number(held))) {
                continue;
            }
            totals[resource_id] = totals[resource_id] + Number(held);
        }
    }
    return totals;
}

function transformer_bag_totals(manager: entity_manager_definition): Record<string, number> {
    const totals = empty_resource_totals();
    for (const entity of manager.query(["rts2_crafter", "mana"])) {
        const has_controllable = not(is_missing(entity, "components.controllable"));
        if (has_controllable) {
            continue;
        }
        const bag = entity.components.mana;
        if (is_missing(bag)) {
            continue;
        }
        for (const resource_id of rts2_resource_ids) {
            const held = get_property(bag, resource_id, 0);
            if (not(is_number(held))) {
                continue;
            }
            totals[resource_id] = totals[resource_id] + Number(held);
        }
    }
    return totals;
}

function count_goals(manager: entity_manager_definition): Record<string, number> {
    const goals: Record<string, number> = {};
    for (const entity of manager.query(["rts2_duty", "mana"])) {
        const identity = get_property(entity, "components.rts2_duty.identity");
        const is_civilian = is(identity, "equal_to", "civilian");
        if (not(is_civilian)) {
            continue;
        }
        const goal_type = get_property(entity, "components.goal.type");
        let name = "none";
        if (is_string(goal_type)) {
            name = goal_type;
        }
        const current = goals[name];
        if (is_number(current)) {
            goals[name] = current + 1;
            continue;
        }
        goals[name] = 1;
    }
    return goals;
}

function generator_sun_stored(manager: entity_manager_definition): number {
    let stored_total = 0;
    for (const entity of manager.query(["rts2_mana_generator"])) {
        const resource_id = get_property(entity, "components.rts2_mana_generator.resource_id");
        const is_sun = is(resource_id, "equal_to", "sun");
        if (not(is_sun)) {
            continue;
        }
        const stored = get_property(entity, "components.rts2_mana_generator.stored", 0);
        if (not(is_number(stored))) {
            continue;
        }
        stored_total = stored_total + Number(stored);
    }
    return stored_total;
}

function market_ledger_line_count(manager: entity_manager_definition): number {
    const holder = manager.query(["market_ledger"])[0];
    if (is_missing(holder)) {
        return 0;
    }
    const ledger = holder.components.market_ledger;
    if (is_missing(ledger)) {
        return 0;
    }
    const lines = query_operation_lines(ledger.operations_ledger, {
        operator_id: "any",
        station_id: "any",
        side: "any",
        resource_id: "any",
    });
    return lines.length;
}

function count_civilians(manager: entity_manager_definition): number {
    let civilian_count = 0;
    for (const entity of manager.query(["rts2_duty", "mana"])) {
        const identity = get_property(entity, "components.rts2_duty.identity");
        const is_civilian = is(identity, "equal_to", "civilian");
        if (is_civilian) {
            civilian_count = civilian_count + 1;
        }
    }
    return civilian_count;
}

function count_transformers(manager: entity_manager_definition): number {
    let transformer_count = 0;
    for (const entity of manager.query(["rts2_crafter", "mana"])) {
        const has_controllable = not(is_missing(entity, "components.controllable"));
        if (has_controllable) {
            continue;
        }
        transformer_count = transformer_count + 1;
    }
    return transformer_count;
}

export function capture_headless_report(
    manager: entity_manager_definition,
    engine: tick_engine_definition,
    elapsed_ms: number,
    options: headless_sim_options_type,
): headless_sim_report_type {
    return {
        options,
        ticks: engine.get_tick(),
        elapsed_ms,
        market_system_enabled: sim_config.rts2.market_system_enabled,
        civilians: count_civilians(manager),
        bases: manager.query(["controllable", "mana"]).length,
        generators: manager.query(["rts2_mana_generator"]).length,
        transformers: count_transformers(manager),
        goals: count_goals(manager),
        worker_bags: bag_totals(manager, ["rts2_duty", "mana"]),
        base_bags: bag_totals(manager, ["controllable", "mana"]),
        transformer_bags: transformer_bag_totals(manager),
        generator_sun: generator_sun_stored(manager),
        market_ledger_lines: market_ledger_line_count(manager),
    };
}

export function run_headless_rts2(options: headless_sim_options_type): headless_sim_report_type {
    apply_headless_scene_config(options);
    const canvas = install_headless_environment();
    const manager = new entity_manager_definition();
    const rng = new rng_definition(options.seed);
    manager.rng = rng;
    const engine = new tick_engine_definition(manager, rng);
    install_system_groups(
        engine,
        {
            canvas,
            ctx: null,
            game_mode: "rts2",
        },
        ["bootstrap", "core", "sense", "ai", "combat", "movement", "rts", "rts2"],
    );
    const started_at = Date.now();
    engine.advance(options.ticks);
    const elapsed_ms = Date.now() - started_at;
    return capture_headless_report(manager, engine, elapsed_ms, options);
}

export function notable_bag_line(totals: Record<string, number>): string {
    const parts: string[] = [];
    for (const resource_id of notable_resource_ids) {
        const held = totals[resource_id];
        let quantity = 0;
        if (is_number(held)) {
            quantity = held;
        }
        parts.push(`${resource_id}=${quantity}`);
    }
    return parts.join(" ");
}

export function print_headless_report(report: headless_sim_report_type) {
    const goal_parts: string[] = [];
    for (const goal_type in report.goals) {
        goal_parts.push(`${goal_type}=${report.goals[goal_type]}`);
    }
    let goal_line = "none";
    const has_goals = is(goal_parts.length, "larger_than", 0);
    if (has_goals) {
        goal_line = goal_parts.join(" ");
    }
    console.log(`ticks=${report.ticks} elapsed_ms=${report.elapsed_ms} market=${report.market_system_enabled}`);
    console.log(`civilians=${report.civilians} bases=${report.bases} generators=${report.generators} transformers=${report.transformers}`);
    console.log(`goals ${goal_line}`);
    console.log(`worker bags ${notable_bag_line(report.worker_bags)}`);
    console.log(`base bags ${notable_bag_line(report.base_bags)}`);
    console.log(`transformer bags ${notable_bag_line(report.transformer_bags)}`);
    console.log(`generator sun stored=${report.generator_sun}`);
    console.log(`market ledger lines=${report.market_ledger_lines}`);
}
