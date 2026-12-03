import type { entity_type } from "../01_types/entity";
import type { rts2_lineage_component_type } from "../01_types/components/rts2_lineage_component";

export const with_rts2_lineage =
    (lineage: rts2_lineage_component_type) =>
    (e: entity_type): entity_type => {
        e.components.rts2_lineage = { ...lineage, ancestor_ids: [...lineage.ancestor_ids] };
        return e;
    };
