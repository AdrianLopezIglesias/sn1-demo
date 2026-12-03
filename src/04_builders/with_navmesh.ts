import type { entity_type } from "../01_types/entity";
import type { nav_mesh_generator_definition } from "../03_helpers/map/nav_mesh_generator";

export const with_nav_mesh =
    (generator: nav_mesh_generator_definition) =>
    (e: entity_type): entity_type => {
        e.components.nav_mesh = { generator };
        return e;
    };
