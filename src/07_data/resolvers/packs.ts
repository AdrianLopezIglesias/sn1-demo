import { type rts2_inner_resolver_id_type, rts2_inner_resolver_ids } from "../../01_types/rts2/rts2_inner";
import type { role_kind_type } from "../../01_types/rts2/rts2_duty";
import {
    inner_resolver,
    job_resolver,
    type rts2_inner_resolver_type,
    type rts2_job_resolver_type,
    rts2_job_resolver_ids,
    type rts2_job_resolver_id_type,
} from "../../01_types/rts2/rts2_resolver";
import { evaluate_attack } from "../../09_systems/evaluators/evaluate_attack";
import { evaluate_drop_resources_on_base } from "./inners/evaluate_drop_resources_on_base";
import { evaluate_self_harvest } from "./inners/evaluate_self_harvest";
import { evaluate_explore_rooms } from "./inners/evaluate_explore_rooms";
import { evaluate_gathering } from "./inners/evaluate_gathering";
import { evaluate_defend_hold } from "./jobs/evaluate_defend_hold";
import { evaluate_explore } from "./jobs/evaluate_explore";
import { evaluate_explorer_attack } from "./jobs/evaluate_explorer_attack";
import { evaluate_follow_unit } from "./jobs/evaluate_follow_unit";
import { evaluate_job_idle } from "./jobs/evaluate_job_idle";
import { evaluate_simple_harvest_sun } from "./jobs/evaluate_simple_harvest_sun";
import { evaluate_firm_merchant } from "./jobs/evaluate_firm_merchant";

export const rts2_job_resolver_packs: Record<role_kind_type, readonly rts2_job_resolver_id_type[]> = {
    idle: [rts2_job_resolver_ids.idle],
    solo: [rts2_job_resolver_ids.idle],
    explore_and_conquest_near_base: [rts2_job_resolver_ids.explore, rts2_job_resolver_ids.explore_attack],
    follow_unit: [rts2_job_resolver_ids.follow, rts2_job_resolver_ids.attack],
    defend_point: [rts2_job_resolver_ids.defend_hold, rts2_job_resolver_ids.attack],
    basic_inventory_management: [rts2_job_resolver_ids.simple_harvest_sun],
};

export const rts2_job_resolvers: Record<rts2_job_resolver_id_type, rts2_job_resolver_type> = {
    [rts2_job_resolver_ids.explore]: job_resolver(evaluate_explore),
    [rts2_job_resolver_ids.explore_attack]: job_resolver(evaluate_explorer_attack),
    [rts2_job_resolver_ids.follow]: job_resolver(evaluate_follow_unit),
    [rts2_job_resolver_ids.defend_hold]: job_resolver(evaluate_defend_hold),
    [rts2_job_resolver_ids.attack]: job_resolver(evaluate_attack),
    [rts2_job_resolver_ids.idle]: job_resolver(evaluate_job_idle),
    [rts2_job_resolver_ids.simple_harvest_sun]: job_resolver(evaluate_simple_harvest_sun),
    [rts2_job_resolver_ids.firm_merchant]: job_resolver(evaluate_firm_merchant),
};

export const rts2_inner_resolvers: Record<rts2_inner_resolver_id_type, rts2_inner_resolver_type> = {
    [rts2_inner_resolver_ids.metabolic_self_harvest]: inner_resolver(evaluate_self_harvest),
    [rts2_inner_resolver_ids.stock_drop_on_base]: inner_resolver(evaluate_drop_resources_on_base),
    [rts2_inner_resolver_ids.explore_rooms]: inner_resolver(evaluate_explore_rooms),
    [rts2_inner_resolver_ids.gathering_base]: inner_resolver(evaluate_gathering),
};
