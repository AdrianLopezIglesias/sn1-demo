import { type team_id_type } from "./team_component";
import type { rts2_director_profile_id_type } from "../rts2/rts2_director";
import type { rts2_resource_id_type } from "../rts2/rts2_resource_id";

export type player_component_type = {
    team_id: team_id_type;
    color: string;
    director_profile?: rts2_director_profile_id_type;
    resource_wants: Record<rts2_resource_id_type, number> | null;
};
