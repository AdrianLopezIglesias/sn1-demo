import type { entity_type } from "../entity";
import type { vector3_type } from "../vector3";
import type { goal_score_type } from "../goal_score";
import type { rts2_resource_id_type } from "../rts2/rts2_resource_id";

export type assigner_type = "user" | "ai";
export type goal_status_type = "progress" | "blocked";

export type base_goal_type = {
    assigner: assigner_type;
    status: goal_status_type;
    score: goal_score_type;
    // How much more her current goal counts than a fresh one (see goal_commitment). Missing means 1.
    commitment?: number;
};

export type goal_idle_type = base_goal_type & { type: "idle" };
export type goal_go_type = base_goal_type & { type: "go"; target: vector3_type | entity_type };
export type goal_attack_type = base_goal_type & { type: "attack"; target_id: number };
export type goal_flee_type = base_goal_type & { type: "flee"; target_id: number };
export type goal_roam_type = base_goal_type & { type: "roam"; target: vector3_type };
export type goal_capture_type = base_goal_type & { type: "capture"; target_id: number };
export type goal_protect_type = base_goal_type & { type: "protect"; target_id: number };
export type goal_follow_type = base_goal_type & { type: "follow"; target_id: number; angle: number };

export type drop_cargo_piece_type = {
    resource_id: rts2_resource_id_type;
    amount: number;
};

export type goal_pick_mana_type = base_goal_type & {
    type: "pickMana";
    target_id: number;
    resource_id?: rts2_resource_id_type;
    cargo: drop_cargo_piece_type[];
};

export type goal_drop_mana_type = base_goal_type & {
    type: "dropMana";
    target_id: number;
    cargo: drop_cargo_piece_type[];
};
export type goal_hold_type = base_goal_type & { type: "hold"; x: number; y: number };
// Sharing mode: walk to the meet point of a share deal until the unit changes hands or the deal is cancelled.
export type goal_meet_type = base_goal_type & { type: "meet"; target_id: number; x: number; y: number };

export type goal_component_type =
    | goal_idle_type
    | goal_go_type
    | goal_attack_type
    | goal_flee_type
    | goal_roam_type
    | goal_capture_type
    | goal_protect_type
    | goal_follow_type
    | goal_pick_mana_type
    | goal_drop_mana_type
    | goal_hold_type
    | goal_meet_type;
