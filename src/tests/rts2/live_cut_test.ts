import { desire_knob_hunger } from "../../03_helpers/rts2/rts2_desire_knobs";
import { test } from "node:test";
import { equal } from "node:assert/strict";
import { pipe } from "remeda";
import { is } from "../../03_helpers/sn1/is";
import { get_property } from "../../03_helpers/sn1/get_property";
import { stamp_self_desire_rows } from "../../03_helpers/rts2/rts2_desire";
import { with_brain } from "../../04_builders/with_brain";
import { with_director_desire_strictness } from "../../04_builders/with_director_desire_strictness";
import { with_goal } from "../../04_builders/with_goal";
import { with_location } from "../../04_builders/with_location";
import { with_mana } from "../../04_builders/with_mana";
import { with_rts2_duty } from "../../04_builders/with_rts2_duty";
import { with_rts2_dock } from "../../04_builders/with_rts2_dock";
import { with_rts2_inner } from "../../04_builders/with_rts2_inner";
import { with_team } from "../../04_builders/with_team";
import { highest_director_desire_strictness, lowest_director_desire_strictness } from "../../01_types/components/director_desire_strictness_component";
import { rts2_inner_resolver_ids } from "../../01_types/rts2/rts2_inner";
import { rts2_job_resolver_ids } from "../../01_types/rts2/rts2_resolver";
import { inner_resolvers_for } from "../../07_data/identities/identity_catalog";
import { rts2_job_resolver_packs } from "../../07_data/resolvers/packs";
import { spawn_unit } from "../../08_spwaners/spawn_unit";
import { goal_system_definition } from "../../09_systems/goal_system";
import { empty_manager, set_held_sun, spawn_sun_source, test_rng } from "./support/rts2_test_world";

test("civilian_inners_are_self_harvest_drop_explore_and_gathering", () => {
    const inners = inner_resolvers_for("civilian");
    const inner_count = inners.length;
    const first_inner = inners[0];
    const second_inner = inners[1];
    const third_inner = inners[2];
    equal(is(inner_count, "equal_to", 4), true);
    equal(is(inners[3], "equal_to", rts2_inner_resolver_ids.gathering_base), true);
    equal(is(first_inner, "equal_to", rts2_inner_resolver_ids.metabolic_self_harvest), true);
    equal(is(second_inner, "equal_to", rts2_inner_resolver_ids.stock_drop_on_base), true);
    equal(is(third_inner, "equal_to", rts2_inner_resolver_ids.explore_rooms), true);
});

test("basic_inventory_job_pack_is_simple_harvest", () => {
    const pack = rts2_job_resolver_packs.basic_inventory_management;
    const pack_count = pack.length;
    const first_resolver = pack[0];
    equal(is(pack_count, "equal_to", 1), true);
    equal(is(first_resolver, "equal_to", rts2_job_resolver_ids.simple_harvest_sun), true);
});

test("spawn_unit_with_dock_uses_the_live_civilian_cut", () => {
    const manager = empty_manager();
    pipe(manager.spawn(), with_rts2_dock());
    spawn_unit(manager, test_rng(), "P1", 0, 0, ["explorer"], "basic", undefined, undefined, "civilian");
    const unit = manager.query(["rts2_duty"])[0];
    const brain_id = get_property(unit, "components.brain.id");
    const job_kind = get_property(unit, "components.rts2_duty.job.kind");
    const self_sun_resource = get_property(unit, "components.desire_table.rows.0.resource_ids.0");
    const self_sun_priority = get_property(unit, "components.desire_table.rows.0.priority");
    const sun_knob = unit!.components.desire_knobs!.knobs.find((knob) => knob.resource_id === "sun")!;
    const how_strict_the_worker_takes_director_desires = get_property(unit, "components.director_desire_strictness.value");
    const is_at_least_lowest = is(how_strict_the_worker_takes_director_desires, "larger_or_equal_than", lowest_director_desire_strictness);
    const is_at_most_highest = is(how_strict_the_worker_takes_director_desires, "lower_or_equal_than", highest_director_desire_strictness);
    equal(is(brain_id, "equal_to", "rts2"), true);
    equal(is(job_kind, "equal_to", "solo"), true);
    equal(is(self_sun_resource, "equal_to", "sun"), true);
    // Her first sun is worth what her knob's curve gives it.
    equal(is(self_sun_priority, "equal_to", Math.round(desire_knob_hunger(sun_knob, 0) * 100) / 100), true);
    equal(is_at_least_lowest, true);
    equal(is_at_most_highest, true);
});

function spawn_thinking_civilian(
    manager: ReturnType<typeof empty_manager>,
    how_strict_the_worker_takes_director_desires: number,
    held_sun: number,
) {
    const unit = pipe(
        manager.spawn(),
        with_team("P1"),
        with_location(0, 0, 0),
        with_mana(40),
        with_goal(),
        with_brain("rts2"),
        with_rts2_inner(inner_resolvers_for("civilian")),
        with_director_desire_strictness(how_strict_the_worker_takes_director_desires),
        with_rts2_duty("civilian", ["harvester"], {
            kind: "basic_inventory_management",
            base_id: 11,
            desires: [
                {
                    beneficiary_id: 11,
                    resource_ids: ["sun"],
                    quantity: 10,
                    priority: 4,
                },
            ],
        }),
    );
    stamp_self_desire_rows(unit, "civilian");
    set_held_sun(unit, held_sun);
    return unit;
}

test("goal_system_picks_sun_for_a_live_civilian", () => {
    const manager = empty_manager();
    const unit = spawn_thinking_civilian(manager, 1, 0);
    spawn_sun_source(manager, 10, 0, 8);
    new goal_system_definition().update(manager, test_rng(), 0);
    const goal_type = get_property(unit, "components.goal.type");
    const resource_id = get_property(unit, "components.goal.resource_id");
    equal(is(goal_type, "equal_to", "pickMana"), true);
    equal(is(resource_id, "equal_to", "sun"), true);
});
