import type { system_type } from "../02_engine/tick_engine";
import { enqueue_command, get_command_queue } from "../03_helpers/dispatch/queue_helpers";
import { find_hero, hero_pick_offer, is_player_steered } from "../03_helpers/first_person/first_person";
import { idle_goal_score } from "../01_types/goal_score";

// E is the hero's action key. Looking at a spawner in reach, E picks everything it holds that fits in her bag.
// The pick goes through the workers' own pick command, so her bag, the spawner and the ledgers stay true.
// That command reads what to take from her goal, so she holds a "pickMana" goal for one moment.
//
// Runs after the sim systems and right before the command system (92), so the goal is set and used in the same tick.
export const first_person_action_system: system_type = {
    update(manager) {
        const input = manager.query(["keyboard_input"])[0]?.components.keyboard_input;
        if (!input?.pressed.has("KeyE")) return;
        const hero = find_hero(manager);
        if (!hero || !is_player_steered(hero)) return;
        input.pressed.delete("KeyE");
        const offer = hero_pick_offer(manager, hero);
        const commands = get_command_queue(manager);
        if (!offer || offer.state !== "pick" || !commands) return;
        hero.components.goal = {
            type: "pickMana",
            assigner: "user",
            status: "progress",
            score: idle_goal_score,
            target_id: offer.spawner.id,
            resource_id: offer.resource_id,
            cargo: [{ resource_id: offer.resource_id, amount: offer.amount }],
        };
        enqueue_command(commands, { action: "pick_rts_mana", payload: { unit_id: hero.id, mana_id: offer.spawner.id } });
    },
};

// Right after the command system: her one-moment goal goes back to idle, so the pickup system, which keeps
// sending picks for anyone whose goal is "pickMana", never picks again for her on its own.
export const first_person_action_reset_system: system_type = {
    update(manager) {
        const hero = find_hero(manager);
        const goal = hero?.components.goal;
        if (!hero || !is_player_steered(hero) || goal?.type !== "pickMana" || goal.assigner !== "user") return;
        hero.components.goal = { type: "idle", assigner: "ai", status: "progress", score: idle_goal_score };
    },
};
