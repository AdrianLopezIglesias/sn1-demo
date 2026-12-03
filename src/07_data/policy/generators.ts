import type { rts2_generator_kind_type } from "../../01_types/components/rts2_mana_generator_component";
import type { rts2_resource_id_type } from "../../01_types/rts2/rts2_resource_id";

export type rts2_generator_spec_type = {
    kind: rts2_generator_kind_type;
    spawn_rate_hours: number;
    max_storage: number;
    spawn_quantity: number;
};

export function clamp_generator_storage(spawn_quantity: number, max_storage: number): number {
    const qty = Math.max(1, Math.round(spawn_quantity));
    const storage = Math.max(1, Math.round(max_storage));
    return Math.max(qty, Math.min(qty * 4, storage));
}

// Every source makes its goods this many times slower than its listed rate.
// The Settings tab's spawner speed then makes them refill faster, live (see live_spawn_rate_hours in rts2_tempo.ts).
export const rts2_generator_slowdown = 7;

const generator_copies = 4;

// Sources are merged this many to one: a third as many on the map, each making three times as much per gush,
// so the whole map makes the same amount but workers walk further to reach one.
// At 1, every listed copy stands on its own. The count is rounded, and the gush adjusted to keep the output the same.
export const rts2_generator_merge = 3;

// Only this share of the sources stays on the map, after merging, so every good is rarer and trading matters more.
// Unlike the merge, the sources that stay do not grow: the map makes less in total.
// Every good keeps at least one source. At 1, every source stays.
export const rts2_generator_keep_fraction = 0.25;

// Keeps rts2_generator_keep_fraction of a good's sources, at least one, picked evenly through the list
// so the mix of slow, medium and fast sources stays about the same.
function kept_generator_specs(specs: readonly rts2_generator_spec_type[]): rts2_generator_spec_type[] {
    if (specs.length === 0) return [];
    const keep = Math.max(1, Math.round(specs.length * rts2_generator_keep_fraction));
    const kept: rts2_generator_spec_type[] = [];
    for (let index = 0; index < keep; index++) {
        kept.push(specs[Math.floor((index * specs.length) / keep)]!);
    }
    return kept;
}

// Fewer copies of each spec, each one's gush and storage grown so the copies together make what they did before.
function merged_generator_specs(specs: readonly rts2_generator_spec_type[], copies: number): rts2_generator_spec_type[] {
    const merged_copies = Math.max(1, Math.round(copies / rts2_generator_merge));
    const growth = copies / merged_copies;
    const merged_specs = specs.map((spec) => ({
        ...spec,
        spawn_quantity: Math.max(1, Math.round(spec.spawn_quantity * growth)),
        max_storage: Math.max(1, Math.round(spec.max_storage * growth)),
    }));
    return copy_generator_specs(merged_specs, merged_copies);
}

function copy_generator_specs(specs: readonly rts2_generator_spec_type[], copies = generator_copies): rts2_generator_spec_type[] {
    const copied: rts2_generator_spec_type[] = [];
    let copy_index = 0;
    while (copy_index < copies) {
        for (const spec of specs) {
            copied.push(spec);
        }
        copy_index = copy_index + 1;
    }
    return copied;
}

const rts2_generator_bases: Partial<Record<rts2_resource_id_type, readonly rts2_generator_spec_type[]>> = {
    sun: [
        {
            kind: "slow",
            spawn_rate_hours: 12,
            max_storage: 8,
            spawn_quantity: 3,
        },
        {
            kind: "fast",
            spawn_rate_hours: 3,
            max_storage: 2,
            spawn_quantity: 2,
        },
        {
            kind: "medium",
            spawn_rate_hours: 6,
            max_storage: 6,
            spawn_quantity: 4,
        },
        {
            kind: "fast",
            spawn_rate_hours: 3,
            max_storage: 2,
            spawn_quantity: 2,
        },
        {
            kind: "fast",
            spawn_rate_hours: 3,
            max_storage: 2,
            spawn_quantity: 2,
        },
    ],
    breeze: [
        {
            kind: "medium",
            spawn_rate_hours: 6,
            max_storage: 6,
            spawn_quantity: 3,
        },
    ],
    water: [
        // Gushes every 4 hours instead of 6, so water comes out 50% faster.
        {
            kind: "medium",
            spawn_rate_hours: 4,
            max_storage: 24,
            spawn_quantity: 6,
        },
    ],
    // Coffee beans: twice as fast as the 6 and 3 hours they started at.
    coffee: [
        {
            kind: "medium",
            spawn_rate_hours: 3,
            max_storage: 6,
            spawn_quantity: 3,
        },
        {
            kind: "fast",
            spawn_rate_hours: 1.5,
            max_storage: 2,
            spawn_quantity: 2,
        },
    ],
    mug: [
        {
            kind: "medium",
            spawn_rate_hours: 6,
            max_storage: 6,
            spawn_quantity: 3,
        },
        {
            kind: "fast",
            spawn_rate_hours: 3,
            max_storage: 2,
            spawn_quantity: 2,
        },
    ],
    heat: [
        // Nine times as fast as the 6 hours it started at (tripled twice).
        {
            kind: "medium",
            spawn_rate_hours: 2 / 3,
            max_storage: 6,
            spawn_quantity: 3,
        },
    ],
    fun: [
        {
            kind: "medium",
            spawn_rate_hours: 6,
            max_storage: 6,
            spawn_quantity: 3,
        },
    ],
    fruit: [
        {
            kind: "medium",
            spawn_rate_hours: 4,
            max_storage: 18,
            spawn_quantity: 9,
        },
    ],
    flour: [
        {
            kind: "medium",
            spawn_rate_hours: 6,
            max_storage: 6,
            spawn_quantity: 3,
        },
    ],
    herb: [
        {
            kind: "slow",
            spawn_rate_hours: 12,
            max_storage: 4,
            spawn_quantity: 2,
        },
    ],
    salt: [
        {
            kind: "slow",
            spawn_rate_hours: 12,
            max_storage: 6,
            spawn_quantity: 3,
        },
    ],
    egg: [
        {
            kind: "medium",
            spawn_rate_hours: 8,
            max_storage: 4,
            spawn_quantity: 2,
        },
    ],
    honey: [
        {
            kind: "slow",
            spawn_rate_hours: 12,
            max_storage: 4,
            spawn_quantity: 2,
        },
    ],
    // Weekly-need parts.
    wool: [{ kind: "medium", spawn_rate_hours: 6, max_storage: 6, spawn_quantity: 3 }],
    clay: [{ kind: "medium", spawn_rate_hours: 6, max_storage: 6, spawn_quantity: 3 }],
    wood: [{ kind: "medium", spawn_rate_hours: 6, max_storage: 6, spawn_quantity: 3 }],
    stone: [{ kind: "slow", spawn_rate_hours: 12, max_storage: 6, spawn_quantity: 3 }],
    silk: [{ kind: "slow", spawn_rate_hours: 12, max_storage: 4, spawn_quantity: 2 }],
    pearl: [{ kind: "slow", spawn_rate_hours: 12, max_storage: 4, spawn_quantity: 2 }],
    amber: [{ kind: "slow", spawn_rate_hours: 12, max_storage: 4, spawn_quantity: 2 }],
    crystal: [{ kind: "slow", spawn_rate_hours: 24, max_storage: 2, spawn_quantity: 1 }],
    // Added with the snack, calm, clean and joy needs. Berries feed the 4-hour snack, so they come quick.
    berry: [{ kind: "medium", spawn_rate_hours: 4, max_storage: 6, spawn_quantity: 3 }],
    leaf: [{ kind: "medium", spawn_rate_hours: 6, max_storage: 6, spawn_quantity: 3 }],
    nut: [{ kind: "medium", spawn_rate_hours: 6, max_storage: 6, spawn_quantity: 3 }],
    milk: [{ kind: "medium", spawn_rate_hours: 8, max_storage: 4, spawn_quantity: 2 }],
    reed: [{ kind: "medium", spawn_rate_hours: 6, max_storage: 6, spawn_quantity: 3 }],
    cotton: [{ kind: "medium", spawn_rate_hours: 6, max_storage: 6, spawn_quantity: 3 }],
    sand: [{ kind: "medium", spawn_rate_hours: 6, max_storage: 6, spawn_quantity: 3 }],
    iron: [{ kind: "slow", spawn_rate_hours: 12, max_storage: 4, spawn_quantity: 2 }],
    cocoa: [{ kind: "slow", spawn_rate_hours: 12, max_storage: 4, spawn_quantity: 2 }],
    rice: [{ kind: "medium", spawn_rate_hours: 8, max_storage: 6, spawn_quantity: 3 }],
    // Hot spring: super rare; each gush fills it to its 8 hot water.
    hot_water: [{ kind: "fast", spawn_rate_hours: 2, max_storage: 8, spawn_quantity: 8 }],
};

function listed_generator_specs(resource_id: rts2_resource_id_type): readonly rts2_generator_spec_type[] {
    const specs = rts2_generator_bases[resource_id];
    if (!specs) {
        return [];
    }
    return specs;
}

// The map holds three times the rooms it used to, so every older source is copied three times as often.
export const rts2_map_scale = 3;

function scaled(resource_id: rts2_resource_id_type, copies: number): rts2_generator_spec_type[] {
    return merged_generator_specs(listed_generator_specs(resource_id), copies * rts2_map_scale);
}

function weekly(resource_id: rts2_resource_id_type, copies: number): rts2_generator_spec_type[] {
    return merged_generator_specs(listed_generator_specs(resource_id), copies);
}

// Kept apart from the merge: each copy has its own place on the map.
function placed(resource_id: rts2_resource_id_type, copies: number): rts2_generator_spec_type[] {
    return copy_generator_specs(listed_generator_specs(resource_id), copies);
}

// Extra plain sources on top of the listed ones, before the keep fraction: medium suns, and heat for heating water.
// They used to be added by the map placement; they live here now so every source is counted in one place.
const extra_sun_count = 35 * rts2_map_scale;
const extra_heat_count = 12 * rts2_map_scale;
const extra_medium_spec: rts2_generator_spec_type = { kind: "medium", spawn_rate_hours: 6, max_storage: 6, spawn_quantity: 4 };
// Heat spots refill every 40 minutes: nine times as fast as the 6 hours they started at (tripled twice).
const extra_heat_spec: rts2_generator_spec_type = { kind: "medium", spawn_rate_hours: 2 / 3, max_storage: 6, spawn_quantity: 3 };

// A big water spring: 12 every 10 hours at first, made three times as fast, then twice again (every 1 hour 40 minutes), holds 16.
const big_water_spec: rts2_generator_spec_type = { kind: "medium", spawn_rate_hours: 5 / 3, max_storage: 16, spawn_quantity: 12 };

// Fruit and berry sources make their goods this many times slower than listed, so those goods are scarcer.
const scarce_spawn_slowdown = 3;
// Sun and berries come a quarter less often still on top of that, twice over: each gush takes (4/3)² ≈ 1.78 as long.
const sun_and_berry_slowdown = (4 / 3) * (4 / 3);
function slowed(specs: readonly rts2_generator_spec_type[], factor = scarce_spawn_slowdown): rts2_generator_spec_type[] {
    return specs.map((spec) => ({ ...spec, spawn_rate_hours: spec.spawn_rate_hours * factor }));
}

const rts2_merged_generators: Partial<Record<rts2_resource_id_type, readonly rts2_generator_spec_type[]>> = {
    // Sun skips the scarce slowdown: only sun_and_berry_slowdown, so the colony's 1 sun an hour per worker is met.
    sun: slowed([...scaled("sun", generator_copies), ...copy_generator_specs([extra_medium_spec], extra_sun_count)], sun_and_berry_slowdown),
    breeze: scaled("breeze", 12),
    // 3 big springs kept from 12 (a quarter): each gushes 12 every 3 hours 20 minutes and holds 16. Not merged, so the size stays as written.
    water: copy_generator_specs([big_water_spec], 12),
    coffee: scaled("coffee", 8),
    mug: scaled("mug", 8),
    heat: [...listed_generator_specs("heat"), ...copy_generator_specs([extra_heat_spec], extra_heat_count)],
    fun: scaled("fun", 12),
    fruit: slowed(scaled("fruit", 9)),
    flour: scaled("flour", 6),
    herb: scaled("herb", 6),
    salt: scaled("salt", 6),
    egg: scaled("egg", 6),
    honey: scaled("honey", 6),
    // Weekly-need parts: common ones in common regions or anywhere, rare ones only in rare regions.
    wool: weekly("wool", 18),
    clay: weekly("clay", 18),
    wood: weekly("wood", 24),
    stone: weekly("stone", 24),
    silk: weekly("silk", 10),
    pearl: weekly("pearl", 8),
    amber: weekly("amber", 6),
    crystal: weekly("crystal", 3),
    // Added with the snack, calm, clean and joy needs.
    // Berries pay the snack, due every 4 hours, more often than any other need: 8 bushes over the map (32 copies, merged 3 to 1, a quarter kept),
    // so a worker finds one without luck.
    berry: slowed(scaled("berry", 32), scarce_spawn_slowdown * sun_and_berry_slowdown),
    leaf: scaled("leaf", 6),
    nut: scaled("nut", 4),
    milk: scaled("milk", 4),
    reed: scaled("reed", 4),
    cotton: weekly("cotton", 18),
    sand: weekly("sand", 18),
    iron: weekly("iron", 8),
    cocoa: scaled("cocoa", 3),
    rice: weekly("rice", 18),
    // Only two hot springs on the whole map, one in each spring room.
    hot_water: placed("hot_water", 2),
};

// Small sources added after the keep fraction, so every one of them stays on the map.
// Two small coffee bean bushes: each gushes 2 beans every 1 hour 30 minutes (twice as fast as the 3 hours they started at) and holds 2.
const small_coffee_spec: rts2_generator_spec_type = { kind: "fast", spawn_rate_hours: 1.5, max_storage: 2, spawn_quantity: 2 };
// A small water spring: 4 every 10 hours at first, made three times as fast, then twice again (every 1 hour 40 minutes), holds 6.
const small_water_spec: rts2_generator_spec_type = { kind: "medium", spawn_rate_hours: 5 / 3, max_storage: 6, spawn_quantity: 4 };
// A tiny sun spot: 1 sun every hour, holds 1. Slowed only by sun_and_berry_slowdown: 1 sun every 1 hour 47 minutes.
const tiny_sun_spec: rts2_generator_spec_type = { kind: "fast", spawn_rate_hours: 1, max_storage: 1, spawn_quantity: 1 };
// A full fruit tree and a full berry bush: each gushes 8 every 2 hours and holds 8. Not slowed: they are the plentiful ones.
const full_fruit_spec: rts2_generator_spec_type = { kind: "fast", spawn_rate_hours: 2, max_storage: 8, spawn_quantity: 8 };
const full_berry_spec: rts2_generator_spec_type = { kind: "fast", spawn_rate_hours: 2, max_storage: 8, spawn_quantity: 8 };
// A small tea leaf bush: 2 leaves every 3 hours, holds 4. Extra ones, so a worker still finds leaves when the big bushes stay undiscovered.
const small_leaf_spec: rts2_generator_spec_type = { kind: "fast", spawn_rate_hours: 3, max_storage: 4, spawn_quantity: 2 };
const rts2_unkept_generators: Partial<Record<rts2_resource_id_type, readonly rts2_generator_spec_type[]>> = {
    // Thirty tiny sun spots over the map, so a worker finds a little sun near her wherever she is.
    sun: slowed(copy_generator_specs([tiny_sun_spec], 30), sun_and_berry_slowdown),
    coffee: copy_generator_specs([small_coffee_spec], 2),
    // Three small water springs beside the 3 big ones.
    water: copy_generator_specs([small_water_spec], 3),
    // Seven full fruit trees and ten full berry bushes beside the slowed ones.
    fruit: copy_generator_specs([full_fruit_spec], 7),
    berry: copy_generator_specs([full_berry_spec], 10),
    // Two small tea leaf bushes beside the big ones.
    leaf: copy_generator_specs([small_leaf_spec], 2),
    // Five more heat spots beside the kept ones, the same kind: so water is heated near more of the map.
    heat: copy_generator_specs([extra_heat_spec], 5),
};

// How fast each source works, on top of everything above: 1.3 makes it 30% faster, 0.7 makes it 30% slower.
// Sun, fruit and berries are the scarce ones and work 30% slower; every other source works 30% faster.
const scarce_resource_ids: readonly rts2_resource_id_type[] = ["sun", "fruit", "berry"];
const scarce_speed = 0.7;
const plentiful_speed = 1.3;
function sped(resource_id: rts2_resource_id_type, specs: readonly rts2_generator_spec_type[]): rts2_generator_spec_type[] {
    const speed = scarce_resource_ids.includes(resource_id) ? scarce_speed : plentiful_speed;
    return specs.map((spec) => ({ ...spec, spawn_rate_hours: spec.spawn_rate_hours / speed }));
}

// Every source gushes this many times as much each time, and holds this many times as much: 1.3 is 30% more.
// A gush is a whole number of goods, so whatever rounding takes off is given back as a slightly shorter wait:
// a source of 1 every hour becomes 1 every 46 minutes, still 30% more over time.
const output_growth = 1.3;
// On top of that, sun makes 10% more, fruit and berries stay as they are, and every other good makes 20% more.
const output_boosts: Partial<Record<rts2_resource_id_type, number>> = { sun: 1.1, fruit: 1, berry: 1 };
const default_output_boost = 1.2;
function grown(resource_id: rts2_resource_id_type, specs: readonly rts2_generator_spec_type[]): rts2_generator_spec_type[] {
    const growth = output_growth * (output_boosts[resource_id] ?? default_output_boost);
    return specs.map((spec) => {
        const exact = spec.spawn_quantity * growth;
        const spawn_quantity = Math.max(1, Math.round(exact));
        return {
            ...spec,
            spawn_quantity,
            max_storage: Math.max(spawn_quantity, Math.round(spec.max_storage * growth)),
            spawn_rate_hours: spec.spawn_rate_hours * (spawn_quantity / exact),
        };
    });
}

// Every good gets this many more sources on top of the kept ones: copies of its kept source that makes the most per hour,
// as it stands on the map. Added after the keep fraction, so every one of them stays.
export const rts2_extra_sources_per_good = 2;
// Some goods get more of those copies on top: sun gets 14 more, salt 7 more, flour 2 more.
const rts2_more_extra_sources: Partial<Record<rts2_resource_id_type, number>> = { sun: 14, salt: 7, flour: 2 };

function most_productive(specs: readonly rts2_generator_spec_type[]): rts2_generator_spec_type | null {
    let best: rts2_generator_spec_type | null = null;
    for (const spec of specs) {
        if (best === null || spec.spawn_quantity / spec.spawn_rate_hours > best.spawn_quantity / best.spawn_rate_hours) best = spec;
    }
    return best;
}

export const rts2_generators: Partial<Record<rts2_resource_id_type, readonly rts2_generator_spec_type[]>> = Object.fromEntries(
    Object.entries(rts2_merged_generators).map(([resource_id, specs]) => {
        const kept = kept_generator_specs(specs ?? []);
        const best = most_productive(kept);
        const extra = best === null ? [] : copy_generator_specs([best], rts2_extra_sources_per_good + (rts2_more_extra_sources[resource_id as rts2_resource_id_type] ?? 0));
        return [
            resource_id,
            grown(resource_id as rts2_resource_id_type, sped(resource_id as rts2_resource_id_type, [...kept, ...extra, ...(rts2_unkept_generators[resource_id as rts2_resource_id_type] ?? [])])),
        ];
    }),
);
