import type { entity_type } from "../01_types/entity";
import type { explore_challenge_component_type } from "../01_types/components/explore_challenge_component";

export const with_explore_challenge =
    (challenge: explore_challenge_component_type) =>
    (e: entity_type): entity_type => {
        e.components.explore_challenge = { ...challenge };
        return e;
    };
