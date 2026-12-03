import type { generated_chamber_type } from "./generate_chamber_dungeon";
import type { rng_definition } from "../../02_engine/rng";
import type { room_dressing_type, room_theme_id_type } from "../../01_types/boardgame/room_theme_types";
import { get_room_theme } from "../../07_data/room_theme_catalog";
import { get_room_tileset } from "../../07_data/room_tileset_catalog";
import { assign_room_themes } from "./assign_room_themes";
import { collapse_room_tiles } from "./collapse_room_tiles";
import { tag_room_tiles } from "./tag_room_tiles";

export function dress_chambers(
    chambers: readonly generated_chamber_type[],
    unit_px: number,
    rng: rng_definition,
): Map<string, room_dressing_type> {
    const themes = assign_room_themes(chambers, rng);
    const rect_by_id = new Map(chambers.map((c) => [c.section_id, c.rects[0]]));
    const out = new Map<string, room_dressing_type>();

    for (const chamber of chambers) {
        const theme_id: room_theme_id_type = themes.get(chamber.section_id) ?? "wildcard-passage";
        const theme = get_room_theme(theme_id);
        const tileset = get_room_tileset(theme.tileset_id);
        const rect = chamber.rects[0];
        const neighbor_rects = chamber.neighbor_section_ids.map((id) => rect_by_id.get(id)).filter((r): r is NonNullable<typeof r> => !!r);
        const tagged = tag_room_tiles({
            rect,
            unit_px,
            neighbor_rects,
        });
        const tiles = collapse_room_tiles(tagged.tiles, tagged.cols, tagged.rows, tileset, rng);
        out.set(chamber.section_id, {
            theme_id,
            tileset_id: tileset.id,
            unit_px,
            origin_x: rect.x,
            origin_y: rect.y,
            cols: tagged.cols,
            rows: tagged.rows,
            tiles,
        });
    }
    return out;
}
