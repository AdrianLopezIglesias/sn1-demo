import type { identity_id_type, job_type, role_id_type } from "../rts2/rts2_duty";

export type rts2_duty_component_type = {
    identity: identity_id_type;
    roles: role_id_type[];
    job: job_type | null;
};
