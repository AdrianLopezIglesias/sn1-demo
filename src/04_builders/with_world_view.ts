import type { entity_type } from "../01_types/entity";
import type { world_view_type } from "../01_types/worldview/world_view";

const empty_world_view = (): world_view_type => ({
    knowledges: [],
    groups: [],
    actors: [],
});

export const with_world_view =
    (world_view: world_view_type = empty_world_view()) =>
    (e: entity_type): entity_type => {
        e.components.world_view = world_view;
        return e;
    };
