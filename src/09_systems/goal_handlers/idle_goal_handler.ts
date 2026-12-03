import type { goal_handler_type } from "./goal_handler";

export const idle_goal_handler: goal_handler_type = {
    execute(_manager, unit) {
        unit.components.path = undefined;
        unit.components.action = { type: "none" };
    },
};
