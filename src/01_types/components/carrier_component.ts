export type cargo_type = {
    item_id: string;
    units: number;
};

export type carrier_component_type = {
    max_weight: number;
    cargo: cargo_type[];
};
