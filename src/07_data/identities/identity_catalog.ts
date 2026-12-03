import type { board_game_mana_color_type } from "../../01_types/boardgame/board_game_combat_types";
import type { identity_id_type, job_type, role_id_type, role_kind_type } from "../../01_types/rts2/rts2_duty";
import { type rts2_inner_resolver_id_type, rts2_inner_resolver_ids } from "../../01_types/rts2/rts2_inner";

export const rts2_role_jobs: Record<role_id_type, readonly role_kind_type[]> = {
    harvester: ["idle", "solo", "basic_inventory_management"],
    soldier: ["idle", "explore_and_conquest_near_base", "follow_unit", "defend_point"],
};

export const rts2_identity_roles: Record<identity_id_type, readonly role_id_type[]> = {
    civilian: ["harvester"],
    soldier: ["soldier"],
    tank: ["soldier"],
};

export const rts2_identity_inner: Record<identity_id_type, readonly rts2_inner_resolver_id_type[]> = {
    civilian: [
        rts2_inner_resolver_ids.metabolic_self_harvest,
        rts2_inner_resolver_ids.stock_drop_on_base,
        // Exploring an unknown room next to her known ones, when nothing else is worth doing.
        rts2_inner_resolver_ids.explore_rooms,
        // Going to the nearest base she knows when a gathering is on, so workers trade together.
        rts2_inner_resolver_ids.gathering_base,
    ],
    soldier: [],
    tank: [],
};

export function inner_resolvers_for(identity: identity_id_type): rts2_inner_resolver_id_type[] {
    return [...rts2_identity_inner[identity]];
}

export const rts2_job_label: Record<role_kind_type, string> = {
    idle: "idle",
    solo: "solo",
    explore_and_conquest_near_base: "explore",
    follow_unit: "follow",
    defend_point: "defend",
    basic_inventory_management: "basic inventory",
};

export type default_job_args_type = {
    base_id: number | null;
    color: board_game_mana_color_type | null;
    x?: number;
    y?: number;
    follow_unit_id?: number | null;
};

export function roles_for(identity: identity_id_type): role_id_type[] {
    return [...rts2_identity_roles[identity]];
}

export function jobs_for_roles(roles: readonly role_id_type[]): role_kind_type[] {
    const out: role_kind_type[] = [];
    for (const role of roles) {
        for (const job of rts2_role_jobs[role]) {
            if (!out.includes(job)) out.push(job);
        }
    }
    return out;
}

export function jobs_for(identity: identity_id_type): role_kind_type[] {
    return jobs_for_roles(roles_for(identity));
}

export function default_job(identity: identity_id_type, args: default_job_args_type): job_type | null {
    const jobs = jobs_for(identity);
    if (identity === "civilian") {
        if (jobs.includes("solo")) {
            return {
                kind: "solo",
                base_id: args.base_id,
            };
        }
    }
    if (identity === "tank" && jobs.includes("defend_point")) {
        if (args.x == null || args.y == null) return null;
        return {
            kind: "defend_point",
            x: args.x,
            y: args.y,
            base_id: args.base_id,
        };
    }
    if (jobs.includes("explore_and_conquest_near_base")) {
        return { kind: "explore_and_conquest_near_base", base_id: args.base_id };
    }
    if (jobs.includes("defend_point") && args.x != null && args.y != null) {
        return {
            kind: "defend_point",
            x: args.x,
            y: args.y,
            base_id: args.base_id,
        };
    }
    if (jobs.includes("follow_unit") && args.follow_unit_id != null) {
        return { kind: "follow_unit", unit_id: args.follow_unit_id };
    }
    return null;
}

export function job_kind_allowed(job: job_type | null, roles: readonly role_id_type[]): boolean {
    if (!job) return true;
    return jobs_for_roles(roles).includes(job.kind);
}
