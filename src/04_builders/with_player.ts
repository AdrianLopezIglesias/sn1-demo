import { type entity_type } from "../01_types/entity";
import { type team_id_type } from "../01_types/components/team_component";
import type { rts2_director_profile_id_type } from "../01_types/rts2/rts2_director";
import { empty_rts2_resource_weights } from "../07_data/resources/resource_catalog";
import { sim_config } from "../../sim_config";

export const with_player =
    (team_id: team_id_type, color: string, director_profile?: rts2_director_profile_id_type) =>
    (e: entity_type): entity_type => {
        e.components.player = {
            team_id,
            color,
            director_profile: director_profile ?? sim_config.rts2.director_profile,
            resource_wants: empty_rts2_resource_weights(),
        };
        e.components.player_selection = {
            selected_entities: [],
            available_modes: [],
            active_mode: null,
            valid_hover: false,
            selection_box: { active: false, start_x: 0, start_y: 0, current_x: 0, current_y: 0 },
        };
        return e;
    };
