import type { rng_definition } from "../../02_engine/rng";

export type rgb_type = { r: number; g: number; b: number };

function clamp_byte(n: number): number {
    if (n < 0) return 0;
    if (n > 255) return 255;
    return Math.round(n);
}

export function rgb_to_hex(c: rgb_type): string {
    const h = (n: number) => clamp_byte(n).toString(16).padStart(2, "0");
    return `#${h(c.r)}${h(c.g)}${h(c.b)}`;
}

export function shift_rgb(c: rgb_type, dr: number, dg: number, db: number): rgb_type {
    return {
        r: clamp_byte(c.r + dr),
        g: clamp_byte(c.g + dg),
        b: clamp_byte(c.b + db),
    };
}

/** One main color + lighter/darker variants shared by a whole explosion. */
export function make_explosion_palette(rng: rng_definition): [string, string, string] {
    const main: rgb_type = {
        r: rng.generate_int(48, 255),
        g: rng.generate_int(48, 255),
        b: rng.generate_int(48, 255),
    };

    const lift = rng.generate_int(40, 90);
    const sink = rng.generate_int(40, 90);
    const wobble = rng.generate_int(-25, 25);

    const light = shift_rgb(main, lift + wobble, lift, lift - wobble * 0.5);
    const dark = shift_rgb(main, -sink, -sink + wobble * 0.5, -sink - wobble);

    return [rgb_to_hex(light), rgb_to_hex(main), rgb_to_hex(dark)];
}

/** Push a palette darker for outer shockwave rings while keeping the same hue family. */
export function darken_palette(colors: [string, string, string], amount: number): [string, string, string] {
    const sink = Math.round(amount * 90);
    return colors.map((hex) => {
        const raw = hex.startsWith("#") ? hex.slice(1) : hex;
        const r = parseInt(raw.slice(0, 2), 16);
        const g = parseInt(raw.slice(2, 4), 16);
        const b = parseInt(raw.slice(4, 6), 16);
        return rgb_to_hex(shift_rgb({ r, g, b }, -sink, -sink, -sink * 1.1));
    }) as [string, string, string];
}
