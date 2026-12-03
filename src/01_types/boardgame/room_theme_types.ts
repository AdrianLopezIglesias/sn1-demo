export const room_theme_ids = [
    "outdoor-forest",
    "outdoor-garden",
    "outdoor-field",
    "inside-fancy-livingroom",
    "inside-kitchen",
    "inside-bedroom",
    "inside-blacksmith",
    "inside-church-hall",
    "threshold-courtyard",
    "threshold-porch",
    "wildcard-clearing",
    "wildcard-passage",
] as const;

export type room_theme_id_type = (typeof room_theme_ids)[number];

export type room_theme_family_type = "outdoor" | "indoor" | "threshold" | "wildcard";

export type room_theme_palette_type = {
    floor: string;
    wall: string;
    door: string;
    inner: string;
    accent: string;
};

export type room_theme_definition_type = {
    id: room_theme_id_type;
    title: string;
    family: room_theme_family_type;
    neighbors: readonly room_theme_id_type[];
    tileset_id: string;
    backdrop_asset_id: string;
    palette: room_theme_palette_type;
};

export type edge_mask_type = {
    n: 0 | 1;
    e: 0 | 1;
    s: 0 | 1;
    w: 0 | 1;
};

export type room_tile_kind_type = "inner" | "wall" | "door";

export type room_tile_tag_type = {
    wall: edge_mask_type;
    door: edge_mask_type;
};

export type room_tile_asset_id_type = {
    kind: room_tile_kind_type;
    type: number;
    subtype: number;
    variant: number;
};

export type room_tile_asset_definition_type = {
    id: room_tile_asset_id_type;
    wall: edge_mask_type;
    door: edge_mask_type;
    any_wall: boolean;
    any_door: boolean;
};

export type room_tileset_definition_type = {
    id: string;
    assets: readonly room_tile_asset_definition_type[];
};

export type placed_room_tile_type = {
    gx: number;
    gy: number;
    tag: room_tile_tag_type;
    asset: room_tile_asset_id_type;
};

export type room_dressing_type = {
    theme_id: room_theme_id_type;
    tileset_id: string;
    unit_px: number;
    origin_x: number;
    origin_y: number;
    cols: number;
    rows: number;
    tiles: placed_room_tile_type[];
};

export const empty_edge_mask: edge_mask_type = { n: 0, e: 0, s: 0, w: 0 };

export function is_room_theme_id(value: unknown): value is room_theme_id_type {
    return typeof value === "string" && (room_theme_ids as readonly string[]).includes(value);
}

export function edge_mask_key(mask: edge_mask_type): string {
    return `${mask.n}${mask.e}${mask.s}${mask.w}`;
}

export function edge_mask_empty(mask: edge_mask_type): boolean {
    return mask.n === 0 && mask.e === 0 && mask.s === 0 && mask.w === 0;
}

export function tile_kind_of(tag: room_tile_tag_type): room_tile_kind_type {
    if (!edge_mask_empty(tag.door)) return "door";
    if (!edge_mask_empty(tag.wall)) return "wall";
    return "inner";
}

export function asset_key(id: room_tile_asset_id_type): string {
    return `${id.kind}.Type${id.type}.Subtype${id.subtype}.Variant${id.variant}`;
}
