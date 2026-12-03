declare const rts2_inner_resolver_id_brand: unique symbol;

export type rts2_inner_resolver_id_type = ("metabolic:self_harvest" | "stock:drop_on_base" | "explore:rooms" | "gathering:base") & {
    readonly [rts2_inner_resolver_id_brand]: void;
};

export const rts2_inner_resolver_ids = {
    metabolic_self_harvest: "metabolic:self_harvest" as rts2_inner_resolver_id_type,
    stock_drop_on_base: "stock:drop_on_base" as rts2_inner_resolver_id_type,
    explore_rooms: "explore:rooms" as rts2_inner_resolver_id_type,
    gathering_base: "gathering:base" as rts2_inner_resolver_id_type,
} as const;
