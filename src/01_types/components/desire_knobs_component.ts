import type { desire_knob_type } from "../rts2/desire_knob";

// The worker's own personality, one knob set per resource.
// It survives identity changes; the identity only says which resources count.
export type desire_knobs_component_type = {
    knobs: desire_knob_type[];
};
