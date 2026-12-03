import type { rts2_resource_id_type } from "../rts2/rts2_resource_id";
import type { rts2_skill_id_type } from "../rts2/rts2_skill";

export type rts2_craft_thread_type = {
    skill_id: rts2_skill_id_type | null;
    progress: number;
    bag: Partial<Record<rts2_resource_id_type, number>>;
    // Rolled once, when the attempt finishes. Kept while the output waits for room in her bag.
    outcome?: "success" | "fail";
};

export type rts2_crafter_component_type = {
    slot_cap: number;
    thread_count: number;
    auto_skill_id: rts2_skill_id_type;
    provides: rts2_resource_id_type[];
    threads: rts2_craft_thread_type[];
    // A worker's units held for her own crafts, as her last craft plan left them. Gifts leave these alone.
    claims?: Partial<Record<rts2_resource_id_type, number>>;
};
