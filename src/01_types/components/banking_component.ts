// How much a worker stocks. A gene: children inherit it.
// At birth her "enough" for every need is multiplied by value, so the knobs show the real number.
export type banking_component_type = {
    value: number;
    // How much she weighs distance when she scores a pick. Also a gene, see distance_weight_range in genetics.ts.
    distance_weight: number;
};
