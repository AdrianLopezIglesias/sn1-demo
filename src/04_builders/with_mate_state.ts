import type { entity_type } from "../01_types/entity";

export const with_mate_state =
    () =>
    (e: entity_type): entity_type => {
        e.components.mate_state = { mode: "normal", offers: [], deal: null, last_mated_tick: null, children: 0 };
        return e;
    };
