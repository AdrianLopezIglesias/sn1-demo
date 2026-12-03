import { type goal_evaluator_type } from "../../../01_types/goal_evaluator";
import { goal_score } from "../../../01_types/goal_score";
import { idle_proposal } from "../../../01_types/rts2/rts2_resolver";
import { get_entity_center } from "../../../03_helpers/math/geometry";
import { unit_assigned_base_id, unit_job } from "../../../03_helpers/rts2/rts2_duty";
import { distance_band_score } from "../../../03_helpers/rts2/base_reference_region";

export const evaluate_explore: goal_evaluator_type = (manager, entity) => {
    const idle = idle_proposal();
    if (unit_job(entity)?.kind !== "explore_and_conquest_near_base") return idle;
    const team_id = entity.components.team?.id;
    if (!team_id) return idle;

    const assigned_id = unit_assigned_base_id(entity);
    const home = assigned_id != null ? manager.get(assigned_id) : undefined;
    const home_center = home?.components.location ? get_entity_center(home) : get_entity_center(entity);

    const bases = manager.query(["location", "controllable"]);
    let best_id: number | null = null;
    let best_score = -Infinity;

    for (const base of bases) {
        const ctrl = base.components.controllable!;
        if (ctrl.owner === team_id && !ctrl.conversion) continue;
        const center = get_entity_center(base);
        const dist = Math.hypot(center.x - home_center.x, center.y - home_center.y);
        let score = 40 + distance_band_score(dist);
        if (ctrl.owner == null) score += 12;
        else score += 4;
        if (score <= best_score) continue;
        best_score = score;
        best_id = base.id;
    }

    if (best_id == null) return idle;
    return {
        score: goal_score(60),
        goal: {
            type: "capture",
            assigner: "ai",
            status: "progress",
            score: goal_score(1),
            target_id: best_id,
        },
    };
};
