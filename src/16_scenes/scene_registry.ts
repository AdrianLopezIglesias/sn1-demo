import { mode_system_groups } from "../02_engine/system_registry";
import type { scene_definition_type, scene_id_type } from "./scene_definition";

export const scene_registry: Record<scene_id_type, scene_definition_type> = {
    rts2: {
        id: "rts2",
        title: "RTS 2",
        system_groups: mode_system_groups.rts2,
        default_state_id: "default",
    },
};

export function list_scene_ids(): scene_id_type[] {
    return Object.keys(scene_registry) as scene_id_type[];
}

export function get_scene_definition(id: string): scene_definition_type | undefined {
    return scene_registry[id as scene_id_type];
}
