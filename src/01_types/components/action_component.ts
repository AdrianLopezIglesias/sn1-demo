export type base_action_type = {
    type: "none";
};

export type action_walk_type = {
    type: "walk";
    direction: { x: number; y: number };
    distance_left: number;
    speed: number;
};

export type action_travel_type = {
    type: "travel";
    direction: { x: number; y: number };
    distance_left: number;
    speed: number;
    damage: number;
    source_team_id: string;
};

export type action_attack_type = {
    type: "attack";
    target_id: number;
};

export type action_component_type = base_action_type | action_walk_type | action_travel_type | action_attack_type;
