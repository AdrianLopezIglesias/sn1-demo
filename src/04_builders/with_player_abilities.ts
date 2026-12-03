import type { entity_type } from "../01_types/entity";

export const with_player_abilities =
    (ballistic_ready_at: number = 0) =>
    (e: entity_type): entity_type => {
        e.components.player_abilities = {
            selected: "ballistic",
            ballistic_ready_at,
        };
        return e;
    };
