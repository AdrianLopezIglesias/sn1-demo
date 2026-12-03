import type { entity_type } from "../../01_types/entity";
import type { entity_manager_definition } from "../../02_engine/entity_manager";
import type { rts2_resource_id_type } from "../../01_types/rts2/rts2_resource_id";
import { share_middleman_stack, trade_pick_priority_factor } from "../../07_data/identities/share";
import { get_rts2_skill } from "../../07_data/skills/skill_catalog";
import { crafter_skill_ids } from "./rts2_crafter";
import { held_resource_amount } from "./rts2_desire";
import { market_price } from "./rts2_heard_price";
import { can_use, needs_for_work } from "./rts2_trade_usefulness";
import { unit_is_dead } from "../hp/unit_is_dead";
import { hears_share_signal } from "./rts2_sight";

// What she would pick to give away: every good the teammates she can hear are asking for.
// She hears a teammate the same way sharing does: same team, standing in the same room as her.
// Only askers who need the good (to use it, or for a business) count: a middleman's wish is not a reason to stock up for her.
// resource_id: the wished good. askers: how many of them wish for it. urgency: the most urgent of their wishes.
// quantity: what she wants to hold of it: her own minimum (too little) plus one per asker, so she keeps her share.
// priority: the most urgent wish times trade_pick_priority_factor.
export type trade_want_type = {
    resource_id: rts2_resource_id_type;
    askers: number;
    urgency: number;
    quantity: number;
    priority: number;
};

export function heard_trade_wants(manager: entity_manager_definition, worker: entity_type): trade_want_type[] {
    const team_id = worker.components.team?.id;
    if (team_id === undefined || worker.components.share_state === undefined) return [];
    const heard = new Map<rts2_resource_id_type, { askers: number; urgency: number }>();
    for (const other of manager.query(["share_state", "location", "team"])) {
        if (other.id === worker.id || unit_is_dead(other)) continue;
        if (other.components.team?.id !== team_id) continue;
        if (!hears_share_signal(manager, worker, other)) continue;
        for (const wish of other.components.share_state!.wishes) {
            if (!needs_for_work(other, wish.resource_id)) continue;
            const entry = heard.get(wish.resource_id) ?? { askers: 0, urgency: 0 };
            entry.askers += 1;
            entry.urgency = Math.max(entry.urgency, wish.urgency);
            heard.set(wish.resource_id, entry);
        }
    }
    const knobs = worker.components.desire_knobs?.knobs ?? [];
    const wants: trade_want_type[] = [];
    for (const [resource_id, { askers, urgency }] of heard) {
        if (urgency <= 0) continue;
        // A good she doesn't use is picked by what she remembers instead (see middleman_wants), wherever she is.
        if (!can_use(worker, resource_id)) continue;
        const too_little = knobs.find((knob) => knob.resource_id === resource_id)?.too_little ?? 0;
        wants.push({ resource_id, askers, urgency, quantity: too_little + askers, priority: urgency * trade_pick_priority_factor });
    }
    return wants;
}

// What she picks as a middleman: every good she doesn't use that she has heard users ask for,
// at the full price she has heard it is worth (she sells it at share_middleman_sell_share of that),
// up to share_middleman_stack in her bag. A good one of her recipes makes is left out: she makes it, she doesn't gather it.
export function middleman_wants(worker: entity_type): trade_want_type[] {
    const wants: trade_want_type[] = [];
    const made = new Set(crafter_skill_ids(worker).map((skill_id) => get_rts2_skill(skill_id)?.recipe.output.resource_id));
    for (const knob of worker.components.desire_knobs?.knobs ?? []) {
        const resource_id = knob.resource_id;
        // A good she needs for her own business is wanted by her needs plan instead.
        if (needs_for_work(worker, resource_id) || made.has(resource_id)) continue;
        if (held_resource_amount(worker, resource_id) >= share_middleman_stack) continue;
        const heard = market_price(worker, resource_id);
        if (heard === null || heard <= 0) continue;
        wants.push({ resource_id, askers: 0, urgency: heard, quantity: share_middleman_stack, priority: heard });
    }
    return wants;
}
