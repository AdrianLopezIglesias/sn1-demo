import { pipe } from "remeda";
import type { entity_manager_definition } from "../02_engine/entity_manager";
import { rng_definition } from "../02_engine/rng";
import { with_location } from "../04_builders/with_location";
import { with_representation } from "../04_builders/with_representation";
import { with_view } from "../04_builders/with_view";
import { with_view_membership } from "../04_builders/with_view_membership";
import { with_board_game_chamber_section } from "../04_builders/with_board_game_section";
import { with_board_game_piece } from "../04_builders/with_board_game_piece";
import { with_board_game_champion } from "../04_builders/with_board_game_champion";
import { with_dungeon_passages } from "../04_builders/with_dungeon_passages";
import { with_board_view } from "../04_builders/with_board_view";
import { with_explore_session } from "../04_builders/with_explore_session";
import { with_explore_inventory } from "../04_builders/with_explore_inventory";
import { with_explore_challenge } from "../04_builders/with_explore_challenge";
import { with_explore_fountain } from "../04_builders/with_explore_fountain";
import { with_explore_vitals } from "../04_builders/with_explore_vitals";
import { with_explore_reveal } from "../04_builders/with_explore_reveal";
import { refresh_explore_reveal } from "../03_helpers/boardgame/explore_reveal";
import type { resolved_level_type } from "../01_types/level/level_definition";
import { champion_template_by_id } from "../07_data/boardgame001_champions";
import { empty_board_game_mana } from "../03_helpers/boardgame/mana_colors";
import { dress_chambers } from "../03_helpers/boardgame/dress_chambers";
import { create_explore_map } from "../03_helpers/boardgame/create_explore_map";
import { spawn_explore_floor_item } from "../03_helpers/boardgame/explore_item_floor";
import { spawn_explore_fountain_markers, spawn_explore_toll_markers } from "../03_helpers/boardgame/spawn_explore_feature_marker";
import { champion_portrait_asset_id } from "../03_helpers/boardgame/champion_portraits";
import { focus_camera_on_world_point } from "../03_helpers/boardgame/board_camera";
import { sim_config } from "../../sim_config";
const marker_radius = 22;
const p1_color = "#1a8cff";

function explore_tunables(level?: resolved_level_type) {
    const cfg = sim_config.boardgame005;
    const t = level?.tunables ?? {};
    return {
        room_count: t.room_count ?? cfg.room_count,
        board_width: cfg.board_width,
        board_height: cfg.board_height,
        unit_px: cfg.unit_px,
        champion_life: t.champion_life ?? cfg.champion_life,
        champion_base_ap: t.champion_base_ap ?? cfg.champion_base_ap,
        inventory_weight: t.inventory_weight ?? cfg.inventory_weight,
        item_count: t.initial_item_count ?? cfg.initial_item_count,
        diamond_count: t.diamond_count ?? cfg.diamond_count,
        challenge_count: t.challenge_count ?? cfg.challenge_count,
        fountain_count: t.fountain_count ?? cfg.fountain_count,
        vital_base: t.vital_base ?? cfg.vital_base,
        vision_range: t.vision_range ?? cfg.vision_range,
    };
}

export function spawn_explore_house(
    manager: entity_manager_definition,
    canvas_w: number,
    canvas_h: number,
    rng: rng_definition,
    level?: resolved_level_type,
) {
    const tunables = explore_tunables(level);
    const roster = level?.roster[0];
    const template_id = roster?.template_id ?? "wall";
    const template = champion_template_by_id(template_id);
    const champion_id = roster?.champion_id ?? "p1_c1";
    const name = roster?.name ?? template?.name ?? "wall";

    const map_view = pipe(
        manager.spawn(),
        with_view({
            name: "map",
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

    const plan = create_explore_map(rng, {
        board_width: tunables.board_width,
        board_height: tunables.board_height,
        room_count: tunables.room_count,
        unit_px: tunables.unit_px,
        item_count: tunables.item_count,
        diamond_count: tunables.diamond_count,
        challenge_count: tunables.challenge_count,
        fountain_count: tunables.fountain_count,
        vital_base: tunables.vital_base,
    });
    const challenge_by_room = new Map(plan.challenges.map((row) => [row.section_id, row]));
    const fountain_by_room = new Map(plan.fountains.map((row) => [row.section_id, row.restore_colors]));

    pipe(manager.spawn(), with_dungeon_passages({ passages: plan.dungeon.passages }));
    pipe(
        manager.spawn(),
        with_board_view({
            world_x: 0,
            world_y: 0,
            world_w: tunables.board_width,
            world_h: tunables.board_height,
        }),
    );

    const theme_rng = new rng_definition((level?.map_seed ?? 55) + 91);
    const dressings = dress_chambers(plan.dungeon.chambers, tunables.unit_px, theme_rng);

    for (const chamber of plan.dungeon.chambers) {
        const dressing = dressings.get(chamber.section_id);
        const room = pipe(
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
                undefined,
                dressing?.theme_id,
                dressing,
            ),
            with_view_membership(map_view.id),
            with_explore_reveal("blackmask"),
        );
        const challenge = challenge_by_room.get(chamber.section_id);
        if (challenge) {
            with_explore_challenge({
                template_id: challenge.template_id,
                tolls: challenge.tolls,
            })(room);
            spawn_explore_toll_markers(manager, chamber.section_id, chamber.center.x, chamber.center.y - 22, map_view.id, challenge.tolls);
        } else {
            const restore_colors = fountain_by_room.get(chamber.section_id);
            if (restore_colors) {
                with_explore_fountain(restore_colors)(room);
                spawn_explore_fountain_markers(
                    manager,
                    chamber.section_id,
                    chamber.center.x,
                    chamber.center.y - 22,
                    map_view.id,
                    restore_colors,
                );
            }
        }
    }

    for (const item of plan.items) {
        spawn_explore_floor_item(manager, item.section_id, item.item_id, item.x, item.y, map_view.id, {
            name: item.name,
            size: item.size,
            vital_mods: item.vital_mods,
            carry_weight: item.carry_weight,
        });
    }

    const start_chamber = plan.dungeon.chambers.find((c) => c.section_id === plan.dungeon.start_room_id);
    const start_center = start_chamber?.center ?? {
        x: tunables.board_width / 2,
        y: tunables.board_height / 2,
    };

    pipe(
        manager.spawn(),
        with_board_game_champion({
            champion_id,
            player_id: "p1",
            slot: roster?.slot ?? "C1",
            name,
            life_points: tunables.champion_life,
            life_points_max: tunables.champion_life,
            base_ap: tunables.champion_base_ap,
            mana: empty_board_game_mana(),
            keys: [],
            move_ids: template ? [...template.move_ids] : [],
            statuses: [],
            behavior: null,
            vision_range: tunables.vision_range,
        }),
        with_explore_inventory(tunables.inventory_weight),
        with_explore_vitals(tunables.vital_base),
    );

    pipe(
        manager.spawn(),
        with_location(start_center.x, start_center.y, 0),
        with_board_game_piece(plan.dungeon.start_room_id, "champion_marker", marker_radius, {
            can_pick: false,
            champion_id,
            owner_player_id: "p1",
        }),
        with_view_membership(map_view.id),
        with_representation(
            {
                kind: "boardGameDisc",
                size: marker_radius,
                content_scale: 2.5,
                shape: "circle",
                fill_color: "#1c1814",
                border_color: p1_color,
                font_color: "#ffffff",
                label: name.slice(0, 2),
                icon_asset_id: champion_portrait_asset_id(champion_id, name),
            },
            { x: start_center.x, y: start_center.y, space: "world" },
        ),
    );

    pipe(
        manager.spawn(),
        with_explore_session({
            explorer_champion_id: champion_id,
            status_text: `${name} stands at the fountain.`,
            lost: false,
            observed_feature: null,
            selected_section_id: plan.dungeon.start_room_id,
            start_section_id: plan.dungeon.start_room_id,
            banked_score: 0,
            score_target: plan.items.filter((item) => item.item_id === "diamond").length,
        }),
    );

    refresh_explore_reveal(manager);
    focus_camera_on_world_point(manager, start_center.x, start_center.y);

    return {
        map_view_id: map_view.id,
        start_room_id: plan.dungeon.start_room_id,
        rooms: plan.dungeon.chambers.length,
        items: plan.items.length,
    };
}
