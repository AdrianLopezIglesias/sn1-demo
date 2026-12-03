import { pipe } from "remeda";
import type { entity_manager_definition } from "../02_engine/entity_manager";
import { with_location } from "../04_builders/with_location";
import { with_representation } from "../04_builders/with_representation";
import { with_view } from "../04_builders/with_view";
import { with_view_membership } from "../04_builders/with_view_membership";
import { with_board_game_box_section, with_board_game_voronoi_section } from "../04_builders/with_board_game_section";
import { with_board_game_piece } from "../04_builders/with_board_game_piece";
import { with_board_game_champion } from "../04_builders/with_board_game_champion";
import { with_board_game_combat } from "../04_builders/with_board_game_combat";
import { build_voronoi_adjacency, sample_sites_in_rect } from "../03_helpers/boardgame/voronoi";
import type { board_game_mana_color_type } from "../01_types/boardgame/board_game_combat_types";
import type { board_game_piece_type } from "../01_types/boardgame/board_game_types";
import { boardgame001_champions } from "../07_data/boardgame001_champions";
import {
    board_game_mana_hex,
    default_resource_spawn_weights,
    empty_board_game_mana,
    pick_weighted_mana_color,
} from "../03_helpers/boardgame/mana_colors";
import type { rng_definition } from "../02_engine/rng";
import { sim_config } from "../../sim_config";
import { is_walkable_board_section } from "../03_helpers/boardgame/board_cells";
import { random_point_in_rects } from "../03_helpers/boardgame/chamber_geometry";

import { champion_card_gap, champion_card_h, champion_card_w } from "../03_helpers/boardgame/champion_card_layout";
import { champion_portrait_asset_id } from "../03_helpers/boardgame/champion_portraits";
import { hand_card_h } from "../03_helpers/boardgame/hand_cards";
import { attach_mana_chip_fire } from "../03_helpers/fx/mana_chip_fire";

const voronoi_board_w = 1100;
const voronoi_board_h = 720;
const layout_gap = 28;
const player_box_h = 72;
const player_box_gap = 16;
const scenery_radius = 14;
const marker_radius = 22;
const p1_color = "#1a8cff";
const p2_color = "#ff3355";
const scenery_chip_label = "1";
const scenery_on_board = 10;

const mana_color_cycle: board_game_mana_color_type[] = ["red", "green", "blue", "purple", "yellow"];

const champion_slots = ["C1", "C2", "C3"] as const;

const players = [
    { id: "p1", color: p1_color, side: "left" as const },
    { id: "p2", color: p2_color, side: "right" as const },
];

function combat_tunables() {
    const bg = sim_config.boardgame;
    return {
        player_life: bg?.player_life ?? 20,
        champion_life: bg?.champion_life ?? 12,
        champion_base_ap: bg?.champion_base_ap ?? 3,
        weights: bg?.resource_spawn ?? default_resource_spawn_weights(),
    };
}

function jitter_near(cx: number, cy: number, spread: number): { x: number; y: number } {
    return {
        x: cx + (Math.random() * 2 - 1) * spread,
        y: cy + (Math.random() * 2 - 1) * spread,
    };
}

function darken_chip(hex: string, amount = 0.45): string {
    const raw = hex.startsWith("#") ? hex.slice(1) : hex;
    if (raw.length !== 6) return "#3a2a08";
    const f = 1 - amount;
    const r = Math.max(0, Math.round(parseInt(raw.slice(0, 2), 16) * f));
    const g = Math.max(0, Math.round(parseInt(raw.slice(2, 4), 16) * f));
    const b = Math.max(0, Math.round(parseInt(raw.slice(4, 6), 16) * f));
    const h = (n: number) => n.toString(16).padStart(2, "0");
    return `#${h(r)}${h(g)}${h(b)}`;
}

function spawn_board_game_disc_piece(
    manager: entity_manager_definition,
    view_id: number,
    section_id: string,
    piece_type: board_game_piece_type,
    x: number,
    y: number,
    size: number,
    fill_color: string,
    opts: {
        shape?: "circle" | "square" | "diamond" | "triangle";
        border_color?: string;
        font_color?: string;
        label?: string;
        content_scale?: number;
        can_pick?: boolean;
        champion_id?: string;
        home_section_id?: string;
        owner_player_id?: string;
        mana_color?: board_game_mana_color_type;
        icon_asset_id?: string;
        space?: "world" | "screen";
    } = {},
) {
    const entity = pipe(
        manager.spawn(),
        with_location(x, y, 0),
        with_board_game_piece(section_id, piece_type, size, {
            can_pick: opts.can_pick ?? true,
            champion_id: opts.champion_id,
            home_section_id: opts.home_section_id,
            owner_player_id: opts.owner_player_id,
            mana_color: opts.mana_color,
        }),
        with_view_membership(view_id),
        with_representation(
            {
                kind: "boardGameDisc",
                size,
                content_scale: opts.content_scale ?? 1,
                shape: opts.shape ?? "circle",
                fill_color,
                border_color: opts.border_color ?? darken_chip(fill_color, 0.4),
                font_color: opts.font_color ?? "#ffffff",
                label: opts.label,
                icon_asset_id: opts.icon_asset_id,
            },
            { x, y, space: opts.space ?? "screen" },
        ),
    );
    if (piece_type === "mana_chip" && opts.mana_color) {
        attach_mana_chip_fire(entity, opts.mana_color);
    }
}

/**
 * p1 left homes, Voronoi center, p2 right homes.
 * All markers start on one shared central Voronoi region.
 */
export function spawn_board_game(manager: entity_manager_definition, canvas_w: number, canvas_h: number) {
    const tunables = combat_tunables();
    const main_view = pipe(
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

    const site_count = sim_config.boardgame?.voronoi_sites ?? 62;
    const champ_column_h = champion_card_h * 3 + champion_card_gap * 2;
    const stack_h = player_box_h + player_box_gap + champ_column_h;
    const total_w = champion_card_w + layout_gap + voronoi_board_w + layout_gap + champion_card_w;
    const origin_x = (canvas_w - total_w) / 2;
    const mid_y = Math.min(canvas_h / 2, canvas_h - (hand_card_h + 48) - Math.max(voronoi_board_h, stack_h) / 2);
    const stack_top = mid_y - stack_h / 2;
    const champ_column_top = stack_top + player_box_h + player_box_gap;
    const player_boxes: Record<string, { x: number; y: number; w: number; h: number }> = {};

    const board_center = {
        x: origin_x + champion_card_w + layout_gap + voronoi_board_w / 2,
        y: mid_y,
    };

    for (const player of players) {
        const col_x =
            player.side === "left"
                ? origin_x + champion_card_w / 2
                : origin_x + champion_card_w + layout_gap + voronoi_board_w + layout_gap + champion_card_w / 2;

        player_boxes[player.id] = {
            x: col_x - champion_card_w / 2,
            y: stack_top,
            w: champion_card_w,
            h: player_box_h,
        };

        for (let i = 0; i < champion_slots.length; i++) {
            const slot = champion_slots[i];
            const section_id = `champ_${player.id}_${slot}`;
            const cx = col_x;
            const cy = champ_column_top + champion_card_h / 2 + i * (champion_card_h + champion_card_gap);

            const champion_id = `${player.id}_${slot}`;
            const def = boardgame001_champions.find((c) => c.champion_id === champion_id);
            pipe(
                manager.spawn(),
                with_location(cx, cy, 0),
                with_board_game_box_section(section_id, "champion_home", cx, cy, champion_card_w, champion_card_h),
                with_board_game_champion({
                    champion_id,
                    player_id: player.id,
                    slot,
                    name: def?.name ?? champion_id,
                    life_points: tunables.champion_life,
                    life_points_max: tunables.champion_life,
                    base_ap: tunables.champion_base_ap,
                    mana: empty_board_game_mana(),
                    keys: [],
                    move_ids: def ? [...def.move_ids] : [],
                    statuses: [],
                    behavior: null,
                }),
                with_view_membership(main_view.id),
            );
        }
    }

    const sites = sample_sites_in_rect(board_center, voronoi_board_w, voronoi_board_h, site_count);
    const voronoi_ids: string[] = [];
    for (let i = 0; i < sites.length; i++) {
        voronoi_ids.push(`v${i}`);
    }

    const adjacency = build_voronoi_adjacency(sites, voronoi_ids, board_center, voronoi_board_w, voronoi_board_h);

    for (let i = 0; i < sites.length; i++) {
        const id = voronoi_ids[i];
        pipe(
            manager.spawn(),
            with_location(sites[i].x, sites[i].y, 0),
            with_board_game_voronoi_section(
                id,
                "board_cell",
                sites[i].x,
                sites[i].y,
                board_center.x,
                board_center.y,
                voronoi_board_w,
                voronoi_board_h,
                adjacency.get(id) ?? [],
            ),
            with_view_membership(main_view.id),
        );
    }

    // Start region: cell nearest board center.
    let start_cell_id = voronoi_ids[0];
    let best_d = Infinity;
    for (let i = 0; i < sites.length; i++) {
        const d = Math.hypot(sites[i].x - board_center.x, sites[i].y - board_center.y);
        if (d < best_d) {
            best_d = d;
            start_cell_id = voronoi_ids[i];
        }
    }
    const start_site = sites[voronoi_ids.indexOf(start_cell_id)];

    let gem_index = 0;
    const board_scenery = Math.min(scenery_on_board, voronoi_ids.length);
    const cell_order = voronoi_ids.map((_, i) => i);
    for (let i = cell_order.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        const tmp = cell_order[i];
        cell_order[i] = cell_order[j];
        cell_order[j] = tmp;
    }
    for (let n = 0; n < board_scenery; n++) {
        const i = cell_order[n];
        if (voronoi_ids[i] === start_cell_id) continue;
        const site = sites[i];
        const p = jitter_near(site.x, site.y, 36);
        const mana_color = mana_color_cycle[gem_index % mana_color_cycle.length];
        gem_index++;
        spawn_board_game_disc_piece(
            manager,
            main_view.id,
            voronoi_ids[i],
            "mana_chip",
            p.x,
            p.y,
            scenery_radius,
            board_game_mana_hex[mana_color],
            {
                shape: "diamond",
                label: scenery_chip_label,
                can_pick: false,
                mana_color,
            },
        );
    }

    let marker_offset = 0;
    for (const player of players) {
        for (const slot of champion_slots) {
            const home_section_id = `champ_${player.id}_${slot}`;
            const p = jitter_near(start_site.x, start_site.y, 28 + marker_offset * 4);
            marker_offset++;
            const champion_id = `${player.id}_${slot}`;
            const def = boardgame001_champions.find((c) => c.champion_id === champion_id);
            spawn_board_game_disc_piece(manager, main_view.id, start_cell_id, "champion_marker", p.x, p.y, marker_radius, "#1c1814", {
                shape: "circle",
                border_color: player.color,
                font_color: "#ffffff",
                label: slot,
                icon_asset_id: champion_portrait_asset_id(champion_id, def?.name),
                content_scale: 2.5,
                champion_id,
                home_section_id,
                owner_player_id: player.id,
                can_pick: true,
            });
        }
    }

    pipe(
        manager.spawn(),
        with_board_game_combat({
            player_life: { p1: tunables.player_life, p2: tunables.player_life },
            player_life_max: tunables.player_life,
            winner_player_id: null,
            status_text: "press 1 to start",
            pending_cast: null,
            pending_transfer: null,
            player_boxes,
            resource_spawn_weights: { ...tunables.weights },
            turn_clock: 0,
            needs_cast_check_champion_id: null,
            selected_mana_color: null,
            observed_entity: null,
        }),
    );

    return {
        main_view_id: main_view.id,
        start_cell_id,
        players: players.length,
        voronoi_cells: sites.length,
    };
}

export type spawned_mana_chip_type = {
    x: number;
    y: number;
    color: string;
};

export function spawn_one_mana_chip_on_board(
    manager: entity_manager_definition,
    rng: rng_definition,
    weights?: Record<board_game_mana_color_type, number>,
): spawned_mana_chip_type | null {
    const cells = manager
        .query(["board_game_section", "location"])
        .filter((e) => is_walkable_board_section(e.components.board_game_section!));
    if (cells.length === 0) return null;

    const views = manager.query(["view"]);
    const main = views.find((v) => v.components.view?.name === "main");
    const view_id = main?.id ?? 0;

    const cell = cells[rng.generate_int(0, cells.length - 1)];
    const s = cell.components.board_game_section!;
    const loc = cell.components.location!;
    const mana_color = pick_weighted_mana_color(weights ?? default_resource_spawn_weights(), rng);
    const color = board_game_mana_hex[mana_color];
    const p = s.kind === "chamber" ? random_point_in_rects(s.rects, rng, 10) : jitter_near(loc.x.value, loc.y.value, 40);
    spawn_board_game_disc_piece(manager, view_id, s.section_id, "mana_chip", p.x, p.y, scenery_radius, color, {
        shape: "diamond",
        label: scenery_chip_label,
        can_pick: false,
        mana_color,
        space: s.kind === "chamber" ? "world" : "screen",
    });
    return { x: p.x, y: p.y, color };
}
