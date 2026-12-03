import { pipe } from "remeda";
import type { entity_manager_definition } from "../02_engine/entity_manager";
import type { rng_definition } from "../02_engine/rng";
import type { entity_type } from "../01_types/entity";
import type { team_id_type } from "../01_types/components/team_component";
import { with_first_person } from "../04_builders/with_first_person";
import { get_entity_center } from "../03_helpers/math/geometry";
import { local_player_team_id } from "../03_helpers/rts2/rts2_house";
import { find_nav_grid } from "../03_helpers/first_person/first_person";
import { standard_worker_body } from "../07_data/identities/genetics";
import { spawn_unit } from "./spawn_unit";
import { sim_config } from "../../sim_config";

// The hero is a normal worker of the player's team, born like a founder in the home room: a bag with the usual
// starting goods, skills, needs, trades and family. She lives as an NPC whenever the player is not inside her.
//
// She is spawned the first time the player presses F, never while the map is built,
// so the ids and dice rolls of a seeded world stay exactly what they are without her.
export function spawn_hero(manager: entity_manager_definition, rng: rng_definition): entity_type {
    const team_id = local_player_team_id(manager) as team_id_type;
    const home = manager
        .query(["controllable", "rts2_base_home", "location"])
        .find((base) => base.components.controllable!.owner === team_id);
    const point = home ? get_entity_center(home) : { x: sim_config.map_width / 2, y: sim_config.map_height / 2 };
    const start = find_nav_grid(manager)?.nearest_walkable(point.x, point.y) ?? point;
    const hero = spawn_unit(manager, rng, team_id, start.x, start.y, ["aggressive"], "civilian", home?.id, undefined, "civilian", {
        sex: "female",
        body: { ...standard_worker_body },
    });
    return pipe(hero, with_first_person(0));
}
