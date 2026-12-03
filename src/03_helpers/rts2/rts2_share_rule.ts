import { is } from "../sn1/is";
import { share_weight } from "./rts2_share_score";

export { share_weight };

// What the rule looks at for one resource.
// requester_urgency: how badly the asker wants her next unit.
// listener_urgency: how badly the listener would miss the unit she gives away.
// listener_generosity: the listener's gene, from 0 to 1.
// listener_trust: the listener's trust in the asker over the trust maximum, from 0 to 1.
// giving_cost_floor: the least the unit costs her to give, from its worth (see share_giving_cost).
export type share_rule_input_type = {
    requester_urgency: number;
    listener_urgency: number;
    listener_generosity: number;
    listener_trust: number;
    giving_cost_floor: number;
};

export type share_rule_result_type = {
    share: boolean;
};

// The one place that decides whether a listener offers one unit to an asker.
// The asker's urgency, weighed by half the listener's generosity plus half her trust in the asker,
// must beat the listener's own, which never counts as less than the giving cost floor.
// The weight never goes above 1, so a gift can never be handed straight back (see share_trust_range).
export function share_rule(input: share_rule_input_type): share_rule_result_type {
    const weighed_request = input.requester_urgency * share_weight(input.listener_generosity, input.listener_trust);
    const giving_cost = Math.max(input.listener_urgency, input.giving_cost_floor);
    const share = is(weighed_request, "larger_than", giving_cost);
    return { share };
}
