import { type goal_evaluator_type } from "../../01_types/goal_evaluator";
import { goal_score, idle_goal_score } from "../../01_types/goal_score";
import { get_distance, get_entity_center } from "../../03_helpers/math/geometry";
import { calculate_team_center } from "../../03_helpers/ai/calculate_team_center";
import { decay_function } from "../../03_helpers/math/decay_function";

// OPTIMIZATION: Module-level cache to share math across all units this tick
let last_tick = -1;
const team_center_cache = new Map<string, { x: number; y: number } | null>();

export const evaluate_heal_cohesive: goal_evaluator_type = (manager, entity, _rng, tick) => {
    // Invalidate caches if the game tick has advanced
    if (tick !== last_tick) {
        team_center_cache.clear();
        last_tick = tick;
    }

    const awareness = entity.components.awareness;
    const attack = entity.components.attack;
    const traits = entity.components.personality?.traits;
    const my_team = entity.components.team?.id;

    if (!my_team || !traits?.has("healer") || !attack || !awareness || awareness.known_allies.size === 0) {
        return {
            score: idle_goal_score,
            goal: { type: "idle", assigner: "ai", status: "progress", score: idle_goal_score },
        };
    }

    // OPTIMIZATION: Fetch cached center to prevent redundant looping
    let center_point = team_center_cache.get(my_team);
    if (center_point === undefined) {
        center_point = calculate_team_center(manager, my_team) || null;
        team_center_cache.set(my_team, center_point);
    }

    const effective_center = center_point || get_entity_center(entity);
    const entity_center = get_entity_center(entity);

    let best_target_id = null;
    let highest_score = -Infinity;

    for (const ally_id of awareness.known_allies) {
        const ally = manager.query(["hp", "location"]).find((e) => e.id === ally_id);
        if (!ally) continue;

        const hp = ally.components.hp!;
        if (hp.current >= hp.max) continue;

        let score = 60;

        const distance_to_center = get_distance(ally, effective_center);
        score += decay_function(distance_to_center, -5, 5, 10000);

        const distance_to_self = get_distance(ally, entity_center);
        score += decay_function(distance_to_self, -5, 5, 1000);

        // Prioritize critically injured allies
        const hp_ratio = hp.current / hp.max;
        score += (1 - hp_ratio) * 15;

        if (score > highest_score) {
            highest_score = score;
            best_target_id = ally_id;
        }
    }

    if (best_target_id === null) {
        return {
            score: idle_goal_score,
            goal: { type: "idle", assigner: "ai", status: "progress", score: idle_goal_score },
        };
    }

    return {
        score: goal_score(80),
        goal: { type: "attack", assigner: "ai", status: "progress", score: goal_score(1), target_id: best_target_id },
    };
};
