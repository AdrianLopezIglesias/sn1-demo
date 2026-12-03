import type { rts2_upkeep_id_type } from "../rts2/rts2_upkeep";

// What happened to a worker over her life, counted as it happens.
// needs_missed: how many times each need came due and she could not pay it.
// needs_satisfied: how many times each need came due and she paid it. Older saves lack it.
// needs_missed_hp: how much hp each need has cost her, over all the times she could not pay it. Older saves lack it.
// remedies_taken: how many remedies she took to heal.
// trades_in: units she received through the market or a neighbour's gift.
// trades_out: units she gave through the market or to a neighbour.
// trades_in_weight / trades_out_weight: the sum of each traded unit's priority to her at the moment it moved.
//   Received: her hunger for it at what she held before. Given: her hunger for it at what she held after.
// room_visits: room section id -> how many times she was seen standing in it (one look every second of game time).
//   Older saves lack it.
export type rts2_stats_component_type = {
    needs_missed: Partial<Record<rts2_upkeep_id_type, number>>;
    needs_satisfied?: Partial<Record<rts2_upkeep_id_type, number>>;
    needs_missed_hp?: Partial<Record<rts2_upkeep_id_type, number>>;
    remedies_taken: number;
    trades_in: number;
    trades_out: number;
    trades_in_weight: number;
    trades_out_weight: number;
    room_visits?: Record<string, number>;
};
