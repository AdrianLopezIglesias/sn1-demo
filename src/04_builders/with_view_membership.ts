import type { entity_type } from "../01_types/entity";

export const with_view_membership =
    (view_id: number) =>
    (e: entity_type): entity_type => {
        e.components.view_membership = { view_id };
        return e;
    };
