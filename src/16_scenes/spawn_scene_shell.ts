import { pipe } from "remeda";
import type { entity_manager_definition } from "../02_engine/entity_manager";
import { input_manager_definition } from "../02_engine/input_manager";
import type { team_id_type } from "../01_types/components/team_component";
import { with_game_state } from "../04_builders/with_game_state";
import { with_player } from "../04_builders/with_player";
import { with_keyboard_input } from "../04_builders/with_keyboard_input";
import { with_camera } from "../04_builders/with_camera";
import { with_command_queue } from "../10_draw/with_command_queue";
import { with_event_queue } from "../04_builders/with_event_queue";

export function spawn_scene_shell(manager: entity_manager_definition, canvas: HTMLCanvasElement, title: string): void {
    document.title = title;
    pipe(manager.spawn(), with_game_state("in-progress"));
    const player_ent = manager.spawn();
    with_player("p1" as team_id_type, "#a5a5ffff")(player_ent);
    with_keyboard_input()(player_ent);
    with_camera(0, 0, 15, 1)(player_ent);
    if (player_ent.components.keyboard_input) {
        new input_manager_definition(player_ent.components.keyboard_input, canvas);
    }
    pipe(manager.spawn(), with_command_queue());
    pipe(manager.spawn(), with_event_queue());
}
