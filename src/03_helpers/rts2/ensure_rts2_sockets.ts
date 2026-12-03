import type { entity_manager_definition } from "../../02_engine/entity_manager";
import { board_game_mana_colors } from "../boardgame/mana_colors";
import { base_home_section_id } from "./rts2_room_mana";
import type { rts2_socket_kind_type } from "../../01_types/rts2/rts2_socket";
import { sim_config } from "../../../sim_config";
import { unit_identity } from "./rts2_duty";
import type { rts2_resource_id_type } from "../../01_types/rts2/rts2_resource_id";

export function ensure_rts2_sockets(manager: entity_manager_definition): void {
    const neighbor_count = new Map<string, number>();
    for (const ent of manager.query(["board_game_section"])) {
        const section = ent.components.board_game_section!;
        if (section.kind !== "chamber") continue;
        neighbor_count.set(section.section_id, section.neighbor_section_ids.length);
    }

    for (const base of manager.query(["controllable", "location"])) {
        if (base.components.rts2_socket) continue;
        const owner = base.components.controllable!.owner;
        const home_id = base_home_section_id(base);
        const degree = home_id ? (neighbor_count.get(home_id) ?? 3) : 3;
        let kind: rts2_socket_kind_type;
        let specialty = null as (typeof board_game_mana_colors)[number] | null;
        if (owner != null) {
            kind = "base";
        } else if (degree <= 2) {
            kind = "choke";
        } else if (base.id % 3 === 0) {
            kind = "spawner";
            specialty = board_game_mana_colors[base.id % board_game_mana_colors.length] ?? null;
        } else {
            kind = "vault";
        }
        base.components.rts2_socket = { kind, specialty };
    }

    const diet_table = sim_config.rts2.consume;
    for (const unit of manager.query(["mana", "team"])) {
        if (unit.components.controllable) continue;
        const bag = unit.components.mana!;
        const identity = unit_identity(unit) ?? "civilian";
        const diet = diet_table[identity];
        if (!diet) continue;
        let hungry = false;
        for (const [id, need] of Object.entries(diet)) {
            if ((bag[id as rts2_resource_id_type] ?? 0) < (need as number)) {
                hungry = true;
                break;
            }
        }
        if (!hungry) continue;
        for (const [id, need] of Object.entries(diet)) {
            const n = need as number;
            bag[id as rts2_resource_id_type] = Math.min(bag.maximum, n * 10);
        }
    }
}
