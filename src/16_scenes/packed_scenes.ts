export const packed_scenes = {} as const;

export type packed_scene_id_type = never;

export function is_packed_scene_id(id: string): id is packed_scene_id_type {
    return false;
}
