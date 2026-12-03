import type { entity_type } from "../01_types/entity";
import type { isovist_generator_definition } from "../03_helpers/map/isovist_generator";

export const with_isovist =
    (generator: isovist_generator_definition) =>
    (e: entity_type): entity_type => {
        e.components.isovist = { generator };
        return e;
    };
