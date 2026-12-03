import type { level_definition_type } from "../../01_types/level/level_definition";

export const default_level_id = "map0001";

const map0001: level_definition_type = {
    id: "map0001",
    title: "map0001 3v3 chamber",
    scene_id: "boardgame-003",
    map: { kind: "fixed", seed: 55 },
    run: { seed: 55 },
    roster: {
        kind: "fixed",
        players: {
            p1: [
                { slot: "C1", template_id: "rune" },
                { slot: "C2", template_id: "ivy" },
                { slot: "C3", template_id: "nyx" },
            ],
            p2: [
                { slot: "C1", template_id: "ash" },
                { slot: "C2", template_id: "fen" },
                { slot: "C3", template_id: "sol" },
            ],
        },
    },
    tunables: {
        room_count: 33,
        player_life: 20,
        champion_life: 12,
        champion_base_ap: 3,
        initial_board_mana: 10,
        mana_drop: 1,
        champion_mana_cap: 6,
        portal_min_hops: 5,
        portal_group_sizes: [2, 3],
    },
};

const map0002: level_definition_type = {
    id: "map0002",
    title: "map0002 1v1 wall vs onn",
    scene_id: "boardgame-003",
    map: { kind: "fixed", seed: 1002 },
    run: { seed: 2002 },
    roster: {
        kind: "fixed",
        players: {
            p1: [{ slot: "C1", template_id: "wall" }],
            p2: [{ slot: "C1", template_id: "onn" }],
        },
    },
    tunables: {
        room_count: 33,
        player_life: 20,
        champion_life: 12,
        champion_base_ap: 3,
        initial_board_mana: 10,
        mana_drop: 1,
        champion_mana_cap: 6,
        portal_min_hops: 5,
        portal_group_sizes: [2, 3],
    },
};

const map0003: level_definition_type = {
    id: "map0003",
    title: "map0003 1v1 ean vs wall",
    scene_id: "boardgame-003",
    map: { kind: "fixed", seed: 1003 },
    run: { seed: 2003 },
    roster: {
        kind: "fixed",
        players: {
            p1: [{ slot: "C1", template_id: "ean" }],
            p2: [{ slot: "C1", template_id: "wall" }],
        },
    },
    tunables: {
        room_count: 33,
        player_life: 20,
        champion_life: 12,
        champion_base_ap: 3,
        initial_board_mana: 10,
        mana_drop: 1,
        champion_mana_cap: 6,
        portal_min_hops: 5,
        portal_group_sizes: [2, 3],
    },
};

const house0001: level_definition_type = {
    id: "house0001",
    title: "house0001 wall explore",
    scene_id: "boardgame-005",
    map: { kind: "roll" },
    run: { seed: 5001 },
    roster: {
        kind: "fixed",
        players: {
            p1: [{ slot: "C1", template_id: "wall" }],
        },
    },
    tunables: {
        room_count: 72,
        champion_life: 12,
        champion_base_ap: 4,
        inventory_weight: 4,
        initial_item_count: 8,
        diamond_count: 7,
        challenge_count: 60,
        fountain_count: 1,
        vital_base: 10,
        vision_range: 2,
    },
};

const village0001: level_definition_type = {
    id: "village0001",
    title: "village0001 GodSim",
    scene_id: "godsim",
    map: { kind: "fixed", seed: 7001 },
    run: { seed: 7001 },
    roster: {
        kind: "fixed",
        players: {
            p1: [],
        },
    },
};

const tiny0001: level_definition_type = {
    id: "tiny0001",
    title: "tiny0001 GodSim 002",
    scene_id: "godsim-002",
    map: { kind: "fixed", seed: 8001 },
    run: { seed: 8001 },
    roster: {
        kind: "fixed",
        players: {
            p1: [],
        },
    },
};

export const level_catalog: Record<string, level_definition_type> = {
    map0001: map0001,
    map0002: map0002,
    map0003: map0003,
    house0001: house0001,
    village0001: village0001,
    tiny0001: tiny0001,
};

export function list_level_ids(): string[] {
    return Object.keys(level_catalog);
}

export function get_level_definition(id: string): level_definition_type | undefined {
    return level_catalog[id];
}

export function default_level_id_for_scene(scene_id: string): string | undefined {
    if (scene_id === "boardgame-003") return default_level_id;
    if (scene_id === "boardgame-005") return "house0001";
    if (scene_id === "godsim") return "village0001";
    if (scene_id === "godsim-002") return "tiny0001";
    return undefined;
}
