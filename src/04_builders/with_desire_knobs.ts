import type { entity_type } from "../01_types/entity";
import type { desire_knob_type } from "../01_types/rts2/desire_knob";

export const with_desire_knobs =
    (knobs: readonly desire_knob_type[]) =>
    (e: entity_type): entity_type => {
        e.components.desire_knobs = {
            knobs: knobs.map((knob) => ({ ...knob })),
        };
        return e;
    };
