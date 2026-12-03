export type rts2_base_region_type = {
    seed_id: string;
    room_ids: string[];
};

export type rts2_base_regions_component_type = {
    home_section_id: string;
    regions: rts2_base_region_type[];
    area_room_ids: string[];
};
