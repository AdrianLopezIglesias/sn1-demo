import type { team_id_type } from "./team_component";
import type { thousand_point_range_definition } from "../../03_helpers/ranges/thousand_point_range";

export type controllable_component_type = {
    owner: team_id_type | null;
    conversion: {
        to_team: team_id_type;
        progress: thousand_point_range_definition;
    } | null;
    conversion_range: number;
};
