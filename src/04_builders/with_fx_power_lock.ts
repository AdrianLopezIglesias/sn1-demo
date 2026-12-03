import type { entity_type } from "../01_types/entity";
import type { fx_power_lock_component_type } from "../01_types/components/fx_power_lock_component";

export const with_fx_power_lock =
    (fx_power_lock: fx_power_lock_component_type) =>
    (e: entity_type): entity_type => {
        e.components.fx_power_lock = fx_power_lock;
        return e;
    };
