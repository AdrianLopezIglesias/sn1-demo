import type { command_handler_type } from "./command_handler";
import type { role_kind_type } from "../01_types/rts2/rts2_duty";
import { get_entity_center } from "../03_helpers/math/geometry";
import { apply_job, unit_assigned_base_id, unit_can_take, unit_job } from "../03_helpers/rts2/rts2_duty";
import { basic_inventory_job } from "../07_data/director/instructions/assign_basic_inventory_management";

const kinds: role_kind_type[] = ["idle", "solo", "basic_inventory_management", "explore_and_conquest_near_base", "follow_unit", "defend_point"];

export type set_unit_job_command_type = command_handler_type;

export const set_unit_job_command: set_unit_job_command_type = {
    execute(manager, _rng, _tick, payload) {
        if (!payload) return;
        const unit_id = payload.unit_id;
        const kind = payload.kind as role_kind_type;
        if (typeof unit_id !== "number") return;
        if (!kinds.includes(kind)) return;
        const unit = manager.get(unit_id);
        if (!unit) return;
        if (!unit_can_take(unit, kind)) return;

        const team_id = unit.components.team?.id;
        const base_id = typeof payload.base_id === "number" ? payload.base_id : unit_assigned_base_id(unit);
        const loc = unit.components.location;

        if (kind === "solo") {
            let solo_base_id: number | null = null;
            if (typeof base_id === "number") {
                solo_base_id = base_id;
            }
            apply_job(unit, { kind, base_id: solo_base_id });
            return;
        }
        if (kind === "idle") {
            let idle_base_id: number | null = null;
            if (typeof base_id === "number") {
                idle_base_id = base_id;
            }
            apply_job(unit, { kind, base_id: idle_base_id });
            return;
        }
        if (kind === "basic_inventory_management") {
            if (typeof base_id !== "number") return;
            apply_job(unit, basic_inventory_job(base_id));
            return;
        }
        if (kind === "explore_and_conquest_near_base") {
            apply_job(unit, { kind, base_id });
            return;
        }
        if (kind === "follow_unit") {
            const current = unit_job(unit);
            let target_id =
                typeof payload.target_unit_id === "number"
                    ? payload.target_unit_id
                    : current?.kind === "follow_unit"
                      ? current.unit_id
                      : null;
            if (target_id == null && team_id) {
                const ally = manager.query(["team", "location"]).find((other) => {
                    if (other.id === unit_id) return false;
                    if (other.components.controllable) return false;
                    return other.components.team?.id === team_id;
                });
                target_id = ally?.id ?? null;
            }
            if (target_id == null || target_id === unit_id) return;
            const target = manager.get(target_id);
            if (!target?.components.location) return;
            if (team_id && target.components.team?.id !== team_id) return;
            apply_job(unit, { kind, unit_id: target_id });
            return;
        }
        if (kind === "defend_point") {
            const base = base_id != null ? manager.get(base_id) : undefined;
            const c = base?.components.location ? get_entity_center(base) : loc ? { x: loc.x.value, y: loc.y.value } : null;
            if (!c) return;
            apply_job(unit, {
                kind,
                x: c.x,
                y: c.y,
                base_id,
            });
        }
    },
};
