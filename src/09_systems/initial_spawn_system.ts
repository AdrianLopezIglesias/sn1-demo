import { pipe } from "remeda";
import type { system_type } from "../02_engine/tick_engine";
import type { entity_manager_definition } from "../02_engine/entity_manager";
import { input_manager_definition } from "../02_engine/input_manager";
import type { game_mode_type } from "../02_engine/game_mode";
import { with_game_state } from "../04_builders/with_game_state";
import { with_attention_state } from "../04_builders/with_attention_state";
import { with_player } from "../04_builders/with_player";
import { with_team_zone_memory } from "../04_builders/with_team_zone_memory";
import { with_keyboard_input } from "../04_builders/with_keyboard_input";
import { with_camera } from "../04_builders/with_camera";
import { with_player_abilities } from "../04_builders/with_player_abilities";
import { with_command_queue } from "../10_draw/with_command_queue";
import { with_event_queue } from "../04_builders/with_event_queue";
import { with_location } from "../04_builders/with_location";
import { with_button } from "../04_builders/with_button";
import { with_rts2_dock } from "../04_builders/with_rts2_dock";
import { with_representation } from "../04_builders/with_representation";
import { with_sticky } from "../04_builders/with_sticky";
import { with_levitating } from "../04_builders/with_levitating";
import { with_sprite_animator } from "../04_builders/with_sprite_animator";
import { with_view } from "../04_builders/with_view";
import { with_view_membership } from "../04_builders/with_view_membership";
import { with_sprite_preview } from "../04_builders/with_sprite_preview";
import type { team_id_type } from "../01_types/components/team_component";
import { rts2_director_profile_ids } from "../01_types/rts2/rts2_director";
import { sim_config, apply_attention_map_size } from "../../sim_config";
import { gem_asset_ids } from "../12_assets/asset_catalog";
import { apply_sprite_preview_to_entity } from "../03_helpers/sprite/apply_sprite_preview";
import { spawn_board_game } from "../08_spwaners/spawn_board_game";
import { spawn_chamber_board } from "../08_spwaners/spawn_chamber_board";
import { spawn_explore_house } from "../08_spwaners/spawn_explore_house";
import { spawn_god_sim } from "../08_spwaners/spawn_god_sim";
import { spawn_god_sim002 } from "../08_spwaners/spawn_god_sim002";
import { spawn_dialog001 } from "../08_spwaners/spawn_dialog001";
import { spawn_telenovela001 } from "../08_spwaners/spawn_telenovela001";
import { is_packed_scene_id, packed_scenes } from "../16_scenes/packed_scenes";
import { spawn_scene_shell } from "../16_scenes/spawn_scene_shell";
import { spawn_word_grid } from "../08_spwaners/spawn_word_grid";
import { spawn_test_fx_grid } from "../08_spwaners/spawn_test_fx_grid";
import { create_match_flow } from "../03_helpers/boardgame/match_flow";
import { rng_definition } from "../02_engine/rng";
import type { resolved_level_type } from "../01_types/level/level_definition";

export class initial_spawn_system_definition implements system_type {
    private done = false;

    constructor(
        private canvas: HTMLCanvasElement,
        private game_mode: game_mode_type | string,
        private resolved_level?: resolved_level_type,
    ) {}

    update(manager: entity_manager_definition, rng: rng_definition): void {
        if (this.done) return;
        this.done = true;

        if (manager.query(["player"]).length > 0) {
            document.title = this.game_mode === "rts2" ? "sn1 · rts2" : document.title;
            this.bind_keyboard(manager);
            return;
        }

        if (is_packed_scene_id(this.game_mode)) {
            const packed = packed_scenes[this.game_mode];
            spawn_scene_shell(manager, this.canvas, `sn1 · ${packed.id}`);
            packed.spawn_world(manager, this.canvas);
            return;
        }

        if (this.game_mode === "blank") {
            this.spawn_blank(manager);
            return;
        }

        if (this.game_mode === "test-fx") {
            this.spawn_test_fx(manager);
            return;
        }

        if (this.game_mode === "boardgame-001") {
            this.spawn_boardgame(manager);
            return;
        }

        if (this.game_mode === "boardgame-002") {
            this.spawn_word_grid_scene(manager, rng);
            return;
        }

        if (this.game_mode === "boardgame-003") {
            this.spawn_chamber_board_scene(manager, rng);
            return;
        }

        if (this.game_mode === "boardgame-005") {
            this.spawn_explore_house_scene(manager, rng);
            return;
        }

        if (this.game_mode === "godsim") {
            this.spawn_god_sim_scene(manager);
            return;
        }

        if (this.game_mode === "godsim-002") {
            this.spawn_god_sim002_scene(manager);
            return;
        }

        if (this.game_mode === "dialog-001") {
            this.spawn_dialog001_scene(manager);
            return;
        }

        if (this.game_mode === "telenovela-001") {
            this.spawn_telenovela001_scene(manager);
            return;
        }

        if (this.game_mode === "attention") {
            apply_attention_map_size();
        }

        const attention_mode = this.game_mode === "attention";
        document.title = this.game_mode === "rts2" ? "sn1 · rts2" : attention_mode ? "Quiet Warden · sn1" : "sn1";

        const game_state_ent = manager.spawn();
        pipe(game_state_ent, with_game_state("in-progress"));
        if (attention_mode) {
            with_attention_state(0)(game_state_ent);
        }

        const team_colors = attention_mode
            ? ["#d4b896", "#c47878", "#33FF33", "#FFFF33", "#FF33FF", "#33FFFF"]
            : ["#ff6060ff", "#a5a5ffff", "#33FF33", "#FFFF33", "#FF33FF", "#33FFFF"];

        const num_players =
            this.game_mode === "rts2"
                ? Math.min(6, Math.max(1, sim_config.rts2.num_players))
                : Math.min(6, Math.max(2, sim_config.num_players));

        for (let i = 0; i < num_players; i++) {
            const t_id = `P${i + 1}` as team_id_type;
            const player_ent = manager.spawn();
            with_player(
                t_id,
                team_colors[i],
                this.game_mode === "rts2" && i === 0 ? rts2_director_profile_ids.next : undefined,
            )(player_ent);
            with_team_zone_memory()(player_ent);

            if (i === 0) {
                with_keyboard_input()(player_ent);
                if (attention_mode) {
                    const cam_x = Math.max(0, (sim_config.map_width - this.canvas.width) / 2);
                    const cam_y = Math.max(0, (sim_config.map_height - this.canvas.height) / 2);
                    with_camera(cam_x, cam_y, 12, 1)(player_ent);
                    with_player_abilities(0)(player_ent);
                } else {
                    with_camera(0, 0, 15)(player_ent);
                }

                if (player_ent.components.keyboard_input) {
                    new input_manager_definition(player_ent.components.keyboard_input, this.canvas);
                }
            }
        }

        pipe(manager.spawn(), with_command_queue());
        pipe(manager.spawn(), with_event_queue());

        if (this.game_mode === "rts") {
            pipe(manager.spawn(), with_location(100, 10, 0), with_button(200, 50, "spawn_character", "one-time", 100, {}, "Spawn Unit"));
        }

        if (this.game_mode === "rts2") {
            pipe(manager.spawn(), with_rts2_dock());
        }
    }

    private spawn_blank(manager: entity_manager_definition): void {
        document.title = "sn1 · blank";

        pipe(manager.spawn(), with_game_state("in-progress"));

        const player_ent = manager.spawn();
        with_player("p1" as team_id_type, "#a5a5ffff")(player_ent);
        with_keyboard_input()(player_ent);
        with_camera(0, 0, 15)(player_ent);

        if (player_ent.components.keyboard_input) {
            new input_manager_definition(player_ent.components.keyboard_input, this.canvas);
        }

        pipe(manager.spawn(), with_command_queue());
        pipe(manager.spawn(), with_event_queue());

        const main_view = pipe(
            manager.spawn(),
            with_view({
                name: "main",
                x: 0,
                y: 0,
                width: this.canvas.width,
                height: this.canvas.height,
                displaying: true,
                active: true,
                zIndex: 0,
                draw_chrome: false,
            }),
        );

        const panel_w = 480;
        const panel_h = 360;
        const panel_x = (this.canvas.width - panel_w) / 2;
        const panel_y = (this.canvas.height - panel_h) / 2;

        const demo_view = pipe(
            manager.spawn(),
            with_view({
                name: "demo_panel",
                x: panel_x,
                y: panel_y,
                width: panel_w,
                height: panel_h,
                displaying: false,
                active: false,
                zIndex: 100,
                draw_chrome: true,
                background: "#000000",
                border: "#ffffff",
                draggable: true,
                drag_bar_height: 40,
            }),
        );

        const preview_x = panel_x + panel_w / 2;
        const preview_y = panel_y + 130;
        const preview_ent = pipe(
            manager.spawn(),
            with_location(preview_x, preview_y, 0),
            with_view_membership(demo_view.id),
            with_sprite_preview(0, 112),
            with_representation(
                {
                    kind: "rect",
                    width: 112,
                    height: 112,
                    color: "#222222",
                    stroke_color: "#666666",
                },
                preview_x,
                preview_y,
            ),
        );
        apply_sprite_preview_to_entity(preview_ent);

        const nav_w = 90;
        const nav_h = 36;
        const nav_y = panel_y + panel_h - 100;
        pipe(
            manager.spawn(),
            with_location(panel_x + 40, nav_y, 0),
            with_button(nav_w, nav_h, "sprite_preview_step", "one-time", 8, { delta: -1 }, "Prev", "#ffffff"),
            with_view_membership(demo_view.id),
        );
        pipe(
            manager.spawn(),
            with_location(panel_x + panel_w - 40 - nav_w, nav_y, 0),
            with_button(nav_w, nav_h, "sprite_preview_step", "one-time", 8, { delta: 1 }, "Next", "#ffffff"),
            with_view_membership(demo_view.id),
        );

        const close_w = 120;
        const close_h = 40;
        pipe(
            manager.spawn(),
            with_location(panel_x + (panel_w - close_w) / 2, panel_y + panel_h - close_h - 20, 0),
            with_button(close_w, close_h, "close_view", "one-time", 10, { name: "demo_panel" }, "Close", "#ffffff"),
            with_view_membership(demo_view.id),
        );

        const card_x = this.canvas.width * 0.5;
        const card_y = this.canvas.height * 0.5;

        const card = pipe(
            manager.spawn(),
            with_location(card_x, card_y, 0),
            with_view_membership(main_view.id),
            with_representation(
                {
                    kind: "sprite",
                    asset_id: "hero",
                    width: 120,
                    height: 126,
                    anchor: "center",
                },
                card_x,
                card_y,
            ),
        );

        pipe(
            manager.spawn(),
            with_location(card_x, card_y - 100, 0),
            with_sticky(card.id, 0, -100),
            with_view_membership(main_view.id),
            with_representation(
                {
                    kind: "spriteSheet",
                    sheet_id: "demo_pulse",
                    frame_index: 0,
                    width: 36,
                    height: 36,
                    anchor: "center",
                },
                card_x,
                card_y - 100,
            ),
            with_sprite_animator({ sheet_id: "demo_pulse", animation: "idle" }),
            with_levitating({
                radius_x: 0,
                radius_y: 20,
                period_ticks: 240,
                phase01: 0.25,
                edge_slowdown: 0.08,
            }),
        );

        this.spawn_random_gems(manager, 2, main_view.id);
    }

    private spawn_test_fx(manager: entity_manager_definition): void {
        document.title = "sn1 · test-fx";

        pipe(manager.spawn(), with_game_state("in-progress"));

        const player_ent = manager.spawn();
        with_player("p1" as team_id_type, "#a5a5ffff")(player_ent);
        with_keyboard_input()(player_ent);
        with_camera(0, 0, 12, 1)(player_ent);

        if (player_ent.components.keyboard_input) {
            new input_manager_definition(player_ent.components.keyboard_input, this.canvas);
        }

        pipe(manager.spawn(), with_command_queue());
        pipe(manager.spawn(), with_event_queue());

        pipe(
            manager.spawn(),
            with_view({
                name: "main",
                x: 0,
                y: 0,
                width: this.canvas.width,
                height: this.canvas.height,
                displaying: true,
                active: true,
                zIndex: 0,
                draw_chrome: false,
            }),
        );

        spawn_test_fx_grid(manager, this.canvas.width, this.canvas.height, 0);
    }

    private spawn_boardgame(manager: entity_manager_definition): void {
        document.title = "sn1 · boardgame-001";

        pipe(manager.spawn(), with_game_state("in-progress", "play", create_match_flow(["p1", "p2"])));

        const player_ent = manager.spawn();
        with_player("p1" as team_id_type, "#a5a5ffff")(player_ent);
        with_keyboard_input()(player_ent);
        with_camera(0, 0, 15, 1)(player_ent);

        if (player_ent.components.keyboard_input) {
            new input_manager_definition(player_ent.components.keyboard_input, this.canvas);
        }

        pipe(manager.spawn(), with_command_queue());
        pipe(manager.spawn(), with_event_queue());

        spawn_board_game(manager, this.canvas.width, this.canvas.height);
    }

    private spawn_chamber_board_scene(manager: entity_manager_definition, rng: rng_definition): void {
        const level = this.resolved_level;
        document.title = level ? `sn1 · ${level.id}` : "sn1 · boardgame-003";

        pipe(manager.spawn(), with_game_state("in-progress", "play", create_match_flow(["p1", "p2"])));

        const player_ent = manager.spawn();
        with_player("p1" as team_id_type, "#a5a5ffff")(player_ent);
        with_keyboard_input()(player_ent);
        with_camera(0, 0, 15, 1)(player_ent);

        if (player_ent.components.keyboard_input) {
            new input_manager_definition(player_ent.components.keyboard_input, this.canvas);
        }

        pipe(manager.spawn(), with_command_queue());
        pipe(manager.spawn(), with_event_queue());

        const map_rng = level ? new rng_definition(level.map_seed) : rng;
        spawn_chamber_board(manager, this.canvas.width, this.canvas.height, map_rng, level);
    }

    private spawn_explore_house_scene(manager: entity_manager_definition, rng: rng_definition): void {
        const level = this.resolved_level;
        document.title = level ? `sn1 · ${level.id}` : "sn1 · boardgame-005";

        pipe(manager.spawn(), with_game_state("in-progress"));

        const player_ent = manager.spawn();
        with_player("p1" as team_id_type, "#a5a5ffff")(player_ent);
        with_keyboard_input()(player_ent);
        with_camera(0, 0, 15, 1)(player_ent);

        if (player_ent.components.keyboard_input) {
            new input_manager_definition(player_ent.components.keyboard_input, this.canvas);
        }

        pipe(manager.spawn(), with_command_queue());
        pipe(manager.spawn(), with_event_queue());

        const map_rng = level ? new rng_definition(level.map_seed) : rng;
        spawn_explore_house(manager, this.canvas.width, this.canvas.height, map_rng, level);
    }

    private spawn_god_sim_scene(manager: entity_manager_definition): void {
        const level = this.resolved_level;
        document.title = level ? `sn1 · ${level.id}` : "sn1 · godsim";

        pipe(manager.spawn(), with_game_state("in-progress"));

        const player_ent = manager.spawn();
        with_player("p1" as team_id_type, "#a5a5ffff")(player_ent);
        with_keyboard_input()(player_ent);
        with_camera(0, 0, 15, 1)(player_ent);

        if (player_ent.components.keyboard_input) {
            new input_manager_definition(player_ent.components.keyboard_input, this.canvas);
        }

        pipe(manager.spawn(), with_command_queue());
        pipe(manager.spawn(), with_event_queue());

        spawn_god_sim(manager, this.canvas.width, this.canvas.height, level);
    }

    private spawn_god_sim002_scene(manager: entity_manager_definition): void {
        document.title = "sn1 · godsim-002";
        pipe(manager.spawn(), with_game_state("in-progress"));
        const player_ent = manager.spawn();
        with_player("p1" as team_id_type, "#a5a5ffff")(player_ent);
        with_keyboard_input()(player_ent);
        with_camera(0, 0, 15, 1)(player_ent);
        if (player_ent.components.keyboard_input) {
            new input_manager_definition(player_ent.components.keyboard_input, this.canvas);
        }
        pipe(manager.spawn(), with_command_queue());
        pipe(manager.spawn(), with_event_queue());
        spawn_god_sim002(manager, this.canvas.width, this.canvas.height);
    }

    private spawn_dialog001_scene(manager: entity_manager_definition): void {
        document.title = "sn1 · dialog-001";
        pipe(manager.spawn(), with_game_state("in-progress"));
        const player_ent = manager.spawn();
        with_player("p1" as team_id_type, "#a5a5ffff")(player_ent);
        with_keyboard_input()(player_ent);
        with_camera(0, 0, 15, 1)(player_ent);
        if (player_ent.components.keyboard_input) {
            new input_manager_definition(player_ent.components.keyboard_input, this.canvas);
        }
        pipe(manager.spawn(), with_command_queue());
        pipe(manager.spawn(), with_event_queue());
        spawn_dialog001(manager, this.canvas.width, this.canvas.height);
    }

    private spawn_telenovela001_scene(manager: entity_manager_definition): void {
        document.title = "sn1 · telenovela-001";
        pipe(manager.spawn(), with_game_state("in-progress"));
        const player_ent = manager.spawn();
        with_player("p1" as team_id_type, "#a5a5ffff")(player_ent);
        with_keyboard_input()(player_ent);
        with_camera(0, 0, 15, 1)(player_ent);
        if (player_ent.components.keyboard_input) {
            new input_manager_definition(player_ent.components.keyboard_input, this.canvas);
        }
        pipe(manager.spawn(), with_command_queue());
        pipe(manager.spawn(), with_event_queue());
        spawn_telenovela001(manager, this.canvas.width, this.canvas.height);
    }

    private spawn_word_grid_scene(manager: entity_manager_definition, rng: rng_definition): void {
        document.title = "sn1 · boardgame-002";

        pipe(manager.spawn(), with_game_state("in-progress"));

        const player_ent = manager.spawn();
        with_player("p1" as team_id_type, "#a5a5ffff")(player_ent);
        with_keyboard_input()(player_ent);
        with_camera(0, 0, 15, 1)(player_ent);

        if (player_ent.components.keyboard_input) {
            new input_manager_definition(player_ent.components.keyboard_input, this.canvas);
        }

        pipe(manager.spawn(), with_command_queue());
        pipe(manager.spawn(), with_event_queue());

        spawn_word_grid(manager, this.canvas.width, this.canvas.height, rng);
    }

    /** Spawn `copies_per_type` of each gem at random canvas positions. */
    private spawn_random_gems(manager: entity_manager_definition, copies_per_type: number, view_id: number): void {
        const margin = 48;
        const gem_size = 56;
        const min_x = margin;
        const max_x = Math.max(min_x + 1, this.canvas.width - margin);
        const min_y = margin;
        const max_y = Math.max(min_y + 1, this.canvas.height - margin);

        for (const asset_id of gem_asset_ids) {
            for (let i = 0; i < copies_per_type; i++) {
                const x = min_x + Math.random() * (max_x - min_x);
                const y = min_y + Math.random() * (max_y - min_y);
                pipe(
                    manager.spawn(),
                    with_location(x, y, 0),
                    with_view_membership(view_id),
                    with_representation(
                        {
                            kind: "sprite",
                            asset_id,
                            width: gem_size,
                            height: gem_size,
                            anchor: "center",
                        },
                        x,
                        y,
                    ),
                );
            }
        }
    }

    private bind_keyboard(manager: entity_manager_definition): void {
        for (const ent of manager.query(["keyboard_input"])) {
            const input = ent.components.keyboard_input;
            if (!input) continue;
            new input_manager_definition(input, this.canvas);
        }
    }
}
