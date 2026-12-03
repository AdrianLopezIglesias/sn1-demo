import { type entity_type } from "../01_types/entity";

export const with_selectionable =
    () =>
    (e: entity_type): entity_type => {
        e.components.selectionable = { can_select: true };
        return e;
    };
