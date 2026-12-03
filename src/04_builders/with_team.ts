import { type entity_type } from "../01_types/entity";
import { type team_id_type } from "../01_types/components/team_component";

export const with_team =
    (id: team_id_type, unit_id?: string) =>
    (e: entity_type): entity_type => {
        e.components.team = { id, unit_id };
        return e;
    };
