import {
    empty_edge_mask,
    type room_tile_asset_definition_type,
    type room_tileset_definition_type,
} from "../01_types/boardgame/room_theme_types";

const wall_any: room_tile_asset_definition_type = {
    id: { kind: "wall", type: 1, subtype: 1, variant: 1 },
    wall: empty_edge_mask,
    door: empty_edge_mask,
    any_wall: true,
    any_door: false,
};

const door_any: room_tile_asset_definition_type = {
    id: { kind: "door", type: 1, subtype: 1, variant: 1 },
    wall: empty_edge_mask,
    door: empty_edge_mask,
    any_wall: false,
    any_door: true,
};

const inner: room_tile_asset_definition_type = {
    id: { kind: "inner", type: 1, subtype: 1, variant: 1 },
    wall: empty_edge_mask,
    door: empty_edge_mask,
    any_wall: false,
    any_door: false,
};

export const room_tileset_catalog: Record<string, room_tileset_definition_type> = {
    "rudiment-1": {
        id: "rudiment-1",
        assets: [inner, wall_any, door_any],
    },
};

export function get_room_tileset(id: string): room_tileset_definition_type {
    return room_tileset_catalog[id] ?? room_tileset_catalog["rudiment-1"];
}
