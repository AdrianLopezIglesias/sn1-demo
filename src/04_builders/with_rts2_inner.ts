import type { entity_type } from "../01_types/entity";
import type { rts2_inner_resolver_id_type } from "../01_types/rts2/rts2_inner";

export const with_rts2_inner =
    (resolvers: readonly rts2_inner_resolver_id_type[]) =>
    (e: entity_type): entity_type => {
        e.components.rts2_inner = { resolvers: [...resolvers] };
        return e;
    };
