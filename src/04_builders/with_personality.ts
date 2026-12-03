import { type entity_type } from "../01_types/entity";
import { type personality_type } from "../01_types/components/personality_component";

export const with_personality =
    (traits: personality_type[] = ["explorer"]) =>
    (e: entity_type): entity_type => {
        e.components.personality = { traits: new Set(traits) };
        return e;
    };
