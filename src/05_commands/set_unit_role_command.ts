import type { command_handler_type } from "./command_handler";
import type { identity_id_type } from "../01_types/rts2/rts2_duty";
import { reclass_identity } from "../03_helpers/rts2/rts2_duty";
import { sim_config } from "../../sim_config";

export type set_unit_role_command_type = command_handler_type;

export const set_unit_role_command: set_unit_role_command_type = {
    execute(manager, rng, _tick, payload) {
        if (!payload) return;
        const unit_id = payload.unit_id;
        const role = payload.role;
        if (typeof unit_id !== "number") return;
        if (role !== "civilian" && role !== "soldier") return;
        const unit = manager.get(unit_id);
        if (!unit) return;
        const identity = role as identity_id_type;
        reclass_identity(unit, identity);
        if (unit.components.team) unit.components.team.unit_id = identity;
        if (identity === "civilian") {
            delete unit.components.attack;
            return;
        }
        const stats = sim_config.unit_types.soldier;
        unit.components.attack = {
            damage: stats.damage,
            range: stats.attack_range,
            cooldown_ticks: stats.attack_cooldown + rng.generate_int(-50, 50),
            last_attack_tick: 0,
        };
    },
};
