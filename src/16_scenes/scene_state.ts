import type { scene_id_type } from "./scene_definition";

/**
 * Serializable scene bag. Keep this plain JSON-friendly.
 * World entities are NOT fully serialized yet — data is a free-form slot
 * for scene-specific bootstrap (future: gems layout, seed overrides, etc.).
 */
export type scene_state_file_type = {
    version: 1;
    scene_id: scene_id_type;
    /** Optional rng_definition seed override for this state. */
    seed?: number;
    /** Free-form scene data (layout, flags, checkpoints). */
    data: Record<string, unknown>;
};

export function create_default_scene_state(scene_id: scene_id_type, seed?: number): scene_state_file_type {
    return {
        version: 1,
        scene_id,
        seed,
        data: {},
    };
}

export function is_scene_state_file(value: unknown): value is scene_state_file_type {
    if (!value || typeof value !== "object") return false;
    const v = value as Record<string, unknown>;
    return v.version === 1 && typeof v.scene_id === "string" && typeof v.data === "object" && v.data !== null;
}
