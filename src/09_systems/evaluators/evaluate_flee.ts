import { type goal_evaluator_type } from "../../01_types/goal_evaluator";
import { goal_score, idle_goal_score } from "../../01_types/goal_score";
import { calculate_team_center } from "../../03_helpers/ai/calculate_team_center";
import { million_point_range_definition } from "../../03_helpers/ranges/million_point_range";
import { sim_config } from "../../../sim_config";

export const evaluate_flee: goal_evaluator_type = (manager, entity) => {
    const weight = sim_config.flee_weight ?? 2;

    const idle = {
        score: idle_goal_score,
        goal: { type: "idle" as const, assigner: "ai" as const, status: "progress" as const, score: idle_goal_score },
    };

    if (weight <= 0) {
        return idle;
    }

    const awareness = entity.components.awareness;
    const hp = entity.components.hp;
    const my_team = entity.components.team?.id;

    if (!awareness || !hp || !my_team) {
        return idle;
    }

    const team_center = calculate_team_center(manager, my_team);
    if (!team_center) {
        return idle;
    }

    const total_team_presence = 0.1 + awareness.known_allies.size;
    const enemy_delta = awareness.known_enemies.size / total_team_presence;
    const hp_pct = hp.current / hp.max;
    const desperate = enemy_delta > 1 || hp_pct < 0.35;

    return {
        score: desperate ? goal_score(80) : goal_score(20),
        goal: {
            type: "roam",
            assigner: "ai",
            status: "progress",
            score: goal_score(1),
            target: {
                x: new million_point_range_definition(team_center.x),
                y: new million_point_range_definition(team_center.y),
                z: new million_point_range_definition(0),
            },
        },
    };
};
