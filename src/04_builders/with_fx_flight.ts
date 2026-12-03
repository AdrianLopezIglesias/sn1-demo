import type { entity_type } from "../01_types/entity";
import type { fx_flight_component_type } from "../01_types/components/fx_flight_component";

export const with_fx_flight =
    (fx_flight: fx_flight_component_type) =>
    (e: entity_type): entity_type => {
        e.components.fx_flight = fx_flight;
        return e;
    };
