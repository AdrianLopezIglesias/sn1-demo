import type { entity_type } from "../01_types/entity";
import type { champion_goal_component_type } from "../01_types/components/champion_goal_component";

export const with_champion_goal =
    (goal: champion_goal_component_type) =>
    (e: entity_type): entity_type => {
        e.components.champion_goal = goal;
        return e;
    };
