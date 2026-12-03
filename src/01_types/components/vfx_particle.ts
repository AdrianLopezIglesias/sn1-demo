export type vfx_particle_kind_type = "ember" | "spark" | "smoke" | "flash";

export type vfx_particle_type = {
    x: number;
    y: number;
    vx: number;
    vy: number;
    life: number;
    max_life: number;
    size: number;
    r: number;
    g: number;
    b: number;
    kind: vfx_particle_kind_type;
};

/** Expanding ring shockwave drawn as stroke */
export type vfx_shockwave_type = {
    x: number;
    y: number;
    radius: number;
    max_radius: number;
    life: number;
    max_life: number;
    r: number;
    g: number;
    b: number;
    lineWidth: number;
};
