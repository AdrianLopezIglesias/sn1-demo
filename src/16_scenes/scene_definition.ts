import type { entity_manager_definition } from "../02_engine/entity_manager";
import type { system_entry_type, system_group_id_type } from "../02_engine/system_registry";
import type { packed_scene_id_type } from "./packed_scenes";
import type { game_mode_type } from "../02_engine/game_mode";

/** Runtime scene ids: legacy game_mode_type plus packed scene folders. */
export type scene_id_type = game_mode_type | packed_scene_id_type;

/**
 * Declarative scene: which system groups run, and which default state file to load.
 * Packed scenes also carry spawn, skip_map, extra_systems, and config.
 * State files live under public/scenes/states/ as "{scene_id}.{state_id}.json".
 */
export type scene_definition_type = {
    id: scene_id_type;
    title: string;
    system_groups: system_group_id_type[];
    extra_systems?: system_entry_type[];
    default_state_id: string;
    skip_map?: boolean;
    spawn_world?: (manager: entity_manager_definition, canvas: HTMLCanvasElement) => void;
    config?: object;
};
