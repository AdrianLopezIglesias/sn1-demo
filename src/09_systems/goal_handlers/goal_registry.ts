import type { goal_handler_type } from "./goal_handler";
import { idle_goal_handler } from "./idle_goal_handler";
import { roam_goal_handler } from "./roam_goal_handler";
import { capture_goal_handler } from "./capture_goal_handler";
import { protect_goal_handler } from "./protect_goal_handler";
import { follow_goal_handler } from "./follow_goal_handler";
import { attack_goal_handler } from "./attack_goal_handler";
import { flee_goal_handler } from "./flee_goal_handler";
import { pick_mana_goal_handler } from "./pick_mana_goal_handler";
import { drop_mana_goal_handler } from "./drop_mana_goal_handler";
import { hold_goal_handler } from "./hold_goal_handler";
import { meet_goal_handler } from "./meet_goal_handler";

export const goal_registry: Record<string, goal_handler_type> = {
    idle: idle_goal_handler,
    roam: roam_goal_handler,
    capture: capture_goal_handler,
    protect: protect_goal_handler,
    flee: flee_goal_handler,
    follow: follow_goal_handler,
    attack: attack_goal_handler,
    pickMana: pick_mana_goal_handler,
    dropMana: drop_mana_goal_handler,
    hold: hold_goal_handler,
    meet: meet_goal_handler,
};
