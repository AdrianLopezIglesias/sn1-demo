import type { rng_definition } from "../../02_engine/rng";
import type { rts2_resource_id_type } from "../../01_types/rts2/rts2_resource_id";
import { empty_rts2_resource_weights, rts2_resources_of_tier } from "../../07_data/resources/resource_catalog";

export function assign_room_spawn(rng: rng_definition): Record<rts2_resource_id_type, number> {
    const weights = empty_rts2_resource_weights();
    const stuff = rts2_resources_of_tier("stuff");
    const primary = stuff[rng.generate_int(0, stuff.length - 1)];
    if (!primary) return weights;
    weights[primary] = rng.generate_int(4, 8);
    if (rng.generate_int(0, 1) === 1) {
        const rest = stuff.filter((id) => id !== primary);
        const secondary = rest[rng.generate_int(0, rest.length - 1)];
        if (secondary) weights[secondary] = rng.generate_int(1, 3);
    }
    return weights;
}
