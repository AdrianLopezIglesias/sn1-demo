import type { goal_evaluator_type } from "../goal_evaluator";
import { type goal_score_type, idle_goal_score } from "../goal_score";
import type { goal_component_type } from "../components/goal_component";

export type rts2_goal_proposal_type = {
    score: goal_score_type;
    goal: goal_component_type;
};

declare const rts2_inner_resolver_brand: unique symbol;
declare const rts2_job_resolver_brand: unique symbol;
declare const rts2_job_resolver_id_brand: unique symbol;

export type rts2_inner_resolver_type = ((...args: Parameters<goal_evaluator_type>) => rts2_goal_proposal_type) & {
    readonly [rts2_inner_resolver_brand]: void;
};

export type rts2_job_resolver_type = ((...args: Parameters<goal_evaluator_type>) => rts2_goal_proposal_type) & {
    readonly [rts2_job_resolver_brand]: void;
};

export type rts2_job_resolver_id_type = string & {
    readonly [rts2_job_resolver_id_brand]: void;
};

export const rts2_job_resolver_ids = {
    explore: "explore" as rts2_job_resolver_id_type,
    explore_attack: "explore_attack" as rts2_job_resolver_id_type,
    follow: "follow" as rts2_job_resolver_id_type,
    defend_hold: "defend_hold" as rts2_job_resolver_id_type,
    attack: "attack" as rts2_job_resolver_id_type,
    idle: "idle" as rts2_job_resolver_id_type,
    simple_harvest_sun: "simple_harvest_sun" as rts2_job_resolver_id_type,
    firm_merchant: "firm_merchant" as rts2_job_resolver_id_type,
} as const;

export function inner_resolver(fn: (...args: Parameters<goal_evaluator_type>) => rts2_goal_proposal_type): rts2_inner_resolver_type {
    return fn as rts2_inner_resolver_type;
}

export function job_resolver(fn: (...args: Parameters<goal_evaluator_type>) => rts2_goal_proposal_type): rts2_job_resolver_type {
    return fn as rts2_job_resolver_type;
}

export function idle_proposal(): rts2_goal_proposal_type {
    return {
        score: idle_goal_score,
        goal: {
            type: "idle",
            assigner: "ai",
            status: "progress",
            score: idle_goal_score,
        },
    };
}
