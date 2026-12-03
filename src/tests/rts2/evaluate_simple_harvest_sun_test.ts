import { afterEach, beforeEach, test } from "node:test";
import { equal } from "node:assert/strict";
import { sim_config } from "../../../sim_config";
import { pipe } from "remeda";
import { is } from "../../03_helpers/sn1/is";
import { get_property } from "../../03_helpers/sn1/get_property";
import { with_location } from "../../04_builders/with_location";
import { with_mana } from "../../04_builders/with_mana";
import { with_rts2_mana_generator } from "../../04_builders/with_rts2_mana_generator";
import { stamp_self_desire_rows } from "../../03_helpers/rts2/rts2_desire";
import { with_controllable } from "../../04_builders/with_controllable";
import { with_goal } from "../../04_builders/with_goal";
import { with_rts2_duty } from "../../04_builders/with_rts2_duty";
import { with_rts2_socket } from "../../04_builders/with_rts2_socket";
import { with_team } from "../../04_builders/with_team";
import { desire_basic_score, product_goal_score } from "../../03_helpers/ai/product_goal_score";
import { evaluate_simple_harvest_sun } from "../../07_data/resolvers/jobs/evaluate_simple_harvest_sun";
import { spawn_transformer } from "../../08_spwaners/spawn_rts2_crafter";
import { goal_score } from "../../01_types/goal_score";
import { run_harvest_calls } from "../../03_helpers/rts2/rts2_harvest_call";
import { harvest_call_range } from "../../07_data/identities/harvest_call";
import { empty_manager, set_held_sun, spawn_sun_source, test_rng } from "./support/rts2_test_world";

beforeEach(() => {
    sim_config.rts2.market_system_enabled = false;
});

afterEach(() => {
    sim_config.rts2.market_system_enabled = false;
});

function spawn_inventory_worker(manager: ReturnType<typeof empty_manager>, base_id: number) {
    return pipe(
        manager.spawn(),
        with_team("P1"),
        with_location(0, 0, 0),
        with_mana(40),
        with_rts2_duty("civilian", ["harvester"], {
            kind: "basic_inventory_management",
            base_id,
            desires: [
                {
                    beneficiary_id: base_id,
                    resource_ids: ["sun"],
                    quantity: 10,
                    priority: 4,
                },
                {
                    beneficiary_id: base_id,
                    resource_ids: ["coffee"],
                    quantity: 4,
                    priority: 8,
                },
            ],
        }),
    );
}

test("simple_harvest_sun_idles_when_job_is_not_basic_inventory", () => {
    const manager = empty_manager();
    const unit = pipe(
        manager.spawn(),
        with_location(0, 0, 0),
        with_mana(40),
        with_rts2_duty("civilian", ["harvester"], {
            kind: "idle",
            base_id: 11,
        }),
    );
    spawn_sun_source(manager, 10, 0, 8);
    const proposal = evaluate_simple_harvest_sun(manager, unit, test_rng(), 0);
    const goal_is_idle = is(proposal.goal.type, "equal_to", "idle");
    equal(goal_is_idle, true);
});

test("simple_harvest_sun_idles_when_no_sun_source", () => {
    const manager = empty_manager();
    const unit = spawn_inventory_worker(manager, 11);
    const proposal = evaluate_simple_harvest_sun(manager, unit, test_rng(), 0);
    const goal_is_idle = is(proposal.goal.type, "equal_to", "idle");
    equal(goal_is_idle, true);
});

test("simple_harvest_sun_picks_sun_from_the_job_desire", () => {
    const manager = empty_manager();
    const unit = spawn_inventory_worker(manager, 11);
    const source = spawn_sun_source(manager, 10, 0, 8);
    const proposal = evaluate_simple_harvest_sun(manager, unit, test_rng(), 0);
    const goal_type = get_property(proposal.goal, "type");
    const resource_id = get_property(proposal.goal, "resource_id");
    const target_id = get_property(proposal.goal, "target_id");
    const pick_amount = get_property(proposal.goal, "cargo.0.amount");
    const goal_is_pick = is(goal_type, "equal_to", "pickMana");
    const picks_sun = is(resource_id, "equal_to", "sun");
    const picks_the_source = is(target_id, "equal_to", source.id);
    const amount_is_ten = is(pick_amount, "equal_to", 10);
    const expected_score = product_goal_score(desire_basic_score, 10, 4, 10, 0);
    const score_is_product = is(proposal.score, "equal_to", goal_score(expected_score));
    equal(goal_is_pick, true);
    equal(picks_sun, true);
    equal(picks_the_source, true);
    equal(amount_is_ten, true);
    equal(score_is_product, true);
});

test("simple_harvest_sun_picks_the_spawner_not_the_base", () => {
    const manager = empty_manager();
    const base = pipe(manager.spawn(), with_location(0, 0, 0), with_controllable("P1", 1), with_mana(100));
    const unit = spawn_inventory_worker(manager, base.id);
    stamp_self_desire_rows(unit, "civilian");
    // Low on sun, so she wants more: at a slower need pace 8 sun can already be enough.
    set_held_sun(unit, 1);
    const spawner = spawn_sun_source(manager, 80, 0, 8);
    const proposal = evaluate_simple_harvest_sun(manager, unit, test_rng(), 0);
    const goal_type = get_property(proposal.goal, "type");
    const target_id = get_property(proposal.goal, "target_id");
    const goal_is_pick = is(goal_type, "equal_to", "pickMana");
    const picks_the_spawner = is(target_id, "equal_to", spawner.id);
    const picks_the_base = is(target_id, "equal_to", base.id);
    equal(goal_is_pick, true);
    equal(picks_the_spawner, true);
    equal(picks_the_base, false);
});

test("simple_harvest_picks_coffee_over_sun_when_coffee_priority_is_higher", () => {
    const manager = empty_manager();
    const unit = spawn_inventory_worker(manager, 11);
    spawn_sun_source(manager, 10, 0, 8);
    const coffee_spawner = pipe(
        manager.spawn(),
        with_location(20, 0, 0),
        with_rts2_mana_generator({
            resource_id: "coffee",
            kind: "slow",
            spawn_rate_hours: 1,
            max_storage: 10,
            spawn_quantity: 1,
            spawn_progress: 0,
            stored: 8,
        }),
    );
    const proposal = evaluate_simple_harvest_sun(manager, unit, test_rng(), 0);
    const goal_type = get_property(proposal.goal, "type");
    const resource_id = get_property(proposal.goal, "resource_id");
    const target_id = get_property(proposal.goal, "target_id");
    const goal_is_pick = is(goal_type, "equal_to", "pickMana");
    const picks_coffee = is(resource_id, "equal_to", "coffee");
    const picks_the_coffee_spawner = is(target_id, "equal_to", coffee_spawner.id);
    const expected_score = product_goal_score(desire_basic_score, 20, 8, 4, 0);
    const score_is_product = is(proposal.score, "equal_to", goal_score(expected_score));
    equal(goal_is_pick, true);
    equal(picks_coffee, true);
    equal(picks_the_coffee_spawner, true);
    equal(score_is_product, true);
});

test("simple_harvest_drops_water_at_the_transformer", () => {
    const manager = empty_manager();
    const base = pipe(manager.spawn(), with_location(400, 0, 0), with_controllable("P1", 1), with_mana(100));
    const transformer = spawn_transformer(manager, 200, 0);
    const unit = pipe(
        manager.spawn(),
        with_location(0, 0, 0),
        with_mana(40),
        with_rts2_duty("civilian", ["harvester"], {
            kind: "basic_inventory_management",
            base_id: base.id,
            desires: [
                {
                    beneficiary_id: "best_transformer",
                    resource_ids: ["water", "hot_water"],
                    quantity: 4,
                    priority: 7,
                },
            ],
        }),
    );
    const bag = unit.components.mana;
    if (bag) {
        bag.water = 4;
    }
    const proposal = evaluate_simple_harvest_sun(manager, unit, test_rng(), 0);
    const goal_type = get_property(proposal.goal, "type");
    const drop_id = get_property(proposal.goal, "cargo.0.resource_id");
    const target_id = get_property(proposal.goal, "target_id");
    const goal_is_drop = is(goal_type, "equal_to", "dropMana");
    const drops_water = is(drop_id, "equal_to", "water");
    const drops_at_transformer = is(target_id, "equal_to", transformer.id);
    equal(goal_is_drop, true);
    equal(drops_water, true);
    equal(drops_at_transformer, true);
});

test("simple_harvest_picks_hot_water_from_the_transformer", () => {
    const manager = empty_manager();
    const base = pipe(manager.spawn(), with_location(400, 0, 0), with_controllable("P1", 1), with_mana(100));
    const transformer = spawn_transformer(manager, 200, 0);
    const transformer_bag = transformer.components.mana;
    if (transformer_bag) {
        transformer_bag.hot_water = 2;
    }
    const unit = pipe(
        manager.spawn(),
        with_location(0, 0, 0),
        with_mana(40),
        with_rts2_duty("civilian", ["harvester"], {
            kind: "basic_inventory_management",
            base_id: base.id,
            desires: [
                {
                    beneficiary_id: base.id,
                    resource_ids: ["hot_water"],
                    quantity: 4,
                    priority: 9,
                },
            ],
        }),
    );
    const proposal = evaluate_simple_harvest_sun(manager, unit, test_rng(), 0);
    const goal_type = get_property(proposal.goal, "type");
    const resource_id = get_property(proposal.goal, "resource_id");
    const target_id = get_property(proposal.goal, "target_id");
    const goal_is_pick = is(goal_type, "equal_to", "pickMana");
    const picks_hot_water = is(resource_id, "equal_to", "hot_water");
    const picks_the_transformer = is(target_id, "equal_to", transformer.id);
    equal(goal_is_pick, true);
    equal(picks_hot_water, true);
    equal(picks_the_transformer, true);
});

test("simple_harvest_idles_water_when_transformer_already_has_hot_water", () => {
    const manager = empty_manager();
    const base = pipe(manager.spawn(), with_location(400, 0, 0), with_controllable("P1", 1), with_mana(100));
    const transformer = spawn_transformer(manager, 200, 0);
    const transformer_bag = transformer.components.mana;
    if (transformer_bag) {
        transformer_bag.hot_water = 2;
    }
    const unit = pipe(
        manager.spawn(),
        with_location(0, 0, 0),
        with_mana(40),
        with_rts2_duty("civilian", ["harvester"], {
            kind: "basic_inventory_management",
            base_id: base.id,
            desires: [
                {
                    beneficiary_id: "best_transformer",
                    resource_ids: ["water", "hot_water"],
                    quantity: 2,
                    priority: 9,
                },
            ],
        }),
    );
    pipe(
        manager.spawn(),
        with_location(20, 0, 0),
        with_rts2_mana_generator({
            resource_id: "water",
            kind: "slow",
            spawn_rate_hours: 1,
            max_storage: 10,
            spawn_quantity: 1,
            spawn_progress: 0,
            stored: 8,
        }),
    );
    const proposal = evaluate_simple_harvest_sun(manager, unit, test_rng(), 0);
    const goal_is_idle = is(proposal.goal.type, "equal_to", "idle");
    equal(goal_is_idle, true);
});

test("simple_harvest_does_not_dump_water_when_transformer_has_hot_water", () => {
    const manager = empty_manager();
    const base = pipe(manager.spawn(), with_location(400, 0, 0), with_controllable("P1", 1), with_mana(100));
    const transformer = spawn_transformer(manager, 200, 0);
    const transformer_bag = transformer.components.mana;
    if (transformer_bag) {
        transformer_bag.hot_water = 2;
    }
    const unit = pipe(
        manager.spawn(),
        with_location(0, 0, 0),
        with_mana(40),
        with_rts2_duty("civilian", ["harvester"], {
            kind: "basic_inventory_management",
            base_id: base.id,
            desires: [
                {
                    beneficiary_id: "best_transformer",
                    resource_ids: ["water", "hot_water"],
                    quantity: 2,
                    priority: 9,
                },
            ],
        }),
    );
    const bag = unit.components.mana;
    if (bag) {
        bag.water = 4;
    }
    const proposal = evaluate_simple_harvest_sun(manager, unit, test_rng(), 0);
    const goal_is_idle = is(proposal.goal.type, "equal_to", "idle");
    equal(goal_is_idle, true);
});

test("simple_harvest_picks_a_free_spawner_when_an_ally_is_on_the_close_one", () => {
    const manager = empty_manager();
    const unit = spawn_inventory_worker(manager, 11);
    const close_spawner = spawn_sun_source(manager, 10, 0, 8);
    const far_spawner = spawn_sun_source(manager, 80, 0, 8);
    pipe(
        manager.spawn(),
        with_team("P1"),
        with_location(10, 0, 0),
        with_goal({
            type: "pickMana",
            assigner: "ai",
            status: "progress",
            score: goal_score(40),
            target_id: close_spawner.id,
            cargo: [{ resource_id: "sun", amount: 10 }],
        }),
    );
    run_harvest_calls(manager, 0);
    const proposal = evaluate_simple_harvest_sun(manager, unit, test_rng(), 0);
    const goal_type = get_property(proposal.goal, "type");
    const target_id = get_property(proposal.goal, "target_id");
    const goal_is_pick = is(goal_type, "equal_to", "pickMana");
    const picks_the_free_spawner = is(target_id, "equal_to", far_spawner.id);
    const picks_the_claimed_spawner = is(target_id, "equal_to", close_spawner.id);
    equal(goal_is_pick, true);
    equal(picks_the_free_spawner, true);
    equal(picks_the_claimed_spawner, false);
});

// The ally stands beyond the call range: she never hears the call, so the close spawner looks free to her.
test("simple_harvest_ignores_an_ally_call_from_beyond_the_call_range", () => {
    const manager = empty_manager();
    const unit = spawn_inventory_worker(manager, 11);
    const close_spawner = spawn_sun_source(manager, 10, 0, 8);
    spawn_sun_source(manager, 80, 0, 8);
    pipe(
        manager.spawn(),
        with_team("P1"),
        with_location(harvest_call_range + 500, 0, 0),
        with_goal({
            type: "pickMana",
            assigner: "ai",
            status: "progress",
            score: goal_score(40),
            target_id: close_spawner.id,
            cargo: [{ resource_id: "sun", amount: 10 }],
        }),
    );
    run_harvest_calls(manager, 0);
    const proposal = evaluate_simple_harvest_sun(manager, unit, test_rng(), 0);
    equal(get_property(proposal.goal, "target_id"), close_spawner.id);
});

// She heard the call, but long ago: once the call is forgotten, the close spawner looks free again.
test("simple_harvest_forgets_an_old_ally_call", () => {
    const manager = empty_manager();
    const unit = spawn_inventory_worker(manager, 11);
    const close_spawner = spawn_sun_source(manager, 10, 0, 8);
    spawn_sun_source(manager, 80, 0, 8);
    pipe(
        manager.spawn(),
        with_team("P1"),
        with_location(10, 0, 0),
        with_goal({
            type: "pickMana",
            assigner: "ai",
            status: "progress",
            score: goal_score(40),
            target_id: close_spawner.id,
            cargo: [{ resource_id: "sun", amount: 10 }],
        }),
    );
    run_harvest_calls(manager, 0);
    const proposal = evaluate_simple_harvest_sun(manager, unit, test_rng(), 10000);
    equal(get_property(proposal.goal, "target_id"), close_spawner.id);
});

function spawn_best_transformer_water_worker(manager: ReturnType<typeof empty_manager>, base_id: number) {
    return pipe(
        manager.spawn(),
        with_location(0, 0, 0),
        with_mana(40),
        with_rts2_duty("civilian", ["harvester"], {
            kind: "basic_inventory_management",
            base_id,
            desires: [
                {
                    beneficiary_id: "best_transformer",
                    resource_ids: ["water", "hot_water"],
                    quantity: 2,
                    priority: 9,
                },
            ],
        }),
    );
}

test("simple_harvest_drops_water_at_the_closer_open_transformer", () => {
    const manager = empty_manager();
    const base = pipe(manager.spawn(), with_location(800, 0, 0), with_controllable("P1", 1), with_mana(100));
    const close_transformer = spawn_transformer(manager, 80, 0);
    spawn_transformer(manager, 400, 0);
    const unit = spawn_best_transformer_water_worker(manager, base.id);
    const bag = unit.components.mana;
    if (bag) {
        bag.water = 4;
    }
    const proposal = evaluate_simple_harvest_sun(manager, unit, test_rng(), 0);
    const goal_type = get_property(proposal.goal, "type");
    const drop_id = get_property(proposal.goal, "cargo.0.resource_id");
    const target_id = get_property(proposal.goal, "target_id");
    const goal_is_drop = is(goal_type, "equal_to", "dropMana");
    const drops_water = is(drop_id, "equal_to", "water");
    const drops_at_close_transformer = is(target_id, "equal_to", close_transformer.id);
    equal(goal_is_drop, true);
    equal(drops_water, true);
    equal(drops_at_close_transformer, true);
});

test("simple_harvest_drops_water_at_the_open_transformer_when_the_close_one_is_full", () => {
    const manager = empty_manager();
    const base = pipe(manager.spawn(), with_location(800, 0, 0), with_controllable("P1", 1), with_mana(100));
    const close_transformer = spawn_transformer(manager, 80, 0);
    const far_transformer = spawn_transformer(manager, 400, 0);
    const close_transformer_bag = close_transformer.components.mana;
    if (close_transformer_bag) {
        close_transformer_bag.hot_water = 2;
    }
    const unit = spawn_best_transformer_water_worker(manager, base.id);
    const bag = unit.components.mana;
    if (bag) {
        bag.water = 4;
    }
    const proposal = evaluate_simple_harvest_sun(manager, unit, test_rng(), 0);
    const goal_type = get_property(proposal.goal, "type");
    const drop_id = get_property(proposal.goal, "cargo.0.resource_id");
    const target_id = get_property(proposal.goal, "target_id");
    const goal_is_drop = is(goal_type, "equal_to", "dropMana");
    const drops_water = is(drop_id, "equal_to", "water");
    const drops_at_far_transformer = is(target_id, "equal_to", far_transformer.id);
    const drops_at_close_transformer = is(target_id, "equal_to", close_transformer.id);
    equal(goal_is_drop, true);
    equal(drops_water, true);
    equal(drops_at_far_transformer, true);
    equal(drops_at_close_transformer, false);
});

function spawn_shop_base(manager: ReturnType<typeof empty_manager>, x: number, y: number) {
    return pipe(manager.spawn(), with_location(x, y, 0), with_controllable("P1", 1), with_mana(100), with_rts2_socket("base"));
}

function spawn_best_base_sun_worker(manager: ReturnType<typeof empty_manager>, base_id: number) {
    return pipe(
        manager.spawn(),
        with_team("P1"),
        with_location(0, 0, 0),
        with_mana(40),
        with_rts2_duty("civilian", ["harvester"], {
            kind: "basic_inventory_management",
            base_id,
            desires: [
                {
                    beneficiary_id: "best_base",
                    resource_ids: ["sun"],
                    quantity: 10,
                    priority: 4,
                },
            ],
        }),
    );
}

test("simple_harvest_drops_sun_at_the_closer_open_base", () => {
    const manager = empty_manager();
    const close_base = spawn_shop_base(manager, 80, 0);
    spawn_shop_base(manager, 400, 0);
    const unit = spawn_best_base_sun_worker(manager, close_base.id);
    set_held_sun(unit, 10);
    const proposal = evaluate_simple_harvest_sun(manager, unit, test_rng(), 0);
    const goal_type = get_property(proposal.goal, "type");
    const drop_id = get_property(proposal.goal, "cargo.0.resource_id");
    const target_id = get_property(proposal.goal, "target_id");
    const goal_is_drop = is(goal_type, "equal_to", "dropMana");
    const drops_sun = is(drop_id, "equal_to", "sun");
    const drops_at_close_base = is(target_id, "equal_to", close_base.id);
    equal(goal_is_drop, true);
    equal(drops_sun, true);
    equal(drops_at_close_base, true);
});

test("simple_harvest_drops_sun_at_the_hungry_base_when_the_close_one_is_full", () => {
    const manager = empty_manager();
    const close_base = spawn_shop_base(manager, 80, 0);
    const far_base = spawn_shop_base(manager, 400, 0);
    const close_bag = close_base.components.mana;
    if (close_bag) {
        close_bag.sun = 10;
    }
    const unit = spawn_best_base_sun_worker(manager, close_base.id);
    set_held_sun(unit, 10);
    const proposal = evaluate_simple_harvest_sun(manager, unit, test_rng(), 0);
    const goal_type = get_property(proposal.goal, "type");
    const drop_id = get_property(proposal.goal, "cargo.0.resource_id");
    const target_id = get_property(proposal.goal, "target_id");
    const goal_is_drop = is(goal_type, "equal_to", "dropMana");
    const drops_sun = is(drop_id, "equal_to", "sun");
    const drops_at_far_base = is(target_id, "equal_to", far_base.id);
    const drops_at_close_base = is(target_id, "equal_to", close_base.id);
    equal(goal_is_drop, true);
    equal(drops_sun, true);
    equal(drops_at_far_base, true);
    equal(drops_at_close_base, false);
});

test("simple_harvest_picks_sun_when_only_the_far_base_still_needs_it", () => {
    const manager = empty_manager();
    const close_base = spawn_shop_base(manager, 80, 0);
    spawn_shop_base(manager, 400, 0);
    const close_bag = close_base.components.mana;
    if (close_bag) {
        close_bag.sun = 10;
    }
    const unit = spawn_best_base_sun_worker(manager, close_base.id);
    const source = spawn_sun_source(manager, 10, 0, 8);
    const proposal = evaluate_simple_harvest_sun(manager, unit, test_rng(), 0);
    const goal_type = get_property(proposal.goal, "type");
    const resource_id = get_property(proposal.goal, "resource_id");
    const target_id = get_property(proposal.goal, "target_id");
    const goal_is_pick = is(goal_type, "equal_to", "pickMana");
    const picks_sun = is(resource_id, "equal_to", "sun");
    const picks_the_source = is(target_id, "equal_to", source.id);
    equal(goal_is_pick, true);
    equal(picks_sun, true);
    equal(picks_the_source, true);
});
