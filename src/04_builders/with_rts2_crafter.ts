import type { entity_type } from "../01_types/entity";
import type { rts2_crafter_component_type } from "../01_types/components/rts2_crafter_component";
import type { rts2_craft_thread_type } from "../01_types/components/rts2_crafter_component";

function empty_thread(): rts2_craft_thread_type {
    return {
        skill_id: null,
        progress: 0,
        bag: {},
    };
}

export const with_rts2_crafter =
    (crafter: Omit<rts2_crafter_component_type, "threads">) =>
    (e: entity_type): entity_type => {
        const threads: rts2_craft_thread_type[] = [];
        let i = 0;
        while (i < crafter.thread_count) {
            threads.push(empty_thread());
            i += 1;
        }
        e.components.rts2_crafter = {
            slot_cap: crafter.slot_cap,
            thread_count: crafter.thread_count,
            auto_skill_id: crafter.auto_skill_id,
            provides: [...crafter.provides],
            threads,
        };
        return e;
    };
