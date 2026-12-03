import type { entity_type } from "../01_types/entity";
import type { team_id_type } from "../01_types/components/team_component";

export const with_controllable =
    (owner: team_id_type | null, range: number) =>
    (e: entity_type): entity_type => {
        e.components.controllable = {
            owner,
            conversion: null,
            conversion_range: range,
        };
        return e;
    };
