import { million_point_range_definition } from "../03_helpers/ranges/million_point_range";
import { type entity_type } from "../01_types/entity";

export const with_location =
    (x: number, y: number, z: number) =>
    (e: entity_type): entity_type => {
        e.components.location = {
            x: new million_point_range_definition(x),
            y: new million_point_range_definition(y),
            z: new million_point_range_definition(z),
        };
        return e;
    };
