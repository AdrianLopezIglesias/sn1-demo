import type { entity_type } from "../01_types/entity";
import type { explore_feature_kind_type } from "../01_types/components/explore_feature_component";

export const with_explore_feature =
    (kind: explore_feature_kind_type, section_id: string, radius = 16) =>
    (e: entity_type): entity_type => {
        e.components.explore_feature = { kind, section_id, radius };
        return e;
    };
