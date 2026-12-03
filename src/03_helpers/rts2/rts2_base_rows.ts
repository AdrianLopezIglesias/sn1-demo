import type { entity_manager_definition } from "../../02_engine/entity_manager";
import type { rts2_base_row_type } from "../../01_types/rts2/rts2_base_row";
import { base_home_section_id, mana_colors_in_section } from "./rts2_room_mana";
import { local_player_team_id } from "./rts2_house";

export function rts2_base_rows(manager: entity_manager_definition, team_id?: string | null): rts2_base_row_type[] {
    const tid = team_id === undefined ? local_player_team_id(manager) : team_id;
    const bases = manager.query(["controllable", "location"]);
    const rows: rts2_base_row_type[] = [];
    let owned = 0;
    let neutrals = 0;
    for (const base of bases) {
        const ctrl = base.components.controllable!;
        if (ctrl.conversion) continue;
        if (tid != null && ctrl.owner !== tid) continue;
        const home_id = base_home_section_id(base);
        let name: string;
        if (ctrl.owner == null) {
            neutrals += 1;
            name = `Neutral ${neutrals}`;
        } else {
            owned += 1;
            name = owned === 1 && ctrl.owner === tid ? "Home" : `Base ${owned}`;
        }
        rows.push({
            base_id: base.id,
            name,
            kind: base.components.rts2_socket?.kind ?? "base",
            specialty: base.components.rts2_socket?.specialty ?? null,
            mana_colors: home_id ? mana_colors_in_section(manager, home_id) : [],
        });
    }
    return rows;
}
