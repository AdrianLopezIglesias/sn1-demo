export type sprite_animation_def_type = {
    /** Frame indices into the sheet frame list / grid. */
    frames: number[];
    /** Frames per second. */
    fps: number;
    /** Default true. */
    loop?: boolean;
};

export type sprite_frame_rect_type = {
    id?: string;
    x: number;
    y: number;
    w: number;
    h: number;
};

export type sprite_sheet_def_type = {
    /** Asset registry image id. */
    asset_id: string;
    /**
     * Atlas mode: explicit source rects (preferred for irregular sheets).
     * Frame index in animations maps into this array.
     */
    frames?: sprite_frame_rect_type[];
    /**
     * Grid mode (uniform cells). Used when `frames` is omitted.
     */
    frame_width?: number;
    frame_height?: number;
    columns?: number;
    frame_count?: number;
    animations: Record<string, sprite_animation_def_type>;
};

/**
 * Sheet definitions (metadata only). Pixels live in the asset registry.
 */
export const sprite_catalog: Record<string, sprite_sheet_def_type> = {
    /** Full hero image as a 1-frame sheet. */
    hero_still: {
        asset_id: "hero",
        frames: [{ id: "full", x: 0, y: 0, w: 343, h: 361 }],
        animations: {
            idle: { frames: [0], fps: 1, loop: true },
        },
    },

    /** Procedural 4-frame pulse orb (registered at boot). */
    demo_pulse: {
        asset_id: "demo_pulse",
        frame_width: 32,
        frame_height: 32,
        columns: 4,
        frame_count: 4,
        animations: {
            idle: { frames: [0, 1, 2, 3, 2, 1], fps: 10, loop: true },
        },
    },

    /**
     * sprite_01.png character sheet (irregular atlas).
     * Idle: top standing strip (~10 frames), measured via alpha bounds.
     */
    sprite_01_amazon: {
        asset_id: "sprite_01",
        frames: [
            { id: "idle_0", x: 12, y: 66, w: 63, h: 55 },
            { id: "idle_1", x: 68, y: 66, w: 63, h: 55 },
            { id: "idle_2", x: 122, y: 68, w: 63, h: 55 },
            { id: "idle_3", x: 176, y: 68, w: 63, h: 55 },
            { id: "idle_4", x: 232, y: 68, w: 63, h: 55 },
            { id: "idle_5", x: 289, y: 68, w: 63, h: 55 },
            { id: "idle_6", x: 346, y: 68, w: 63, h: 55 },
            { id: "idle_7", x: 405, y: 68, w: 63, h: 55 },
            { id: "idle_8", x: 466, y: 66, w: 63, h: 55 },
            { id: "idle_9", x: 526, y: 66, w: 63, h: 55 },
        ],
        animations: {
            idle: {
                frames: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 8, 7, 6, 5, 4, 3, 2, 1],
                fps: 8,
                loop: true,
            },
        },
    },

    /**
     * Explosion / VFX clips from the EFFECTS half of sprite_01.png.
     * Rects measured from red-channel connected components.
     */
    sprite_01_explosions: {
        asset_id: "sprite_01",
        frames: [
            // small red cloud burst (row-ish left cluster)
            { id: "burst_a0", x: 24, y: 1327, w: 84, h: 49 },
            { id: "burst_a1", x: 128, y: 1327, w: 80, h: 49 },
            { id: "burst_a2", x: 227, y: 1325, w: 74, h: 52 },
            { id: "burst_a3", x: 24, y: 1396, w: 88, h: 49 },
            { id: "burst_a4", x: 145, y: 1395, w: 74, h: 50 },
            { id: "burst_a5", x: 24, y: 1463, w: 91, h: 50 },
            { id: "burst_a6", x: 135, y: 1463, w: 91, h: 50 },
            // mid burst puffs
            { id: "burst_b0", x: 358, y: 1490, w: 78, h: 52 },
            { id: "burst_b1", x: 482, y: 1513, w: 87, h: 49 },
            { id: "burst_b2", x: 587, y: 1512, w: 70, h: 51 },
            { id: "burst_b3", x: 176, y: 1546, w: 74, h: 50 },
            // large fireballs / spirals
            { id: "boom_0", x: 478, y: 1578, w: 124, h: 125 },
            { id: "boom_1", x: 802, y: 1609, w: 103, h: 101 },
            { id: "boom_2", x: 918, y: 1623, w: 83, h: 81 },
            { id: "boom_3", x: 66, y: 1722, w: 100, h: 118 },
            { id: "boom_4", x: 370, y: 1878, w: 153, h: 150 },
            { id: "boom_5", x: 206, y: 1910, w: 103, h: 111 },
        ],
        animations: {
            /** Compact red cloud pop */
            burst_small: {
                frames: [0, 1, 2, 3, 4, 5, 6],
                fps: 14,
                loop: false,
            },
            /** Alternate mid puffs */
            burst_mid: {
                frames: [7, 8, 9, 10, 6],
                fps: 12,
                loop: false,
            },
            /** Large boom: boom_1, boom_2, boom_4, played twice */
            burst_large: {
                frames: [12, 13, 15, 12, 13, 15],
                fps: 10,
                loop: false,
            },
            /** Looping showcase of boom_1, boom_2, boom_4 */
            burst_large_loop: {
                frames: [12, 13, 15, 12, 13, 15],
                fps: 10,
                loop: true,
            },
        },
    },
};

export function get_sprite_sheet(sheet_id: string): sprite_sheet_def_type | undefined {
    return sprite_catalog[sheet_id];
}

export function get_sprite_frame_count(sheet: sprite_sheet_def_type): number {
    if (sheet.frames && sheet.frames.length > 0) return sheet.frames.length;
    return Math.max(1, sheet.frame_count ?? sheet.columns ?? 1);
}

/** Source rect in sheet pixels for a frame index. */
export function get_sprite_frame_rect(
    sheet: sprite_sheet_def_type,
    frame_index: number,
): { sx: number; sy: number; sw: number; sh: number } {
    if (sheet.frames && sheet.frames.length > 0) {
        const count = sheet.frames.length;
        const index = ((frame_index % count) + count) % count;
        const f = sheet.frames[index];
        return { sx: f.x, sy: f.y, sw: f.w, sh: f.h };
    }

    const columns = Math.max(1, sheet.columns ?? 1);
    const fw = sheet.frame_width ?? 32;
    const fh = sheet.frame_height ?? 32;
    const count = get_sprite_frame_count(sheet);
    const index = ((frame_index % count) + count) % count;
    const col = index % columns;
    const row = Math.floor(index / columns);
    return {
        sx: col * fw,
        sy: row * fh,
        sw: fw,
        sh: fh,
    };
}
