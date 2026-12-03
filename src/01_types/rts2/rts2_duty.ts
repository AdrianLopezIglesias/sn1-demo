import type { job_desire_type } from "./desire_table";

export type identity_id_type = "civilian" | "soldier" | "tank";

export type role_id_type = "harvester" | "soldier";

export type role_kind_type = "idle" | "solo" | "explore_and_conquest_near_base" | "follow_unit" | "defend_point" | "basic_inventory_management";

export type idle_job_type = {
    kind: "idle";
    base_id: number | null;
};

export type solo_job_type = {
    kind: "solo";
    base_id: number | null;
};

export type explore_and_conquest_near_base_job_type = {
    kind: "explore_and_conquest_near_base";
    base_id: number | null;
};

export type follow_unit_job_type = {
    kind: "follow_unit";
    unit_id: number;
};

export type defend_point_job_type = {
    kind: "defend_point";
    x: number;
    y: number;
    base_id: number | null;
};

export type basic_inventory_management_job_type = {
    kind: "basic_inventory_management";
    base_id: number;
    desires: job_desire_type[];
};

export type job_type =
    | idle_job_type
    | solo_job_type
    | explore_and_conquest_near_base_job_type
    | follow_unit_job_type
    | defend_point_job_type
    | basic_inventory_management_job_type;
