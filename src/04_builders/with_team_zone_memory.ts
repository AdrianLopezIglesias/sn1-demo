import { type entity_type } from "../01_types/entity";

export const with_team_zone_memory =
    () =>
    (e: entity_type): entity_type => {
        e.components.team_zone_memory = { zones: new Map() };
        return e;
    };
