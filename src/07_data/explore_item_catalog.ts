import type { explore_vital_color_type } from "../01_types/explore/explore_vital_color";

export type explore_item_definition_type = {
    item_id: string;
    name: string;
    size: number;
    fill_color: string;
    vital_mods: Partial<Record<explore_vital_color_type, number>>;
    carry_weight?: number;
};

export const explore_item_catalog: Record<string, explore_item_definition_type> = {
    ember_shard: {
        item_id: "ember_shard",
        name: "Ember Shard",
        size: 1,
        fill_color: "#e04545",
        vital_mods: { red: 1, yellow: -1, blue: -1 },
    },
    moss_wrap: {
        item_id: "moss_wrap",
        name: "Moss Wrap",
        size: 1,
        fill_color: "#3cb86a",
        vital_mods: { green: 1, red: -1 },
    },
    salt_wick: {
        item_id: "salt_wick",
        name: "Salt Wick",
        size: 1,
        fill_color: "#e6c21a",
        vital_mods: { yellow: 1, purple: -1 },
    },
    cold_nail: {
        item_id: "cold_nail",
        name: "Cold Nail",
        size: 1,
        fill_color: "#3d7eff",
        vital_mods: { blue: 1, red: -1, yellow: -1 },
    },
    ink_bead: {
        item_id: "ink_bead",
        name: "Ink Bead",
        size: 1,
        fill_color: "#a64de6",
        vital_mods: { purple: 1, green: -1 },
    },
    crowbar: {
        item_id: "crowbar",
        name: "Crowbar",
        size: 2,
        fill_color: "#8a7a68",
        vital_mods: { red: 2, yellow: -1, blue: -1 },
    },
    lantern: {
        item_id: "lantern",
        name: "Lantern",
        size: 2,
        fill_color: "#d4a24a",
        vital_mods: { yellow: 1, green: 1, purple: -2 },
    },
    strap: {
        item_id: "strap",
        name: "Strap",
        size: 1,
        fill_color: "#b08968",
        vital_mods: { purple: -1 },
        carry_weight: 1,
    },
    diamond: {
        item_id: "diamond",
        name: "Diamond",
        size: 1,
        fill_color: "#f4f0e6",
        vital_mods: {},
    },
};

export function is_explore_diamond(item_id: string): boolean {
    return item_id === "diamond";
}

export function item_carry_bonus(item_id: string): number {
    return get_explore_item_definition(item_id)?.carry_weight ?? 0;
}

export const explore_item_place_order: readonly string[] = [
    "ember_shard",
    "moss_wrap",
    "cold_nail",
    "crowbar",
    "salt_wick",
    "lantern",
    "ink_bead",
    "strap",
];

export function get_explore_item_definition(item_id: string): explore_item_definition_type | undefined {
    return explore_item_catalog[item_id];
}
