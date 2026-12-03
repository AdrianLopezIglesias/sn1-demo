import type { rts2_resource_id_type } from "./rts2_resource_id";

// One line of a worker's wishlist: "I need 1 sun, this urgent".
// urgency: how badly she wants her next unit, read from her knob at what she holds now.
export type share_wish_type = {
    resource_id: rts2_resource_id_type;
    quantity: 1;
    urgency: number;
};

// A listener's signal to an asker: "I can give you 1 of this".
// urgency: the asker's own urgency for it, copied from her wish.
export type share_offer_type = {
    giver_id: number;
    resource_id: rts2_resource_id_type;
    urgency: number;
};

// An accepted offer. Both partners hold the same copy while they are in sharing mode.
export type share_deal_type = {
    giver_id: number;
    receiver_id: number;
    resource_id: rts2_resource_id_type;
    urgency: number;
    meet_x: number;
    meet_y: number;
    // The room they meet in: one on the way between them, about halfway. Each walks until she stands in it.
    // Null when either stands outside every room; then they walk to the meet point and trade once in one room together.
    meet_room_id?: string | null;
    expires_tick: number;
};

// One finished handover, as one partner saw it: on this tick she gave ("out") or received ("in") one unit with this partner.
// priority: what the unit was worth to her at that moment, partner_priority: what it was worth to the partner.
// Read on each side's desire curve right before it moved, like the trade sums on the statistics panel:
// the giver at what she held after giving it, the receiver at what she held before receiving it.
// Older lines lack them.
export type share_ledger_line_type = {
    tick: number;
    partner_id: number;
    resource_id: rts2_resource_id_type;
    side: "in" | "out";
    priority?: number;
    partner_priority?: number;
    // What this handover wrote in her books, signed: + what a unit she got was worth to her, - what a unit she gave cost her.
    entry?: number;
    // Her balance with the partner (got - gave) and her trust in him, right after this handover.
    balance?: number;
    trust?: number;
};

// normal: she wishes, listens and makes offers, and picks goals as usual.
// sharing: she has a deal; she only walks to meet her partner until it ends.
export type share_mode_type = "normal" | "sharing";
