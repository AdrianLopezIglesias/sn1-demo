// Where a worker came from and when.
// born_tick: the tick she was spawned; she has a child every few cycles after it.
// parent_id: her mother, or null for a founder.
// father_id: her father, or null for a founder.
// generation: 0 for founders, parent's generation + 1 for children.
// ancestor_ids: her mother's line, mother first, founder last; empty for a founder.
// child_ids: every child she had as mother or father, oldest first. Kept after the child dies.
export type rts2_lineage_component_type = {
    born_tick: number;
    parent_id: number | null;
    father_id?: number | null;
    generation: number;
    ancestor_ids: number[];
    child_ids?: number[];
};
