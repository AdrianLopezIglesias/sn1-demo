import { pipe } from "remeda";
import type { command_handler_type } from "./command_handler";
import type { entity_manager_definition } from "../02_engine/entity_manager";
import { with_location } from "../04_builders/with_location";
import { with_action } from "../04_builders/with_action";

export const spawn_projectile_command: command_handler_type = {
    execute(manager: entity_manager_definition, _rng, _tick, payload) {
        if (!payload) return;

        pipe(
            manager.spawn(),
            with_location(payload.x as number, payload.y as number, 0),
            with_action({
                type: "travel",
                direction: { x: payload.dir_x as number, y: payload.dir_y as number },
                distance_left: 500,
                speed: 25,
                damage: payload.damage as number,
                source_team_id: payload.team_id as string,
            }),
        );
    },
};
