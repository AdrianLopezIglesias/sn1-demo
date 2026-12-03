import type { rts2_colony_need_tally_type, rts2_dock_component_type } from "../01_types/components/rts2_dock_component";
import type { rts2_upkeep_id_type } from "../01_types/rts2/rts2_upkeep";
import type { entity_type } from "../01_types/entity";
import type { system_type } from "../02_engine/tick_engine";
import { unit_identity } from "../03_helpers/rts2/rts2_duty";
import { is_rts2_cycle_tick, is_rts2_upkeep_tick } from "../03_helpers/rts2/rts2_clock";
import { enqueue_command, get_command_queue } from "../03_helpers/dispatch/queue_helpers";
import { get_rts2_upkeep, rts2_remedy, upkeeps_for } from "../07_data/upkeeps/upkeep_catalog";
import { apply_modifier } from "../03_helpers/rts2/rts2_modifiers";
import { unit_is_dead } from "../03_helpers/hp/unit_is_dead";

// A worker missing at least a remedy's worth of hp takes one and heals.
export function take_remedy_if_hurt(unit: entity_type): boolean {
    const hp = unit.components.hp;
    const bag = unit.components.mana;
    if (!hp || !bag) return false;
    const held = bag[rts2_remedy.resource_id] ?? 0;
    if (held < 1) return false;
    const missing = hp.max - hp.current;
    if (missing < rts2_remedy.heal_hp) return false;
    bag[rts2_remedy.resource_id] = held - 1;
    hp.current = Math.min(hp.max, hp.current + rts2_remedy.heal_hp);
    const stats = unit.components.rts2_stats;
    if (stats) stats.remedies_taken += 1;
    return true;
}

// The colony's running count for one need, made on first use.
function colony_tally(dock: rts2_dock_component_type, upkeep_id: rts2_upkeep_id_type): rts2_colony_need_tally_type {
    dock.colony_needs ??= {};
    const tally = dock.colony_needs[upkeep_id] ?? { satisfied: 0, missed: 0, missed_hp: 0 };
    dock.colony_needs[upkeep_id] = tally;
    return tally;
}

export const rts2_consume_system: system_type = {
    update(manager, _rng, tick) {
        const dock = manager.query(["rts2_dock"])[0]?.components.rts2_dock;
        if (dock === undefined) return;
        if (!is_rts2_cycle_tick(tick)) return;
        const commands = get_command_queue(manager);
        if (!commands) return;
        const units = manager.query(["team", "mana", "hp"]);
        for (const unit of units) {
            if (unit.components.controllable) continue;
            if (unit_is_dead(unit)) continue;
            const identity = unit_identity(unit) ?? "civilian";
            const bag = unit.components.mana!;
            take_remedy_if_hurt(unit);
            for (const upkeep_id of upkeeps_for(identity)) {
                const upkeep = get_rts2_upkeep(upkeep_id);
                if (!upkeep) continue;
                if (!is_rts2_upkeep_tick(tick, upkeep.period_hours)) continue;
                const held = bag[upkeep.resource_id] ?? 0;
                if (held < upkeep.amount) {
                    const hp = unit.components.hp!;
                    const frac = upkeep.fail_max_frac ? Math.round(hp.max * upkeep.fail_max_frac) : 0;
                    const hit = Math.max(upkeep.fail_hp, frac);
                    const stats = unit.components.rts2_stats;
                    if (stats) {
                        stats.needs_missed[upkeep.id] = (stats.needs_missed[upkeep.id] ?? 0) + 1;
                        stats.needs_missed_hp ??= {};
                        stats.needs_missed_hp[upkeep.id] = (stats.needs_missed_hp[upkeep.id] ?? 0) + hit;
                    }
                    const tally = colony_tally(dock, upkeep.id);
                    tally.missed += 1;
                    tally.missed_hp += hit;
                    enqueue_command(commands, {
                        action: "damage_entity",
                        payload: { id: unit.id, amount: hit },
                    });
                    continue;
                }
                bag[upkeep.resource_id] = held - upkeep.amount;
                const paid_stats = unit.components.rts2_stats;
                if (paid_stats) {
                    paid_stats.needs_satisfied ??= {};
                    paid_stats.needs_satisfied[upkeep.id] = (paid_stats.needs_satisfied[upkeep.id] ?? 0) + 1;
                }
                colony_tally(dock, upkeep.id).satisfied += 1;
                if (upkeep.on_pay_modifier) {
                    apply_modifier(unit, upkeep.on_pay_modifier, tick);
                }
            }
        }
    },
};
