/** Atomic FX: defaults for spawning a ring entity. */
export type fx_ring_definition_type = {
    size_min: number;
    size_max: number;
    min_thickness: number;
    max_thickness: number;
    /** 0 = opaque, 1 = fully transparent */
    min_transparency: number;
    /** 0 = opaque, 1 = fully transparent */
    max_transparency: number;
    colors: [string, string, string];
    duration_ms: number;
    delay_ms: number;
};

/** Atomic FX: defaults for spawning a lightning bolt entity. */
export type fx_thunder_definition_type = {
    /** Fade/destroy window after mouse release. */
    linger_ms: number;
    segment_count: number;
    jitter: number;
    width: number;
    min_transparency: number;
    max_transparency: number;
    colors: [string, string, string];
};

/** Atomic FX: defaults for spawning a shockwave disc entity. */
export type fx_shockwave_definition_type = {
    size_min: number;
    size_max: number;
    min_thickness: number;
    max_thickness: number;
    fill_strength: number;
    min_transparency: number;
    max_transparency: number;
    colors: [string, string, string];
    duration_ms: number;
    delay_ms: number;
};

/** Atomic FX: looping or timed fire. Colors are [hot, mid, cool]. */
export type fx_fire_definition_type = {
    size: number;
    intensity: number;
    colors: [string, string, string];
    /** 0 = loop until destroyed. */
    duration_ms: number;
};

export const fire_color_presets = {
    default: ["#fff6c2", "#ff7a14", "#b10c00"],
    blue: ["#f0f7ff", "#3c9cff", "#142c9a"],
    green: ["#f2ffe8", "#3dcc44", "#0a5814"],
    violet: ["#fff0ff", "#b64cff", "#4a1088"],
} as const satisfies Record<string, [string, string, string]>;

/** Atomic FX: defaults for floating combat text. */
export type fx_float_text_definition_type = {
    color: string;
    font_size: number;
    duration_ms: number;
    fade_in_ms: number;
    fade_out_ms: number;
    rise_ms: number;
    rise_distance: number;
    delay_ms: number;
};

export const fx_catalog = {
    /** "I can make rings" — base defaults; spawners override per instance. */
    ring: {
        size_min: 10,
        size_max: 80,
        min_thickness: 12,
        max_thickness: 4,
        min_transparency: 0.05,
        max_transparency: 1,
        colors: ["#ffffff", "#ffcc33", "#ff2200"],
        duration_ms: 500,
        delay_ms: 0,
    } satisfies fx_ring_definition_type,

    /** "I can make lightning bolts" — base defaults; spawners override per instance. */
    thunder: {
        linger_ms: 160,
        segment_count: 12,
        jitter: 22,
        width: 3,
        min_transparency: 0,
        max_transparency: 1,
        colors: ["#f5fbff", "#9ad8ff", "#4a7cff"],
    } satisfies fx_thunder_definition_type,

    /** "I can make shockwaves" — expanding filled disc + rim. */
    shockwave: {
        size_min: 8,
        size_max: 420,
        min_thickness: 24,
        max_thickness: 3,
        fill_strength: 0.42,
        min_transparency: 0.05,
        max_transparency: 1,
        colors: ["#ffffff", "#a8d8ff", "#3a6cff"],
        duration_ms: 480,
        delay_ms: 0,
    } satisfies fx_shockwave_definition_type,

    /** "I can make fire" — base defaults; spawners override per instance. */
    fire: {
        size: 56,
        intensity: 1,
        colors: [...fire_color_presets.default] as [string, string, string],
        duration_ms: 0,
    } satisfies fx_fire_definition_type,

    /** "I can make floating combat text". */
    float_text: {
        color: "#ffe566",
        font_size: 22,
        duration_ms: 900,
        fade_in_ms: 80,
        fade_out_ms: 280,
        rise_ms: 700,
        rise_distance: 56,
        delay_ms: 0,
    } satisfies fx_float_text_definition_type,
} as const;
