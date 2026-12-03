import type { entity_type } from "../../01_types/entity";
import { desire_knob_hunger } from "./rts2_desire_knobs";
import { is } from "../sn1/is";

// The priority of one unit to her while she holds `held`: her knob's hunger at that amount, or 0 without a knob.
// It is the plain desire curve, the same one her "want q at priority p" rows are drawn from.
export function unit_priority(entity: entity_type, resource_id: string, held: number): number {
    const knobs = entity.components.desire_knobs?.knobs ?? [];
    for (const knob of knobs) {
        if (is(knob.resource_id, "equal_to", resource_id)) {
            return desire_knob_hunger(knob, held);
        }
    }
    return 0;
}

// She received one unit while holding `held_before`: count it, and add what that unit was worth to her then,
// times its trade factor (half for a good she cannot use), so the sums match her trade ledger.
export function count_trade_in(entity: entity_type, resource_id: string, held_before: number, factor: number = 1): void {
    const stats = entity.components.rts2_stats;
    if (!stats) return;
    stats.trades_in = stats.trades_in + 1;
    stats.trades_in_weight = (stats.trades_in_weight ?? 0) + unit_priority(entity, resource_id, held_before) * factor;
}

// She gave one unit while holding `held_before`: count it, and add what losing it was worth to her then, times its trade factor.
export function count_trade_out(entity: entity_type, resource_id: string, held_before: number, factor: number = 1): void {
    const stats = entity.components.rts2_stats;
    if (!stats) return;
    stats.trades_out = stats.trades_out + 1;
    stats.trades_out_weight = (stats.trades_out_weight ?? 0) + unit_priority(entity, resource_id, held_before - 1) * factor;
}
