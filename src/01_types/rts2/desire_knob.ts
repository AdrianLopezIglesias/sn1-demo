import type { rts2_resource_id_type } from "./rts2_resource_id";

// The genes of one knob for one worker: how loud the need is, and how she bends the math's amounts.
// too_little_weight multiplies the need window's amount; enough_weight multiplies her banking, the step from too_little to enough.
// A missing weight counts as 1 (the math's amount, unchanged).
export type desire_importance_type = {
    resource_id: rts2_resource_id_type;
    importance: number;
    too_little_weight?: number;
    enough_weight?: number;
};

// How one worker feels about one resource.
// importance: how loud the need is for the last unit before too little. Consumed resources weigh more than crafting materials.
// too_little: what she uses in one need window (upkeeps and the recipes behind them), times her too_little_weight.
// enough: too_little times her banking times her enough_weight, never below too_little. Holding this many or more, the need is silent.
// Below too little, the first unit is worth importance * first_unit_boost, falling along a curve to importance for the last.
// Past too little the worth drops to a share of importance and slides lower until enough (see desire_knob_hunger).
export type desire_knob_type = desire_importance_type & {
    too_little: number;
    enough: number;
};
