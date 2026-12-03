import { type goal_evaluator_type } from "../../../01_types/goal_evaluator";
import { goal_score } from "../../../01_types/goal_score";
import { idle_proposal } from "../../../01_types/rts2/rts2_resolver";
import { gathering_is_on, gathering_room, gathering_spot } from "../../../03_helpers/rts2/rts2_gathering";
import { room_of } from "../../../03_helpers/rts2/rts2_sight";
import { gathering_stand_score, gathering_walk_score } from "../../identities/gathering";

// During a gathering she goes to her spot in the central room of the map, and stands by there.
// Away from it, going is worth a lot; once there, standing by is worth little, so trading in the room still wins.
export const evaluate_gathering: goal_evaluator_type = (manager, entity, _rng, tick) => {
    if (!gathering_is_on(tick)) return idle_proposal();
    const spot = gathering_spot(manager, entity);
    if (spot === null) return idle_proposal();
    const there = room_of(manager, entity) === gathering_room(manager);
    const score = goal_score(there ? gathering_stand_score : gathering_walk_score);
    return {
        score,
        goal: { type: "hold", assigner: "ai", status: "progress", score, x: spot.x, y: spot.y },
    };
};
