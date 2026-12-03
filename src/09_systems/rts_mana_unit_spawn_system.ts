import type { system_type } from "../02_engine/tick_engine";
import { sim_config } from "../../sim_config";
import { base_home_section_id, can_pay_room_mana, pay_room_mana } from "../03_helpers/rts2/rts2_room_mana";
import { enqueue_command, get_command_queue } from "../03_helpers/dispatch/queue_helpers";

export const rts_mana_unit_spawn_system: system_type = {
    update(manager, rng) {
        if (manager.query(["rts2_dock"]).length > 0) return;
        const commands = get_command_queue(manager);
        if (!commands) return;

        const cost_any = sim_config.rts2.map.mana.unit_cost;
        const cost = { any: cost_any };
        const cap = sim_config.rts2.units_per_base;
        const bases = manager.query(["location", "controllable"]);
        const units = manager.query(["team", "hp"]);

        const team_counts = new Map<string, number>();
        for (const unit of units) {
            const team_id = unit.components.team!.id;
            team_counts.set(team_id, (team_counts.get(team_id) || 0) + 1);
        }

        const base_counts = new Map<string, number>();
        for (const base of bases) {
            const ctrl = base.components.controllable!;
            if (ctrl.owner && !ctrl.conversion) {
                base_counts.set(ctrl.owner, (base_counts.get(ctrl.owner) || 0) + 1);
            }
        }

        const human_ids = new Set<string>();
        for (const ent of manager.query(["player", "keyboard_input"])) {
            const id = ent.components.player?.team_id;
            if (id) human_ids.add(id);
        }

        for (const base of bases) {
            const ctrl = base.components.controllable!;
            const loc = base.components.location!;
            if (!ctrl.owner || ctrl.conversion) continue;
            if (!human_ids.has(ctrl.owner)) continue;
            const section_id = base_home_section_id(base);
            if (!section_id) continue;

            const army = team_counts.get(ctrl.owner) || 0;
            const owned_bases = base_counts.get(ctrl.owner) || 1;
            if (army >= owned_bases * cap) continue;
            if (!can_pay_room_mana(manager, section_id, cost)) continue;
            if (!pay_room_mana(manager, section_id, cost, rng)) continue;
            const ox = rng.generate(-24, 24);
            const oy = rng.generate(-24, 24);
            enqueue_command(commands, {
                action: "spawn_unit_at",
                payload: {
                    team_id: ctrl.owner,
                    x: loc.x.value + ox,
                    y: loc.y.value + oy,
                    unit_id: "basic",
                    base_id: base.id,
                },
            });
            team_counts.set(ctrl.owner, army + 1);
        }
    },
};
