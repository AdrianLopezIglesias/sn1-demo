import type { command_handler_type } from "./command_handler";
import type { team_id_type } from "../01_types/components/team_component";
import { spawn_unit } from "../08_spwaners/spawn_unit";
import { rts2_manual_spawn_recipes } from "../07_data/recipes/unit_recipes";
import { base_home_section_id, can_afford_check, pay_room_mana } from "../03_helpers/rts2/rts2_room_mana";
import { get_entity_center } from "../03_helpers/math/geometry";
import { socket_allows_recipe } from "../07_data/sockets/socket_catalog";
import { team_at_unit_cap } from "../03_helpers/rts2/rts2_house";

export type spawn_rts2_manual_unit_command_type = command_handler_type;

export const spawn_rts2_manual_unit_command: spawn_rts2_manual_unit_command_type = {
    execute(manager, rng, tick, payload) {
        const recipe_id = payload?.recipe_id;
        const base_id = payload?.base_id;
        if (typeof recipe_id !== "string") return;
        if (typeof base_id !== "number") return;
        const recipe = rts2_manual_spawn_recipes.find((r) => r.id === recipe_id);
        if (!recipe) return;
        const base = manager.get(base_id);
        if (!base?.components.controllable) return;
        if (!socket_allows_recipe(base.components.rts2_socket?.kind, recipe.id)) return;
        if (base.components.controllable.conversion) return;
        if (!base.components.controllable.owner) return;
        const section_id = base_home_section_id(base);
        if (!section_id) return;

        const team = base.components.controllable!.owner as team_id_type;
        const units = manager.query(["team", "hp"]).filter((u) => u.components.team!.id === team && !u.components.controllable);
        if (team_at_unit_cap(manager, team, units, recipe.identity)) return;

        if (!can_afford_check(manager, section_id, recipe.cost)) return;
        if (!pay_room_mana(manager, section_id, recipe.cost, rng)) return;
        const loc = get_entity_center(base);
        spawn_unit(
            manager,
            rng,
            team,
            loc.x + rng.generate(-24, 24),
            loc.y + rng.generate(-24, 24),
            ["aggressive"],
            recipe.unit_id,
            base.id,
            recipe.preferred_mana,
            recipe.identity,
            { born_tick: tick },
        );
    },
};
