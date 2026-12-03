import type { entity_type } from "../01_types/entity";
import type { explore_vital_map_type } from "../01_types/explore/explore_vital_color";

export function empty_explore_vital_map(value: number): explore_vital_map_type {
    return {
        red: value,
        green: value,
        yellow: value,
        blue: value,
        purple: value,
    };
}

export const with_explore_vitals =
    (base = 3) =>
    (e: entity_type): entity_type => {
        const current = empty_explore_vital_map(base);
        const base_max = empty_explore_vital_map(base);
        e.components.explore_vitals = { current, base_max };
        return e;
    };
