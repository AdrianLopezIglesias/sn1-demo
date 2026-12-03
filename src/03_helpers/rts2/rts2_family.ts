import type { entity_manager_definition } from "../../02_engine/entity_manager";
import type { entity_type } from "../../01_types/entity";
import { unit_is_dead } from "../hp/unit_is_dead";

export type rts2_relative_type = { unit_id: number; alive: boolean };

export type rts2_family_type = {
    lineage: rts2_relative_type[];
    offspring: rts2_relative_type[];
};

function relative(manager: entity_manager_definition, unit_id: number): rts2_relative_type {
    const ent = manager.get(unit_id);
    return { unit_id, alive: ent != null && !unit_is_dead(ent) };
}

// A worker's family: her lineage is her mother then her father; her offspring are her direct children.
// Children come from the ids she wrote down at each birth, plus any living worker that names her
// as a parent (older saves never wrote the ids down).
export function rts2_family(manager: entity_manager_definition, unit: entity_type): rts2_family_type {
    const line = unit.components.rts2_lineage;
    const lineage: rts2_relative_type[] = [];
    if (line?.parent_id != null) lineage.push(relative(manager, line.parent_id));
    if (line?.father_id != null) lineage.push(relative(manager, line.father_id));

    const child_ids = new Set<number>(line?.child_ids ?? []);
    for (const other of manager.query(["rts2_lineage"])) {
        const other_line = other.components.rts2_lineage!;
        if (other_line.parent_id === unit.id || other_line.father_id === unit.id) child_ids.add(other.id);
    }
    const offspring = [...child_ids].sort((a, b) => a - b).map((id) => relative(manager, id));
    return { lineage, offspring };
}
