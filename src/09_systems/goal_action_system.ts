import { type system_type } from "../02_engine/tick_engine";
import { type entity_manager_definition } from "../02_engine/entity_manager";
import { goal_registry } from "./goal_handlers/goal_registry";
import { is_player_steered } from "../03_helpers/first_person/first_person";

export class goal_action_system_definition implements system_type {
    update(manager: entity_manager_definition): void {
        const units = manager.query(["goal", "location"]);

        for (const unit of units) {
            // The player is inside her: her goal waits, nothing acts on it.
            if (is_player_steered(unit)) continue;
            const goal = unit.components.goal!;
            const handler = goal_registry[goal.type];

            if (handler) {
                handler.execute(manager, unit);
            }
        }
    }
}
