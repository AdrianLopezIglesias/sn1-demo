import { rts2_scene_config, type rts2_scene_config_type } from "./rts2_scene_config";

export type scene_config_map_type = {
    rts2: rts2_scene_config_type;
};

export const scene_configs: scene_config_map_type = {
    rts2: rts2_scene_config,
};

export function scene_config_for<K extends keyof scene_config_map_type>(id: K): scene_config_map_type[K] {
    return scene_configs[id];
}
