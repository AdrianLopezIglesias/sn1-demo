import type { command_handler_type } from "./command_handler";
import type { entity_manager_definition } from "../02_engine/entity_manager";
import { spawn_unit } from "../08_spwaners/spawn_unit";
import type { team_id_type } from "../01_types/components/team_component";
import type { personality_type } from "../01_types/components/personality_component";
import type { board_game_mana_color_type } from "../01_types/boardgame/board_game_combat_types";
import type { identity_id_type } from "../01_types/rts2/rts2_duty";

function rts2_identity_for(unit_id: string): identity_id_type {
    if (unit_id === "tank") return "tank";
    if (unit_id === "soldier") return "soldier";
    return "civilian";
}

export const spawn_unit_command: command_handler_type = {
    execute(manager: entity_manager_definition, rng, _tick, payload) {
        if (!payload) return;

        let unit_id = (payload.unit_id as string) || "basic";
        const traits: personality_type[] = unit_id === "healer" ? ["healer"] : ["aggressive"];

        const leader_chance = unit_id === "tank" ? 50 : 5;
        if (rng.generate_int(1, 100) <= leader_chance) {
            //traits.push("leader");
        }

        const base_id = typeof payload.base_id === "number" ? payload.base_id : undefined;

        const is_rts2 = manager.query(["rts2_dock"]).length > 0;
        if (is_rts2 && unit_id === "basic") unit_id = "civilian";

        spawn_unit(
            manager,
            rng,
            payload.team_id as team_id_type,
            payload.x as number,
            payload.y as number,
            traits,
            unit_id,
            base_id,
            typeof payload.preferred_mana === "string" ? (payload.preferred_mana as board_game_mana_color_type) : undefined,
            is_rts2 ? rts2_identity_for(unit_id) : undefined,
        );
    },
};
