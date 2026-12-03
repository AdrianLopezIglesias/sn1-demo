// src/01_types/components/camera_component_type.ts
export type camera_component_type = {
    x: number;
    y: number;
    speed: number;
    zoom: number;
    /** Entity the camera keeps centred on; cleared by panning or deselecting. */
    follow_id?: number | null;
};
