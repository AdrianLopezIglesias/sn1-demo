import type { entity_type } from "../01_types/entity";

export const with_rts2_base_regions =
    (home_section_id: string, area_room_ids: string[]) =>
    (e: entity_type): entity_type => {
        const rooms = [...area_room_ids];
        e.components.rts2_base_regions = {
            home_section_id,
            regions: [{ seed_id: home_section_id, room_ids: rooms }],
            area_room_ids: rooms,
        };
        return e;
    };
