import type { rng_definition } from "../../02_engine/rng";
import {
    edge_mask_empty,
    tile_kind_of,
    type edge_mask_type,
    type placed_room_tile_type,
    type room_tile_asset_definition_type,
    type room_tile_asset_id_type,
    type room_tile_tag_type,
    type room_tileset_definition_type,
} from "../../01_types/boardgame/room_theme_types";
import type { tagged_room_tile_type } from "./tag_room_tiles";

function mask_fits(need: edge_mask_type, have: edge_mask_type, any: boolean): boolean {
    if (any) return !edge_mask_empty(need) || edge_mask_empty(have);
    return (
        (need.n === 0 || have.n === 1) && (need.e === 0 || have.e === 1) && (need.s === 0 || have.s === 1) && (need.w === 0 || have.w === 1)
    );
}

function asset_fits_tag(asset: room_tile_asset_definition_type, tag: room_tile_tag_type): boolean {
    const kind = tile_kind_of(tag);
    if (asset.id.kind !== kind) return false;
    if (kind === "inner") return true;
    if (kind === "wall") return mask_fits(tag.wall, asset.wall, asset.any_wall);
    return mask_fits(tag.door, asset.door, asset.any_door);
}

function same_run(a: room_tile_tag_type, b: room_tile_tag_type, side: keyof edge_mask_type): boolean {
    return a.wall[side] === 1 && b.wall[side] === 1 ? true : a.door[side] === 1 && b.door[side] === 1;
}

function continuity_ok(
    chosen: room_tile_asset_id_type,
    neighbor: room_tile_asset_id_type | undefined,
    tag: room_tile_tag_type,
    neighbor_tag: room_tile_tag_type | undefined,
    side: keyof edge_mask_type,
): boolean {
    if (!neighbor || !neighbor_tag) return true;
    if (!same_run(tag, neighbor_tag, side)) return true;
    return chosen.type === neighbor.type && chosen.subtype === neighbor.subtype;
}

export function collapse_room_tiles(
    tagged: readonly tagged_room_tile_type[],
    cols: number,
    rows: number,
    tileset: room_tileset_definition_type,
    rng: rng_definition,
): placed_room_tile_type[] {
    const by_cell = new Map<string, tagged_room_tile_type>();
    for (const tile of tagged) by_cell.set(`${tile.gx},${tile.gy}`, tile);

    const placed = new Map<string, room_tile_asset_id_type>();
    const order = [...tagged];
    for (let i = order.length - 1; i > 0; i--) {
        const j = rng.generate_int(0, i);
        const tmp = order[i];
        order[i] = order[j];
        order[j] = tmp;
    }

    const dirs: { dx: number; dy: number; side: keyof edge_mask_type }[] = [
        { dx: 0, dy: -1, side: "n" },
        { dx: 1, dy: 0, side: "e" },
        { dx: 0, dy: 1, side: "s" },
        { dx: -1, dy: 0, side: "w" },
    ];

    for (const tile of order) {
        const candidates = tileset.assets.filter((asset) => asset_fits_tag(asset, tile.tag));
        const legal = candidates.filter((asset) =>
            dirs.every((dir) => {
                const nx = tile.gx + dir.dx;
                const ny = tile.gy + dir.dy;
                if (nx < 0 || ny < 0 || nx >= cols || ny >= rows) return true;
                const n_tag = by_cell.get(`${nx},${ny}`)?.tag;
                const n_asset = placed.get(`${nx},${ny}`);
                return continuity_ok(asset.id, n_asset, tile.tag, n_tag, dir.side);
            }),
        );
        const pool = legal.length > 0 ? legal : candidates;
        const pick = pool[rng.generate_int(0, Math.max(0, pool.length - 1))] ?? tileset.assets[0];
        placed.set(`${tile.gx},${tile.gy}`, pick.id);
    }

    return tagged.map((tile) => ({
        gx: tile.gx,
        gy: tile.gy,
        tag: tile.tag,
        asset: placed.get(`${tile.gx},${tile.gy}`) ?? tileset.assets[0].id,
    }));
}
