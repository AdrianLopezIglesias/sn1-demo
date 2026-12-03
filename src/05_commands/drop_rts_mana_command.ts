import type { command_handler_type } from "./command_handler";
import type { rts2_resource_id_type } from "../01_types/rts2/rts2_resource_id";
import { unit_assigned_base_id } from "../03_helpers/rts2/rts2_duty";
import { unit_socket_kind } from "../07_data/sockets/socket_catalog";
import { self_want_quantity, unit_desire_rows } from "../03_helpers/rts2/rts2_desire";
import { rts2_bag_held, stock_keep } from "../03_helpers/rts2/rts2_policy";
import { crafter_intake_slots } from "../03_helpers/rts2/rts2_crafter";
import { all_of } from "../03_helpers/sn1/any_of";
import { is } from "../03_helpers/sn1/is";
import { get_property } from "../03_helpers/sn1/get_property";
import { is_array, is_missing, is_number, is_string } from "../03_helpers/sn1/is";
import { not } from "../03_helpers/sn1/not";
import { idle_proposal } from "../01_types/rts2/rts2_resolver";
import { live_market_is_enabled, live_market_run, run_live_market_drop } from "../11_market/live_bridge";
import { firm_market_is_running, transformer_uses_basic_market } from "../03_helpers/rts2/rts2_economy";
import { run_live_firm_drop } from "../11_market/live_firm_bridge";

export type drop_rts_mana_command_type = command_handler_type;

export const drop_rts_mana_command: drop_rts_mana_command_type = {
    execute(manager, _rng, _tick, payload) {
        if (is_missing(payload)) {
            return;
        }
        const unit_id = get_property(payload, "unit_id");
        const base_id = get_property(payload, "base_id");
        const cargo = get_property(payload, "cargo");
        if (not(is_number(unit_id))) {
            return;
        }
        if (not(is_number(base_id))) {
            return;
        }
        if (not(is_array(cargo))) {
            return;
        }
        const cargo_is_empty = is(cargo.length, "equal_to", 0);
        if (cargo_is_empty) {
            return;
        }
        const unit = manager.get(Number(unit_id));
        const base = manager.get(Number(base_id));
        if (is_missing(unit)) {
            return;
        }
        if (is_missing(base)) {
            return;
        }
        const from = unit.components.mana;
        const into = base.components.mana;
        if (is_missing(from)) {
            return;
        }
        if (is_missing(into)) {
            return;
        }
        const target_is_transformer = all_of(
            not(is_missing(base, "components.rts2_crafter")),
            is_missing(base, "components.controllable"),
        );
        const target_is_base_shop = not(is_missing(base, "components.controllable"));
        const use_transformer_market = all_of(target_is_transformer, transformer_uses_basic_market());
        if (use_transformer_market) {
            const market_run = run_live_market_drop(manager, unit, base, cargo);
            const is_not_a_market = is(market_run, "equal_to", live_market_run.not_a_market);
            if (not(is_not_a_market)) {
                const was_denied = is(market_run, "equal_to", live_market_run.denied);
                if (was_denied) {
                    unit.components.goal = idle_proposal().goal;
                }
                return;
            }
        }
        const use_firm_base = all_of(firm_market_is_running(), target_is_base_shop);
        if (use_firm_base) {
            const firm_run = run_live_firm_drop(manager, unit, base, cargo);
            const was_denied = is(firm_run, "equal_to", live_market_run.denied);
            if (was_denied) {
                unit.components.goal = idle_proposal().goal;
            }
            return;
        }
        const use_basic_market = all_of(live_market_is_enabled(), not(firm_market_is_running()));
        if (use_basic_market) {
            const market_run = run_live_market_drop(manager, unit, base, cargo);
            const is_not_a_market = is(market_run, "equal_to", live_market_run.not_a_market);
            if (not(is_not_a_market)) {
                const was_denied = is(market_run, "equal_to", live_market_run.denied);
                if (was_denied) {
                    unit.components.goal = idle_proposal().goal;
                }
                return;
            }
        }
        const target_is_stockpile = not(is_missing(base, "components.controllable"));
        const target_is_transformer_crafter = all_of(not(is_missing(base, "components.rts2_crafter")), not(target_is_stockpile));
        const assigned_id = unit_assigned_base_id(unit);
        const drop_is_assigned = is(assigned_id, "equal_to", base_id);
        const target_is_base = is(unit_socket_kind(base), "equal_to", "base");
        const stockpile_is_forbidden = all_of(not(target_is_transformer_crafter), not(drop_is_assigned), not(target_is_base));
        if (stockpile_is_forbidden) {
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
            if (is(requested_amount, "lower_or_equal_than", 0)) {
                continue;
            }
            const drop_resource_id = resource_id as rts2_resource_id_type;
            const held = get_property(from, drop_resource_id, 0);
            let available = Number(held);
            if (not(is_number(held))) {
                available = 0;
            }
            if (not(target_is_transformer_crafter)) {
                let keep_quantity = self_want_quantity(unit_desire_rows(unit), unit.id, drop_resource_id);
                const keep_is_empty = is(keep_quantity, "lower_or_equal_than", 0);
                if (keep_is_empty) {
                    keep_quantity = stock_keep(unit, drop_resource_id);
                }
                let extra_quantity = available - keep_quantity;
                const extra_is_below_zero = is(extra_quantity, "lower_than", 0);
                if (extra_is_below_zero) {
                    extra_quantity = 0;
                }
                available = extra_quantity;
            }
            let space = Math.max(0, into.maximum - rts2_bag_held(into));
            if (target_is_transformer_crafter) {
                space = crafter_intake_slots(base);
            }
            const give = Math.min(Number(requested_amount), available, space);
            if (is(give, "lower_or_equal_than", 0)) {
                continue;
            }
            const into_held = get_property(into, drop_resource_id, 0);
            into[drop_resource_id] = Number(into_held) + give;
            from[drop_resource_id] = Number(held) - give;
        }
    },
};
