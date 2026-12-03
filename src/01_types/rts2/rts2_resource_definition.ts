import type { rts2_resource_id_type, rts2_resource_tier_type } from "./rts2_resource_id";

export type rts2_resource_definition_type = {
    resource_id: rts2_resource_id_type;
    name: string;
    // Where it sits among resources of the same tier, smallest first (lists put higher tiers first, then this).
    // Spaced by 10 so a new resource can slot in between without renumbering.
    sort: number;
    tier: rts2_resource_tier_type;
    icon: string;
    fill_color: string;
};
