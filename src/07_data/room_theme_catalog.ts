import {
    room_theme_ids,
    type room_theme_definition_type,
    type room_theme_id_type,
    type room_theme_palette_type,
} from "../01_types/boardgame/room_theme_types";

const rudiment = "rudiment-1";

function hex_channel(hex: string, i: number): number {
    return parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16);
}

function darken_hex(hex: string, amount: number): string {
    const keep = 1 - amount;
    const r = Math.round(hex_channel(hex, 0) * keep);
    const g = Math.round(hex_channel(hex, 1) * keep);
    const b = Math.round(hex_channel(hex, 2) * keep);
    return `#${[r, g, b].map((n) => n.toString(16).padStart(2, "0")).join("")}`;
}

function room_palette(tile: string, accent: string): room_theme_palette_type {
    const fill = darken_hex(tile, 0.34);
    return {
        floor: fill,
        wall: darken_hex(fill, 0.58),
        door: fill,
        inner: fill,
        accent,
    };
}

export const room_theme_catalog: Record<room_theme_id_type, room_theme_definition_type> = {
    "outdoor-forest": {
        id: "outdoor-forest",
        title: "Forest",
        family: "outdoor",
        neighbors: ["outdoor-forest", "outdoor-garden", "outdoor-field", "threshold-courtyard", "wildcard-clearing", "wildcard-passage"],
        tileset_id: rudiment,
        backdrop_asset_id: "art_room_outdoor_forest",
        palette: room_palette("#3d6234", "#7caf4a"),
    },
    "outdoor-garden": {
        id: "outdoor-garden",
        title: "Garden",
        family: "outdoor",
        neighbors: [
            "outdoor-garden",
            "outdoor-forest",
            "outdoor-field",
            "threshold-courtyard",
            "threshold-porch",
            "wildcard-clearing",
            "wildcard-passage",
        ],
        tileset_id: rudiment,
        backdrop_asset_id: "art_room_outdoor_garden",
        palette: room_palette("#6b8f3e", "#c4d36a"),
    },
    "outdoor-field": {
        id: "outdoor-field",
        title: "Field",
        family: "outdoor",
        neighbors: [
            "outdoor-field",
            "outdoor-forest",
            "outdoor-garden",
            "threshold-courtyard",
            "threshold-porch",
            "wildcard-clearing",
            "wildcard-passage",
        ],
        tileset_id: rudiment,
        backdrop_asset_id: "art_room_outdoor_field",
        palette: room_palette("#8a9a48", "#d2c46a"),
    },
    "inside-fancy-livingroom": {
        id: "inside-fancy-livingroom",
        title: "Fancy living room",
        family: "indoor",
        neighbors: [
            "inside-fancy-livingroom",
            "inside-kitchen",
            "inside-bedroom",
            "inside-church-hall",
            "threshold-courtyard",
            "threshold-porch",
            "wildcard-passage",
        ],
        tileset_id: rudiment,
        backdrop_asset_id: "art_room_inside_fancy_livingroom",
        palette: room_palette("#8a5440", "#d4a86a"),
    },
    "inside-kitchen": {
        id: "inside-kitchen",
        title: "Kitchen",
        family: "indoor",
        neighbors: ["inside-kitchen", "inside-fancy-livingroom", "inside-bedroom", "threshold-porch", "wildcard-passage"],
        tileset_id: rudiment,
        backdrop_asset_id: "art_room_inside_kitchen",
        palette: room_palette("#8a6a4e", "#c48a4a"),
    },
    "inside-bedroom": {
        id: "inside-bedroom",
        title: "Bedroom",
        family: "indoor",
        neighbors: ["inside-bedroom", "inside-fancy-livingroom", "inside-kitchen", "wildcard-passage"],
        tileset_id: rudiment,
        backdrop_asset_id: "art_room_inside_bedroom",
        palette: room_palette("#6a5470", "#b48ab0"),
    },
    "inside-blacksmith": {
        id: "inside-blacksmith",
        title: "Blacksmith",
        family: "indoor",
        neighbors: ["inside-blacksmith", "threshold-courtyard", "threshold-porch", "wildcard-passage"],
        tileset_id: rudiment,
        backdrop_asset_id: "art_room_inside_blacksmith",
        palette: room_palette("#52463c", "#c45a28"),
    },
    "inside-church-hall": {
        id: "inside-church-hall",
        title: "Church hall",
        family: "indoor",
        neighbors: ["inside-church-hall", "inside-fancy-livingroom", "threshold-courtyard", "wildcard-passage"],
        tileset_id: rudiment,
        backdrop_asset_id: "art_room_inside_church_hall",
        palette: room_palette("#4e5264", "#d4c478"),
    },
    "threshold-courtyard": {
        id: "threshold-courtyard",
        title: "Courtyard",
        family: "threshold",
        neighbors: [
            "threshold-courtyard",
            "threshold-porch",
            "outdoor-forest",
            "outdoor-garden",
            "outdoor-field",
            "inside-fancy-livingroom",
            "inside-blacksmith",
            "inside-church-hall",
            "wildcard-clearing",
            "wildcard-passage",
        ],
        tileset_id: rudiment,
        backdrop_asset_id: "art_room_threshold_courtyard",
        palette: room_palette("#8a8270", "#c4b48a"),
    },
    "threshold-porch": {
        id: "threshold-porch",
        title: "Porch",
        family: "threshold",
        neighbors: [
            "threshold-porch",
            "threshold-courtyard",
            "outdoor-garden",
            "outdoor-field",
            "inside-fancy-livingroom",
            "inside-kitchen",
            "inside-blacksmith",
            "wildcard-passage",
        ],
        tileset_id: rudiment,
        backdrop_asset_id: "art_room_threshold_porch",
        palette: room_palette("#9a8a64", "#d2b878"),
    },
    "wildcard-clearing": {
        id: "wildcard-clearing",
        title: "Clearing",
        family: "wildcard",
        neighbors: [...room_theme_ids],
        tileset_id: rudiment,
        backdrop_asset_id: "art_room_wildcard_clearing",
        palette: room_palette("#627848", "#c4c48a"),
    },
    "wildcard-passage": {
        id: "wildcard-passage",
        title: "Passage",
        family: "wildcard",
        neighbors: [...room_theme_ids],
        tileset_id: rudiment,
        backdrop_asset_id: "art_room_wildcard_passage",
        palette: room_palette("#5e5a52", "#a09888"),
    },
};

export const wildcard_theme_ids: readonly room_theme_id_type[] = ["wildcard-clearing", "wildcard-passage"];

export function get_room_theme(id: room_theme_id_type): room_theme_definition_type {
    return room_theme_catalog[id];
}

export function list_room_themes(): room_theme_definition_type[] {
    return room_theme_ids.map((id) => room_theme_catalog[id]);
}

export function themes_can_neighbor(a: room_theme_id_type, b: room_theme_id_type): boolean {
    return room_theme_catalog[a].neighbors.includes(b);
}
