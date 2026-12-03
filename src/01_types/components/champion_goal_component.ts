import type { champion_goal_metadata_type, champion_goal_kind_type } from "../boardgame/champion_goal_types";

export type champion_goal_component_type = {
    type: champion_goal_kind_type;
    score: number;
    metadata: champion_goal_metadata_type;
};
