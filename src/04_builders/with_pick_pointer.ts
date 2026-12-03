import type { entity_type } from "../01_types/entity";

export const with_pick_pointer =
    (champion_id: string) =>
    (e: entity_type): entity_type => {
        e.components.pick_pointer = { champion_id };
        return e;
    };
