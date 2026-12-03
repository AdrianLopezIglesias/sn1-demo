import { pipe } from "remeda";
import type { entity_manager_definition } from "../02_engine/entity_manager";
import type { rng_definition } from "../02_engine/rng";
import { with_view } from "../04_builders/with_view";
import { with_location } from "../04_builders/with_location";
import { with_word_grid } from "../04_builders/with_word_grid";
import { with_word_grid_champion } from "../04_builders/with_word_grid_champion";
import { word_grid_champions, liked_words_for_player, all_liked_words } from "../07_data/word_grid_champions";
import { build_playable_grid } from "../03_helpers/wordgrid/build_word_grid";
import { empty_mana, mana_colors } from "../03_helpers/wordgrid/mana_colors";
import { word_grid_card_h, word_grid_card_w } from "../03_helpers/wordgrid/word_grid_hud";
import { sim_config } from "../../sim_config";

const champion_w = word_grid_card_w;
const champion_h = word_grid_card_h;
const champion_gap = 16;
const layout_gap = 40;

export function spawn_word_grid(manager: entity_manager_definition, canvas_w: number, canvas_h: number, rng: rng_definition): void {
    const cfg = sim_config.word_grid;
    const rows = cfg.rows;
    const cols = cfg.cols;
    const cell_size = cfg.cell_size;
    const gap = cfg.gap;
    const min_matchable = cfg.min_matchable;

    pipe(
        manager.spawn(),
        with_view({
            name: "main",
            x: 0,
            y: 0,
            width: canvas_w,
            height: canvas_h,
            displaying: true,
            active: true,
            zIndex: 0,
            draw_chrome: false,
        }),
    );

    const grid_w = cols * cell_size + Math.max(0, cols - 1) * gap;
    const grid_h = rows * cell_size + Math.max(0, rows - 1) * gap;
    const box_pad = 28;
    const box_w = grid_w + box_pad * 2;
    const box_h = grid_h + box_pad * 2 + 36;
    const champ_column_h = champion_h * 3 + champion_gap * 2;
    const total_w = champion_w + layout_gap + box_w + layout_gap + champion_w;
    const origin_x = (canvas_w - total_w) / 2;
    const mid_y = canvas_h / 2;
    const box_x = origin_x + champion_w + layout_gap;
    const box_y = mid_y - box_h / 2;
    const grid_origin_x = box_x + box_pad;
    const grid_origin_y = box_y + box_pad + 28;

    const cells = build_playable_grid(rng, liked_words_for_player("p1"), rows, cols, min_matchable, all_liked_words());

    pipe(
        manager.spawn(),
        with_word_grid({
            rows,
            cols,
            origin_x: grid_origin_x,
            origin_y: grid_origin_y,
            cell_size,
            gap,
            cells,
            current_player_id: "p1",
            selection: null,
            is_pointer_down: false,
            bounce: null,
            resolve: null,
            fx_rings: [],
            mana_drops: [],
            float_texts: [],
            status_text: "p1 to play",
            mana_colors: mana_colors,
            life_points: {
                p1: sim_config.word_grid.starting_life,
                p2: sim_config.word_grid.starting_life,
            },
            winner: null,
            pending_move: null,
        }),
    );

    const champ_column_top = mid_y - champ_column_h / 2;
    for (const def of word_grid_champions) {
        const slot_index = def.slot === "C1" ? 0 : def.slot === "C2" ? 1 : 2;
        const col_x = def.player_id === "p1" ? origin_x : origin_x + champion_w + layout_gap + box_w + layout_gap;
        const cy = champ_column_top + slot_index * (champion_h + champion_gap);
        pipe(
            manager.spawn(),
            with_location(col_x, cy, 0),
            with_word_grid_champion({
                champion_id: def.champion_id,
                player_id: def.player_id,
                slot: def.slot,
                name: def.name,
                liked_words: [...def.liked_words],
                mana: empty_mana(),
            }),
        );
    }
}
