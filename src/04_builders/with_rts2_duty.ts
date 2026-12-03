import type { entity_type } from "../01_types/entity";
import type { identity_id_type, job_type, role_id_type } from "../01_types/rts2/rts2_duty";

export const with_rts2_duty =
    (identity: identity_id_type, roles: role_id_type[], job: job_type | null) =>
    (e: entity_type): entity_type => {
        e.components.rts2_duty = {
            identity,
            roles: [...roles],
            job: job ? { ...job } : null,
        };
        return e;
    };
