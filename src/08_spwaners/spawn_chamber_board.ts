import { pipe } from "remeda";
import type { entity_manager_definition } from "../02_engine/entity_manager";
import { rng_definition } from "../02_engine/rng";
import { with_location } from "../04_builders/with_location";
import { with_representation } from "../04_builders/with_representation";
import { with_view } from "../04_builders/with_view";
import { with_view_membership } from "../04_builders/with_view_membership";
import { with_board_game_box_section, with_board_game_chamber_section } from "../04_builders/with_board_game_section";
import { with_board_game_piece } from "../04_builders/with_board_game_piece";
import { with_board_game_champion } from "../04_builders/with_board_game_champion";
import { with_board_game_combat } from "../04_builders/with_board_game_combat";
import type { board_game_mana_color_type } from "../01_types/boardgame/board_game_combat_types";
import type { board_game_key_id_type } from "../01_types/boardgame/dungeon_door_types";
import type { board_game_piece_type, board_game_portal_color_type } from "../01_types/boardgame/board_game_types";
import { boardgame001_champions } from "../07_data/boardgame001_champions";
import type { resolved_level_type, resolved_roster_slot_type } from "../01_types/level/level_definition";
import { board_game_mana_hex, default_resource_spawn_weights, empty_board_game_mana } from "../03_helpers/boardgame/mana_colors";
import { generate_chamber_dungeon } from "../03_helpers/boardgame/generate_chamber_dungeon";
import { place_chamber_portals } from "../03_helpers/boardgame/place_chamber_portals";
import { dress_chambers } from "../03_helpers/boardgame/dress_chambers";
import { random_point_in_rects } from "../03_helpers/boardgame/chamber_geometry";
import { with_dungeon_passages } from "../04_builders/with_dungeon_passages";
import { with_dungeon_doors } from "../04_builders/with_dungeon_doors";
import { with_board_view } from "../04_builders/with_board_view";
import { place_dungeon_doors } from "../03_helpers/boardgame/place_dungeon_doors";
import { sim_config } from "../../sim_config";
import { board_well_gap, focus_camera_on_world_point } from "../03_helpers/boardgame/board_camera";

import { champion_card_gap, champion_card_h, champion_card_w } from "../03_helpers/boardgame/champion_card_layout";
import { champion_portrait_asset_id } from "../03_helpers/boardgame/champion_portraits";
import { default_champion_behavior } from "../03_helpers/boardgame/champion_behavior";
import { hand_card_h } from "../03_helpers/boardgame/hand_cards";
import { attach_mana_chip_fire } from "../03_helpers/fx/mana_chip_fire";

const layout_gap = board_well_gap;
const player_box_h = 72;
const player_box_gap = 16;
const scenery_radius = 14;
const marker_radius = 22;
const p1_color = "#1a8cff";
const p2_color = "#ff3355";
const scenery_chip_label = "1";

const mana_color_cycle: board_game_mana_color_type[] = ["red", "green", "blue", "purple", "yellow"];

const players = [
    { id: "p1", color: p1_color, side: "left" as const },
    { id: "p2", color: p2_color, side: "right" as const },
];

function fallback_roster(): resolved_roster_slot_type[] {
    return boardgame001_champions.map((c) => ({
        player_id: c.player_id,
        slot: c.slot,
        champion_id: c.champion_id,
        template_id: c.name,
        name: c.name,
        move_ids: c.move_ids,
    }));
}

function roster_for_level(level?: resolved_level_type): resolved_roster_slot_type[] {
    return level ? [...level.roster] : fallback_roster();
}

function slots_for_player(roster: readonly resolved_roster_slot_type[], player_id: string): resolved_roster_slot_type[] {
    return roster.filter((row) => row.player_id === player_id);
}

function combat_tunables(level?: resolved_level_type) {
    const bg = sim_config.boardgame003 ?? sim_config.boardgame;
    const t = level?.tunables ?? {};
    return {
        player_life: t.player_life ?? bg?.player_life ?? 20,
        champion_life: t.champion_life ?? bg?.champion_life ?? 12,
        champion_base_ap: t.champion_base_ap ?? bg?.champion_base_ap ?? 3,
        weights: bg?.resource_spawn ?? default_resource_spawn_weights(),
        initial_mana: t.initial_board_mana ?? bg?.initial_board_mana ?? 10,
        room_count: t.room_count ?? sim_config.boardgame003?.room_count ?? 33,
        board_width: sim_config.boardgame003?.board_width ?? 1430,
        board_height: sim_config.boardgame003?.board_height ?? 936,
        unit_px: sim_config.boardgame003?.unit_px ?? 40,
        portal_min_hops: t.portal_min_hops ?? sim_config.boardgame003?.portal_min_hops ?? 5,
        portal_group_sizes: t.portal_group_sizes ?? sim_config.boardgame003?.portal_group_sizes ?? [2, 3],
        door_count: t.door_count ?? 2,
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
        key_id?: board_game_key_id_type;
        icon_asset_id?: string;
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
            key_id: opts.key_id,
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
            { x, y, space: "world" },
        ),
    );
    if (piece_type === "mana_chip" && opts.mana_color) {
        attach_mana_chip_fire(entity, opts.mana_color);
    }
}

export function spawn_chamber_board(
    manager: entity_manager_definition,
    canvas_w: number,
    canvas_h: number,
    rng: rng_definition,
    level?: resolved_level_type,
) {
    const tunables = combat_tunables(level);
    const roster = roster_for_level(level);
    const max_slots = Math.max(1, ...players.map((player) => slots_for_player(roster, player.id).length));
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

    const champ_column_h = champion_card_h * max_slots + champion_card_gap * Math.max(0, max_slots - 1);
    const stack_h = player_box_h + player_box_gap + champ_column_h;
    const mid_y = Math.min(canvas_h / 2, canvas_h - (hand_card_h + 48) - stack_h / 2);
    const stack_top = mid_y - stack_h / 2;
    const champ_column_top = stack_top + player_box_h + player_box_gap;
    const player_boxes: Record<string, { x: number; y: number; w: number; h: number }> = {};
    const board_w = tunables.board_width;
    const board_h = tunables.board_height;
    const board_center = { x: board_w / 2, y: board_h / 2 };

    for (const player of players) {
        const col_x = player.side === "left" ? layout_gap + champion_card_w / 2 : canvas_w - layout_gap - champion_card_w / 2;

        player_boxes[player.id] = {
            x: col_x - champion_card_w / 2,
            y: stack_top,
            w: champion_card_w,
            h: player_box_h,
        };

        const player_roster = slots_for_player(roster, player.id);
        for (let i = 0; i < player_roster.length; i++) {
            const row = player_roster[i];
            const section_id = `champ_${player.id}_${row.slot}`;
            const cx = col_x;
            const cy = champ_column_top + champion_card_h / 2 + i * (champion_card_h + champion_card_gap);

            pipe(
                manager.spawn(),
                with_location(cx, cy, 0),
                with_board_game_box_section(section_id, "champion_home", cx, cy, champion_card_w, champion_card_h),
                with_board_game_champion({
                    champion_id: row.champion_id,
                    player_id: player.id,
                    slot: row.slot,
                    name: row.name,
                    life_points: tunables.champion_life,
                    life_points_max: tunables.champion_life,
                    base_ap: tunables.champion_base_ap,
                    mana: empty_board_game_mana(),
                    keys: [],
                    move_ids: [...row.move_ids],
                    statuses: [],
                    behavior: default_champion_behavior(player.id),
                }),
                with_view_membership(main_view.id),
            );
        }
    }

    const dungeon = generate_chamber_dungeon(rng, board_center, board_w, board_h, tunables.room_count, tunables.unit_px);

    pipe(manager.spawn(), with_dungeon_passages({ passages: dungeon.passages }));
    const door_seed = (level?.map_seed ?? 55) + 41;
    const placed_doors = place_dungeon_doors(dungeon.chambers, dungeon.start_room_id, new rng_definition(door_seed), tunables.door_count);
    pipe(manager.spawn(), with_dungeon_doors({ doors: placed_doors.map((row) => row.door) }));
    pipe(
        manager.spawn(),
        with_board_view({
            world_x: 0,
            world_y: 0,
            world_w: board_w,
            world_h: board_h,
        }),
    );

    const portal_seed = (level?.map_seed ?? 55) + 17;
    const portals = place_chamber_portals(dungeon.chambers, new rng_definition(portal_seed), {
        group_sizes: tunables.portal_group_sizes,
        min_hops: tunables.portal_min_hops,
        avoid_section_id: dungeon.start_room_id,
    });
    const portal_by_room = new Map<string, board_game_portal_color_type>();
    for (const portal of portals) {
        portal_by_room.set(portal.section_id, portal.color);
    }

    const theme_rng = new rng_definition((level?.map_seed ?? 55) + 91);
    const dressings = dress_chambers(dungeon.chambers, tunables.unit_px, theme_rng);

    for (const chamber of dungeon.chambers) {
        const dressing = dressings.get(chamber.section_id);
        pipe(
            manager.spawn(),
            with_location(chamber.center.x, chamber.center.y, 0),
            with_board_game_chamber_section(
                chamber.section_id,
                "board_cell",
                "room",
                chamber.center.x,
                chamber.center.y,
                chamber.rects,
                chamber.neighbor_section_ids,
                portal_by_room.get(chamber.section_id),
                dressing?.theme_id,
                dressing,
            ),
            with_view_membership(main_view.id),
        );
    }

    const start_chamber = dungeon.chambers.find((c) => c.section_id === dungeon.start_room_id);
    const start_center = start_chamber?.center ?? board_center;

    let gem_index = 0;
    const walkable = dungeon.chambers;
    const cell_order = walkable.map((_, i) => i);
    for (let i = cell_order.length - 1; i > 0; i--) {
        const j = rng.generate_int(0, i);
        const tmp = cell_order[i];
        cell_order[i] = cell_order[j];
        cell_order[j] = tmp;
    }
    const board_scenery = Math.min(tunables.initial_mana, walkable.length);
    for (let n = 0; n < board_scenery; n++) {
        const chamber = walkable[cell_order[n]];
        if (chamber.section_id === dungeon.start_room_id) continue;
        const p = random_point_in_rects(chamber.rects, rng, 12);
        const mana_color = mana_color_cycle[gem_index % mana_color_cycle.length];
        gem_index++;
        spawn_board_game_disc_piece(
            manager,
            main_view.id,
            chamber.section_id,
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

    for (const placed of placed_doors) {
        const chamber = walkable.find((c) => c.section_id === placed.key_section_id);
        if (!chamber) continue;
        const p = random_point_in_rects(chamber.rects, rng, 14);
        spawn_board_game_disc_piece(manager, main_view.id, chamber.section_id, "key_chip", p.x, p.y, scenery_radius + 2, "#e6c21a", {
            shape: "triangle",
            border_color: "#7a5a00",
            font_color: "#1a1410",
            label: "K",
            can_pick: true,
            key_id: placed.door.key_id,
        });
    }

    let marker_offset = 0;
    for (const player of players) {
        for (const row of slots_for_player(roster, player.id)) {
            const home_section_id = `champ_${player.id}_${row.slot}`;
            const p = random_point_in_rects(
                start_chamber?.rects ?? [{ x: start_center.x - 20, y: start_center.y - 20, w: 40, h: 40 }],
                rng,
                10 + marker_offset,
            );
            marker_offset++;
            spawn_board_game_disc_piece(
                manager,
                main_view.id,
                dungeon.start_room_id,
                "champion_marker",
                p.x,
                p.y,
                marker_radius,
                "#1c1814",
                {
                    shape: "circle",
                    border_color: player.color,
                    font_color: "#ffffff",
                    label: row.slot,
                    icon_asset_id: champion_portrait_asset_id(row.champion_id, row.name),
                    content_scale: 2.5,
                    champion_id: row.champion_id,
                    home_section_id,
                    owner_player_id: player.id,
                    can_pick: true,
                },
            );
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

    focus_camera_on_world_point(manager, start_center.x, start_center.y);

    return {
        main_view_id: main_view.id,
        start_cell_id: dungeon.start_room_id,
        rooms: dungeon.chambers.length,
        passages: dungeon.passages.length,
    };
}
