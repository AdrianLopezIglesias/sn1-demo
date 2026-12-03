import type { system_type } from "../02_engine/tick_engine";
import { get_rts2_skill, craft_duration_hours } from "../07_data/skills/skill_catalog";
import { rts2_hours_to_ticks } from "../03_helpers/rts2/rts2_clock";
import { fail_crafter_thread, finish_crafter_thread, set_needs_plan_tick, start_crafter_thread } from "../03_helpers/rts2/rts2_crafter";
import { all_of } from "../03_helpers/sn1/any_of";
import { is } from "../03_helpers/sn1/is";
import { is_missing } from "../03_helpers/sn1/is";
import { not } from "../03_helpers/sn1/not";
import { firm_market_is_running } from "../03_helpers/rts2/rts2_economy";
import { craft_speed, record_craft_attempt, roll_craft_success } from "../03_helpers/rts2/rts2_mastery";

export const rts2_craft_system: system_type = {
    update(manager, rng, tick, elapsed = 1) {
        set_needs_plan_tick(tick);
        const crafters = manager.query(["rts2_crafter", "mana"]);
        for (const entity of crafters) {
            const crafter = entity.components.rts2_crafter;
            if (is_missing(crafter)) {
                continue;
            }
            const firm_is_on = firm_market_is_running();
            const entity_is_base = not(is_missing(entity, "components.controllable"));
            const skip_base_brew = all_of(firm_is_on, entity_is_base);
            if (not(skip_base_brew)) {
                start_crafter_thread(entity);
            }
            for (const thread of crafter.threads) {
                const skill_id = thread.skill_id;
                if (is_missing(skill_id)) {
                    continue;
                }
                const skill = get_rts2_skill(skill_id);
                if (is_missing(skill)) {
                    continue;
                }
                // Her mastery sets her speed: at 2 she makes it in half the usual time.
                const ticks = rts2_hours_to_ticks(craft_duration_hours(skill)) / craft_speed(entity, skill_id);
                // Counts every tick since the last run, so a brew takes the same game hours at any interval.
                thread.progress += elapsed / ticks;
                if (is(thread.progress, "lower_than", 1)) {
                    continue;
                }
                // The attempt is rolled once. Success or fail, it counts toward her mastery.
                if (thread.outcome === undefined) {
                    const succeeded = roll_craft_success(rng, entity, skill_id);
                    thread.outcome = succeeded ? "success" : "fail";
                    record_craft_attempt(rng, entity, skill_id, succeeded);
                }
                if (thread.outcome === "fail") {
                    fail_crafter_thread(thread);
                    continue;
                }
                const finished = finish_crafter_thread(entity, skill_id, thread);
                if (finished) {
                    thread.progress = 0;
                }
            }
        }
    },
};
