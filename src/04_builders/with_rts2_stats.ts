import type { entity_type } from "../01_types/entity";

export const with_rts2_stats =
    () =>
    (e: entity_type): entity_type => {
        e.components.rts2_stats = { needs_missed: {}, needs_satisfied: {}, remedies_taken: 0, trades_in: 0, trades_out: 0, trades_in_weight: 0, trades_out_weight: 0, room_visits: {} };
        return e;
    };
