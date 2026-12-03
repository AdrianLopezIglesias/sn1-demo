export const fire_variant_ids = [
    "campfire",
    "torch",
    "inferno",
    "ember",
    "jet",
    "pool",
    "candle",
    "burst",
    "wisps",
    "crown",
    "mana_wisp",
] as const;

export type fire_variant_id_type = (typeof fire_variant_ids)[number];

export type fire_particle_kind_type = "flame" | "ember" | "spark" | "smoke";

export type fire_particle_type = {
    x: number;
    y: number;
    vx: number;
    vy: number;
    life: number;
    max_life: number;
    size: number;
    heat: number;
    kind: fire_particle_kind_type;
    phase: number;
    stretch: number;
    wisp: number;
};

export type fx_fire_colors_type = [string, string, string];

export type fx_fire_component_type = {
    variant: fire_variant_id_type;
    size: number;
    intensity: number;
    speed: number;
    body: number;
    space: "world" | "screen";
    colors: fx_fire_colors_type;
    duration_ticks: number;
    created_at_tick: number;
    seed: number;
    spawn_acc: number;
    spawn_index: number;
    particles: fire_particle_type[];
    label?: string;
};

export function is_fire_variant_id(value: unknown): value is fire_variant_id_type {
    return typeof value === "string" && (fire_variant_ids as readonly string[]).includes(value);
}
