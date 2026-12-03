import type { entity_type } from "../01_types/entity";
import type { hand_card_component_type } from "../01_types/components/hand_card_component";

export const with_hand_card =
    (card: hand_card_component_type) =>
    (e: entity_type): entity_type => {
        e.components.hand_card = card;
        return e;
    };
