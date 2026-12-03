import type { system_type } from "../02_engine/tick_engine";
import { sim_config } from "../../sim_config";
import { get_entity_center } from "../03_helpers/math/geometry";
import { enqueue_command, get_command_queue } from "../03_helpers/dispatch/queue_helpers";
import { board_game_mana_held } from "../03_helpers/boardgame/mana_cost";
import { rts2_bag_held } from "../03_helpers/rts2/rts2_policy";
import { chip_in_unit_region, chip_is_preferred } from "../03_helpers/rts2/rts2_region_lookup";
import { unit_identity, unit_job } from "../03_helpers/rts2/rts2_duty";
import { team_at_stockpile_cap } from "../03_helpers/rts2/rts2_house";
import { chip_is_at_assigned_base, chip_is_at_base_home, chip_is_at_friendly_closed_base } from "../03_helpers/rts2/rts2_room_mana";
import { pick_cargo_includes } from "../03_helpers/rts2/rts2_resource_harvest";
import { get_property } from "../03_helpers/sn1/get_property";
import { not } from "../03_helpers/sn1/not";

export const rts_mana_pickup_system: system_type = {
    update(manager) {
        const commands = get_command_queue(manager);
        if (!commands) return;

        const range = sim_config.rts2.map.mana.pick_range;
        const units = manager.query(["mana", "location"]);
        const chips = [...manager.query(["mana_chip", "location"]), ...manager.query(["rts2_resource_chip", "location"])];
        const generators = manager.query(["rts2_mana_generator", "location"]);
        const bases = manager.query(["controllable", "mana", "location"]);
        if (units.length === 0) return;
        if (chips.length === 0 && generators.length === 0 && bases.length === 0) {
            return;
        }

        const pending = new Map<number, number>();

        // Who is walking to pick from what: a source nobody is heading for is skipped without a look.
        const pickers_by_target = new Map<number, typeof units>();
        for (const unit of units) {
            const goal = unit.components.goal;
            if (goal?.type !== "pickMana" || goal.target_id == null) continue;
            const list = pickers_by_target.get(goal.target_id);
            if (list) list.push(unit);
            else pickers_by_target.set(goal.target_id, [unit]);
        }

        for (const chip_ent of chips) {
            const chip = chip_ent.components.rts2_resource_chip ?? chip_ent.components.mana_chip;
            if (!chip || chip.claimed_by != null) continue;
            const chip_pickers = pickers_by_target.get(chip_ent.id);
            if (!chip_pickers) continue;

            let best_id: number | null = null;
            let best_dist = range;
            const chip_center = get_entity_center(chip_ent);
            for (const unit of chip_pickers) {
                const goal = unit.components.goal;
                if (goal?.type !== "pickMana" || goal.target_id !== chip_ent.id) {
                    continue;
                }
                const resource_chip = chip_ent.components.rts2_resource_chip;
                if (resource_chip && not(pick_cargo_includes(goal.cargo, resource_chip.resource_id))) {
                    continue;
                }
                const bag = unit.components.mana!;
                const held = board_game_mana_held(bag) + (pending.get(unit.id) ?? 0);
                const civilian_sun = unit_identity(unit) === "civilian" && chip_ent.components.rts2_resource_chip?.resource_id === "sun";
                const job_kind = unit_job(unit)?.kind;
                const job_picks_any = job_kind === "basic_inventory_management" || job_kind === "solo";
                if (!job_picks_any && !civilian_sun) {
                    continue;
                }
                const team_id = unit.components.team?.id;
                if (team_id && team_at_stockpile_cap(manager, team_id) && !civilian_sun) {
                    continue;
                }
                if (held >= bag.maximum) continue;
                if (chip_is_at_assigned_base(manager, unit, chip_ent) && !civilian_sun) {
                    continue;
                }
                if (chip_is_at_friendly_closed_base(manager, unit, chip_ent)) continue;
                if (!chip_in_unit_region(manager, unit, chip_ent) && !chip_is_at_base_home(manager, chip_ent) && !civilian_sun) {
                    continue;
                }
                if (!chip_is_preferred(unit, chip_ent) && !civilian_sun) continue;
                const from = get_entity_center(unit);
                const dist = Math.hypot(chip_center.x - from.x, chip_center.y - from.y);
                if (dist > best_dist) continue;
                best_dist = dist;
                best_id = unit.id;
            }
            if (best_id == null) continue;
            pending.set(best_id, (pending.get(best_id) ?? 0) + 1);

            chip.claimed_by = best_id;
            enqueue_command(commands, {
                action: "pick_rts_mana",
                payload: { unit_id: best_id, mana_id: chip_ent.id },
            });
        }

        for (const gen_ent of generators) {
            const gen = gen_ent.components.rts2_mana_generator!;
            if (gen.stored <= 0) continue;
            const gen_pickers = pickers_by_target.get(gen_ent.id);
            if (!gen_pickers) continue;
            let best_id: number | null = null;
            let best_dist = range;
            const gen_center = get_entity_center(gen_ent);
            for (const unit of gen_pickers) {
                const goal = unit.components.goal;
                if (goal?.type !== "pickMana" || goal.target_id !== gen_ent.id) {
                    continue;
                }
                const pick_cargo = get_property(unit, "components.goal.cargo");
                if (not(pick_cargo_includes(pick_cargo, gen.resource_id))) {
                    continue;
                }
                const bag = unit.components.mana!;
                if (rts2_bag_held(bag) >= bag.maximum) continue;
                const from = get_entity_center(unit);
                const dist = Math.hypot(gen_center.x - from.x, gen_center.y - from.y);
                if (dist > best_dist) continue;
                best_dist = dist;
                best_id = unit.id;
            }
            if (best_id == null) continue;
            enqueue_command(commands, {
                action: "pick_rts_mana",
                payload: { unit_id: best_id, mana_id: gen_ent.id },
            });
        }

        const crafters = manager.query(["rts2_crafter", "mana", "location"]);
        for (const crafter_ent of crafters) {
            const crafter_pickers = pickers_by_target.get(crafter_ent.id);
            if (!crafter_pickers) continue;
            let best_id: number | null = null;
            let best_dist = range;
            const crafter_center = get_entity_center(crafter_ent);
            for (const unit of crafter_pickers) {
                const goal = unit.components.goal;
                if (goal?.type !== "pickMana" || goal.target_id !== crafter_ent.id) {
                    continue;
                }
                const bag = unit.components.mana!;
                if (rts2_bag_held(bag) >= bag.maximum) continue;
                const from = get_entity_center(unit);
                const dist = Math.hypot(crafter_center.x - from.x, crafter_center.y - from.y);
                if (dist > best_dist) continue;
                best_dist = dist;
                best_id = unit.id;
            }
            if (best_id == null) continue;
            enqueue_command(commands, {
                action: "pick_rts_mana",
                payload: { unit_id: best_id, mana_id: crafter_ent.id },
            });
        }

        for (const unit of units) {
            const goal = unit.components.goal;
            if (goal?.type !== "pickMana" || !goal.resource_id) continue;
            const target = manager.get(goal.target_id);
            if (!target?.components.controllable || !target.components.mana) {
                continue;
            }
            if (!target.components.location) continue;
            const bag = unit.components.mana!;
            if (rts2_bag_held(bag) >= bag.maximum) continue;
            const from = get_entity_center(unit);
            const to = get_entity_center(target);
            const dist = Math.hypot(to.x - from.x, to.y - from.y);
            if (dist > range) continue;
            enqueue_command(commands, {
                action: "pick_rts_mana",
                payload: { unit_id: unit.id, mana_id: target.id },
            });
        }
    },
};
