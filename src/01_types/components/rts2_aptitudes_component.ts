import type { rts2_aptitude_values_type } from "../rts2/rts2_aptitude";

// Her inner traits, each from 0 to 1. A gene: children inherit them. They never change during her life.
export type rts2_aptitudes_component_type = {
    values: rts2_aptitude_values_type;
};
