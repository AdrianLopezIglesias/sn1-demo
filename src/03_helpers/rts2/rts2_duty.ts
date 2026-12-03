import type { entity_type } from "../../01_types/entity";
import type { board_game_mana_color_type } from "../../01_types/boardgame/board_game_combat_types";
import type { rts2_duty_component_type } from "../../01_types/components/rts2_duty_component";
import type { identity_id_type, job_type, role_kind_type } from "../../01_types/rts2/rts2_duty";
import { default_job, inner_resolvers_for, job_kind_allowed, jobs_for_roles, roles_for } from "../../07_data/identities/identity_catalog";
import { stamp_self_desire_rows } from "./rts2_desire";

export function unit_duty(unit: entity_type): rts2_duty_component_type | undefined {
    return unit.components.rts2_duty;
}

export function unit_identity(unit: entity_type): identity_id_type | null {
    return unit.components.rts2_duty?.identity ?? null;
}

export function unit_job(unit: entity_type): job_type | null {
    return unit.components.rts2_duty?.job ?? null;
}

export function unit_can_take(unit: entity_type, kind: role_kind_type): boolean {
    const roles = unit.components.rts2_duty?.roles;
    if (!roles) return false;
    return jobs_for_roles(roles).includes(kind);
}

export function job_base_id(job: job_type | null): number | null {
    if (!job) return null;
    if ("base_id" in job) return job.base_id ?? null;
    return null;
}

export function unit_assigned_base_id(unit: entity_type): number | null {
    const from_job = job_base_id(unit_job(unit));
    if (from_job != null) return from_job;
    return unit.components.mana_hunt?.base_id ?? null;
}

export function prefer_hunt_color(unit: entity_type, color: board_game_mana_color_type): void {
    const hunt = unit.components.mana_hunt;
    if (!hunt) return;
    const rank = hunt.color_rank;
    const i = rank.indexOf(color);
    if (i === 0) return;
    if (i > 0) rank.splice(i, 1);
    rank.unshift(color);
}

export function apply_job(unit: entity_type, job: job_type | null): boolean {
    const duty = unit.components.rts2_duty;
    if (!duty) return false;
    if (!job_kind_allowed(job, duty.roles)) return false;
    duty.job = job ? { ...job } : null;
    const hunt = unit.components.mana_hunt;
    if (hunt) {
        hunt.base_id = job_base_id(job);
    }
    return true;
}

export function reclass_identity(unit: entity_type, identity: identity_id_type, color?: board_game_mana_color_type | null): boolean {
    const duty = unit.components.rts2_duty;
    if (!duty) return false;
    const prev = unit_job(unit);
    const base_id = unit_assigned_base_id(unit);
    const hunt = unit.components.mana_hunt;
    const color_now = color ?? hunt?.color_rank[0] ?? null;
    const loc = unit.components.location;
    duty.identity = identity;
    duty.roles = roles_for(identity);
    // Her skills stay hers: changing identity never takes away what she has learned.
    unit.components.rts2_inner = { resolvers: inner_resolvers_for(identity) };
    stamp_self_desire_rows(unit, identity);
    return apply_job(
        unit,
        default_job(identity, {
            base_id,
            color: color_now,
            x: loc?.x.value,
            y: loc?.y.value,
            follow_unit_id: prev?.kind === "follow_unit" ? prev.unit_id : null,
        }),
    );
}
