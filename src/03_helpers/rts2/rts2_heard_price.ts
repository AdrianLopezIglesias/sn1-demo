import type { entity_type } from "../../01_types/entity";
import { share_market_top_asks } from "../../07_data/identities/share";

// What she has heard a good is worth: the average of the highest asks for it (share_market_top_asks of them),
// the last ask from each worker, counting only workers who need the good themselves (to use it, or for one of their businesses).
// So when the workers who need it most price it high, that is its price.
// A middleman's ask (from a worker who doesn't need it) is left out, so passing goods along never drags the price down.
// Asks older than share_ask_memory_hours are already forgotten (see forget_old_asks in rts2_share).
// Null when she has heard no such ask: as far as she knows, nobody needs it.
// Kept apart from rts2_share so the needs plan can read it without importing the whole sharing protocol.
export function market_price(entity: entity_type, resource_id: string): number | null {
    const prices = heard_user_asks(entity, resource_id);
    if (prices.length === 0) {
        return null;
    }
    prices.sort((left, right) => right - left);
    const top = prices.slice(0, share_market_top_asks);
    return top.reduce((sum, price) => sum + price, 0) / top.length;
}

// The highest ask she has heard for the good from a worker who needs it. Null when she has heard no such ask.
export function highest_heard_price(entity: entity_type, resource_id: string): number | null {
    const prices = heard_user_asks(entity, resource_id);
    return prices.length === 0 ? null : Math.max(...prices);
}

// The last ask she has heard for the good from each worker who needs it, not her own: the asks both prices are read from.
function heard_user_asks(entity: entity_type, resource_id: string): number[] {
    const asks = entity.components.share_state?.heard?.[resource_id];
    if (asks === undefined) return [];
    const prices: number[] = [];
    for (const [asker_id, ask] of Object.entries(asks)) {
        if (Number(asker_id) === entity.id || ask.user === false) continue;
        prices.push(ask.price);
    }
    return prices;
}

// The middle of the asks she has heard for the good, from workers who need it (the mean of the two middle ones for an even count).
// A good she can neither make nor use goes to an ask at or above this (see ask_is_enough):
// an ordinary ask clears it, a lowball one doesn't. Null when she has heard no such ask.
export function median_heard_price(entity: entity_type, resource_id: string): number | null {
    const prices = heard_user_asks(entity, resource_id).sort((left, right) => left - right);
    if (prices.length === 0) return null;
    const middle = Math.floor(prices.length / 2);
    return prices.length % 2 === 1 ? prices[middle]! : (prices[middle - 1]! + prices[middle]!) / 2;
}

// Bumped each time the asks she heard change (hear_asks, forget_old_asks), so whatever is read from them can be kept until then.
const heard_versions = new WeakMap<entity_type, number>();

export function mark_heard_changed(entity: entity_type): void {
    heard_versions.set(entity, (heard_versions.get(entity) ?? 0) + 1);
}

export function heard_version(entity: entity_type): number {
    return heard_versions.get(entity) ?? 0;
}
