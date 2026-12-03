import type { mate_deal_type, mate_mode_type, mate_offer_type } from "../rts2/mate";

// A worker's side of the mating handshake.
// offers: males who signalled her this round (females only); she accepts at most one.
// deal: the accepted offer while she is mating, null otherwise.
// last_mated_tick: when she last had a child, null when she never has.
// children: how many children she has had, as mother or father.
export type mate_state_component_type = {
    mode: mate_mode_type;
    offers: mate_offer_type[];
    deal: mate_deal_type | null;
    last_mated_tick: number | null;
    children: number;
};
