import type { command_handler_type } from "./command_handler";
import type { rts2_resource_id_type } from "../01_types/rts2/rts2_resource_id";
import { sim_config } from "../../sim_config";
import { get_entity_center } from "../03_helpers/math/geometry";
import { board_game_mana_held } from "../03_helpers/boardgame/mana_cost";
import { rts2_bag_held } from "../03_helpers/rts2/rts2_policy";
import { pick_cargo_amount, pick_cargo_includes } from "../03_helpers/rts2/rts2_resource_harvest";
import { chip_is_preferred } from "../03_helpers/rts2/rts2_region_lookup";
import { unit_identity } from "../03_helpers/rts2/rts2_duty";
import { all_of } from "../03_helpers/sn1/any_of";
import { is } from "../03_helpers/sn1/is";
import { get_property } from "../03_helpers/sn1/get_property";
import { is_array, is_missing, is_number, is_string } from "../03_helpers/sn1/is";
import { not } from "../03_helpers/sn1/not";
import { idle_proposal } from "../01_types/rts2/rts2_resolver";
import { live_market_is_enabled, live_market_run, run_live_market_pick } from "../11_market/live_bridge";
import { firm_market_is_running, transformer_uses_basic_market } from "../03_helpers/rts2/rts2_economy";
import { run_live_firm_pick } from "../11_market/live_firm_bridge";

export type pick_rts_mana_command_type = command_handler_type;

export const pick_rts_mana_command: pick_rts_mana_command_type = {
    execute(manager, _rng, _tick, payload) {
        if (is_missing(payload)) {
            return;
        }
        const unit_id = get_property(payload, "unit_id");
        const mana_id = get_property(payload, "mana_id");
        if (not(is_number(unit_id))) {
            return;
        }
        if (not(is_number(mana_id))) {
            return;
        }
        const unit = manager.get(Number(unit_id));
        const source = manager.get(Number(mana_id));
        if (is_missing(unit)) {
            return;
        }
        if (is_missing(source)) {
            return;
        }
        const bag = unit.components.mana;
        if (is_missing(bag)) {
            return;
        }
        if (is_missing(unit, "components.location")) {
            return;
        }
        if (is_missing(source, "components.location")) {
            return;
        }
        const range = sim_config.rts2.map.mana.pick_range;
        const from = get_entity_center(unit);
        const to = get_entity_center(source);
        const dist = Math.hypot(to.x - from.x, to.y - from.y);
        const unit_is_out_of_pick_range = is(dist, "larger_than", range);
        if (unit_is_out_of_pick_range) {
            return;
        }
        const source_is_transformer = all_of(
            not(is_missing(source, "components.rts2_crafter")),
            is_missing(source, "components.controllable"),
        );
        const source_is_base = not(is_missing(source, "components.controllable"));
        const use_transformer_market = all_of(source_is_transformer, transformer_uses_basic_market());
        if (use_transformer_market) {
            const market_run = run_live_market_pick(manager, unit, source);
            const is_not_a_market = is(market_run, "equal_to", live_market_run.not_a_market);
            if (not(is_not_a_market)) {
                const was_denied = is(market_run, "equal_to", live_market_run.denied);
                if (was_denied) {
                    unit.components.goal = idle_proposal().goal;
                }
                return;
            }
        }
        const use_firm_base = all_of(firm_market_is_running(), source_is_base);
        if (use_firm_base) {
            const firm_run = run_live_firm_pick(manager, unit, source);
            const was_denied = is(firm_run, "equal_to", live_market_run.denied);
            if (was_denied) {
                unit.components.goal = idle_proposal().goal;
            }
            return;
        }
        const use_basic_market = all_of(live_market_is_enabled(), not(firm_market_is_running()));
        if (use_basic_market) {
            const market_run = run_live_market_pick(manager, unit, source);
            const is_not_a_market = is(market_run, "equal_to", live_market_run.not_a_market);
            if (not(is_not_a_market)) {
                const was_denied = is(market_run, "equal_to", live_market_run.denied);
                if (was_denied) {
                    unit.components.goal = idle_proposal().goal;
                }
                return;
            }
        }
        const cargo = get_property(unit, "components.goal.cargo");
        const cargo_is_ready = is_array(cargo);
        const source_bag = source.components.mana;
        const source_is_crafter = all_of(not(is_missing(source, "components.rts2_crafter")), not(is_missing(source_bag)));
        if (source_is_crafter) {
            if (not(cargo_is_ready)) {
                return;
            }
            if (is_missing(source_bag)) {
                return;
            }
            for (const piece of cargo) {
                const resource_id = get_property(piece, "resource_id");
                const requested_amount = get_property(piece, "amount");
                if (not(is_string(resource_id))) {
                    continue;
                }
                if (not(is_number(requested_amount))) {
                    continue;
                }
                const pick_resource_id = resource_id as rts2_resource_id_type;
                const held = get_property(source_bag, pick_resource_id, 0);
                if (is(held, "lower_or_equal_than", 0)) {
                    continue;
                }
                const space = Math.max(0, bag.maximum - rts2_bag_held(bag));
                const take = Math.min(Number(requested_amount), Number(held), space);
                if (is(take, "lower_or_equal_than", 0)) {
                    continue;
                }
                const into_held = get_property(bag, pick_resource_id, 0);
                bag[pick_resource_id] = Number(into_held) + take;
                source_bag[pick_resource_id] = Number(held) - take;
            }
            return;
        }
        const generator = source.components.rts2_mana_generator;
        if (not(is_missing(generator))) {
            if (not(cargo_is_ready)) {
                return;
            }
            const requested_amount = pick_cargo_amount(cargo, generator.resource_id);
            if (is(requested_amount, "lower_or_equal_than", 0)) {
                return;
            }
            if (is(generator.stored, "lower_or_equal_than", 0)) {
                return;
            }
            const space = Math.max(0, bag.maximum - rts2_bag_held(bag));
            const take = Math.min(requested_amount, generator.stored, space);
            if (is(take, "lower_or_equal_than", 0)) {
                return;
            }
            const into_held = get_property(bag, generator.resource_id, 0);
            bag[generator.resource_id] = Number(into_held) + take;
            generator.stored -= take;
            return;
        }
        const source_is_stockpile = all_of(not(is_missing(source, "components.controllable")), not(is_missing(source_bag)));
        if (source_is_stockpile) {
            if (not(cargo_is_ready)) {
                return;
            }
            if (is_missing(source_bag)) {
                return;
            }
            for (const piece of cargo) {
                const resource_id = get_property(piece, "resource_id");
                const requested_amount = get_property(piece, "amount");
                if (not(is_string(resource_id))) {
                    continue;
                }
                if (not(is_number(requested_amount))) {
                    continue;
                }
                const pick_resource_id = resource_id as rts2_resource_id_type;
                const held = get_property(source_bag, pick_resource_id, 0);
                if (is(held, "lower_or_equal_than", 0)) {
                    continue;
                }
                const space = Math.max(0, bag.maximum - rts2_bag_held(bag));
                const take = Math.min(Number(requested_amount), Number(held), space);
                if (is(take, "lower_or_equal_than", 0)) {
                    continue;
                }
                const into_held = get_property(bag, pick_resource_id, 0);
                bag[pick_resource_id] = Number(into_held) + take;
                source_bag[pick_resource_id] = Number(held) - take;
            }
            return;
        }
        const mana_chip = source.components.mana_chip;
        const resource_chip = source.components.rts2_resource_chip;
        if (is_missing(mana_chip) && is_missing(resource_chip)) {
            return;
        }
        const claimed_by = mana_chip?.claimed_by ?? resource_chip?.claimed_by ?? null;
        if (claimed_by != null && claimed_by !== unit_id) {
            return;
        }
        if (not(is_missing(resource_chip))) {
            if (not(cargo_is_ready)) {
                return;
            }
            const chip_is_on_list = pick_cargo_includes(cargo, resource_chip.resource_id);
            if (not(chip_is_on_list)) {
                return;
            }
        }
        const civilian_sun = unit_identity(unit) === "civilian" && resource_chip?.resource_id === "sun";
        if (mana_chip && !chip_is_preferred(unit, source) && !civilian_sun) {
            if (claimed_by === unit_id) mana_chip.claimed_by = null;
            return;
        }
        if (resource_chip && !civilian_sun && !chip_is_preferred(unit, source)) {
            if (claimed_by === unit_id) resource_chip.claimed_by = null;
            return;
        }
        if (board_game_mana_held(bag) >= bag.maximum) {
            if (mana_chip && claimed_by === unit_id) mana_chip.claimed_by = null;
            if (resource_chip && claimed_by === unit_id) resource_chip.claimed_by = null;
            return;
        }
        if (claimed_by !== unit_id) {
            if (mana_chip) mana_chip.claimed_by = unit_id;
            if (resource_chip) resource_chip.claimed_by = unit_id;
        }
        const space = Math.max(0, bag.maximum - board_game_mana_held(bag));
        const pile = mana_chip?.amount ?? resource_chip?.amount ?? 1;
        let take = Math.min(space, pile);
        if (not(is_missing(resource_chip))) {
            const requested_amount = pick_cargo_amount(cargo, resource_chip.resource_id);
            take = Math.min(requested_amount, space, pile);
        }
        if (take <= 0) {
            if (mana_chip && mana_chip.claimed_by === unit_id) mana_chip.claimed_by = null;
            if (resource_chip && resource_chip.claimed_by === unit_id) {
                resource_chip.claimed_by = null;
            }
            return;
        }
        if (mana_chip) {
            bag[mana_chip.color] += take;
            mana_chip.amount = pile - take;
            if (mana_chip.amount <= 0) {
                manager.destroy(Number(mana_id));
            } else {
                const draw = source.components.representation?.drawable;
                if (draw && draw.kind === "boardGameDisc") {
                    draw.label = String(mana_chip.amount);
                }
            }
            return;
        }
        if (resource_chip) {
            bag[resource_chip.resource_id] = (bag[resource_chip.resource_id] ?? 0) + take;
            resource_chip.amount = pile - take;
            if (resource_chip.amount <= 0) {
                manager.destroy(Number(mana_id));
            } else {
                const draw = source.components.representation?.drawable;
                if (draw && draw.kind === "resource_chip") {
                    draw.label = String(resource_chip.amount);
                }
            }
        }
    },
};
