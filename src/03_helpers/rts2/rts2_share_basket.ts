import type { entity_type } from "../../01_types/entity";
import { share_batch_max_units } from "../../07_data/identities/share";
import { craft_claimed_amount } from "./rts2_crafter";
import { held_resource_amount } from "./rts2_desire";
import { ask_is_enough, bottom_line_with, got_lately_from, keep_price, request_price, trust_in, wishlist_for } from "./rts2_share";

// What a meeting between two workers is worth: everything the two could swap once together, both ways,
// summed at what each receiver asks for it. A stack of cheap fruit then pays for the walk like one dear good does.
// It walks each wish down the curves the same way a meeting would (see offer_for and trade_while_both_willing):
// the giver's keep price rises and the asker's ask falls with each unit, and the giver stops at her trust.
// It is an estimate: it reads both wishlists as they stand now, and leaves out what one side's gifts add to the other's trust.
export function basket_worth(left: entity_type, right: entity_type, tick: number, max_units: number = share_batch_max_units): number {
    const room = { units: max_units };
    return one_way_worth(left, right, tick, room) + one_way_worth(right, left, tick, room);
}

function one_way_worth(giver: entity_type, asker: entity_type, tick: number, room: { units: number }): number {
    let budget = bottom_line_with(giver, asker.id) + trust_in(giver, asker.id);
    let worth = 0;
    for (const wish of wishlist_for(asker)) {
        const resource_id = wish.resource_id;
        if (got_lately_from(giver, asker.id, resource_id, tick)) continue;
        const giver_held = held_resource_amount(giver, resource_id);
        const asker_held = held_resource_amount(asker, resource_id);
        const spare = giver_held - craft_claimed_amount(giver, resource_id);
        for (let moved = 0; moved < spare && room.units > 0; moved++) {
            const keep = keep_price(giver, resource_id, giver_held - 1 - moved);
            const ask = request_price(asker, resource_id, asker_held + moved);
            if (!ask_is_enough(giver, resource_id, ask, giver_held - moved)) break;
            if (keep > budget) break;
            budget -= keep;
            worth += ask;
            room.units -= 1;
        }
        if (room.units <= 0) break;
    }
    return worth;
}
