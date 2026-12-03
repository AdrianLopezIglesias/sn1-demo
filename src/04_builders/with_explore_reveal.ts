import type { entity_type } from "../01_types/entity";
import type { explore_reveal_state_type } from "../01_types/components/explore_reveal_component";

export const with_explore_reveal =
    (state: explore_reveal_state_type = "blackmask") =>
    (e: entity_type): entity_type => {
        e.components.explore_reveal = { state };
        return e;
    };
