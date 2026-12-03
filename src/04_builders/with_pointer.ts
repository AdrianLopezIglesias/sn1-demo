import { type entity_type } from "../01_types/entity";
import { million_point_range_definition } from "../03_helpers/ranges/million_point_range";

export const with_pointer =
    (x: number, y: number, color: "green" | "red", tick: number) =>
    (e: entity_type): entity_type => {
        e.components.location = {
            x: new million_point_range_definition(x),
            y: new million_point_range_definition(y),
            z: new million_point_range_definition(0),
        };
        e.components.pointer = { color, created_at_tick: tick };
        return e;
    };
