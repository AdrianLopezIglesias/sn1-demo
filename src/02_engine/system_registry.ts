import type { system_type } from "./tick_engine";
import type { tick_engine_definition } from "./tick_engine";
import type { game_mode_type } from "./game_mode";
import type { scene_id_type } from "../16_scenes/scene_definition";
import type { resolved_level_type } from "../01_types/level/level_definition";

import { initial_spawn_system_definition } from "../09_systems/initial_spawn_system";
import { map_making_system_definition } from "../09_systems/map_making_system";
import { ui_system } from "../09_systems/ui_system";
import { spatial_grid_system } from "../09_systems/spatial_grid_system";
import { command_system } from "../09_systems/command_system";
import { event_system } from "../09_systems/event_system";
import { attention_event_system } from "../09_systems/attention_event_system";
import { clear_input_system } from "../09_systems/clear_input_system";
import { death_system } from "../09_systems/death_system";
import { debug_input_system } from "../09_systems/debug_input_system";
import { camera_movement_system_definition } from "../09_systems/camera_movement_system";
import { awareness_system_definition } from "../09_systems/awareness_system";
import { goal_system_definition } from "../09_systems/goal_system";
import { goal_action_system_definition } from "../09_systems/goal_action_system";
import { controllable_system_definition } from "../09_systems/controllable_system";
import { spawner_system } from "../09_systems/spawner_system";
import { attack_system_definition } from "../09_systems/attack_system";
import { projectile_system_definition } from "../09_systems/projectile_system";
import { ballistic_system_definition } from "../09_systems/ballistic_system";
import { pathfinding_system_definition } from "../09_systems/pathfinding_system";
import { steering_system_definition } from "../09_systems/steering_system";
import { animal_movement_system } from "../09_systems/animal_movement_system";
import { collision_system_definition } from "../09_systems/collision_system";
import { selection_input_system } from "../09_systems/selection_input_system";
import { drag_system } from "../09_systems/drag_system";
import { player_command_system_definition } from "../09_systems/player_command_system";
import { win_condition_system } from "../09_systems/win_condition_system";
import { zone_reporting_system_definition } from "../09_systems/zone_reporting_system";

import { draw_cozy_background_system_definition } from "../10_draw/draw_cozy_background_system";
import { draw_camera_setup_system_definition } from "../10_draw/draw_camera_setup_system";
import { draw_terrain_system_definition } from "../10_draw/draw_terrain_system";
import { draw_controllable_system_definition } from "../10_draw/draw_controllable_system";
import { draw_character_system_definition } from "../10_draw/draw_character_system";
import { draw_health_bar_system_definition } from "../10_draw/draw_health_bar_system";
import { draw_projectile_system_definition } from "../10_draw/draw_projectile_system";
import { draw_animals_system_definition } from "../10_draw/draw_animals_system";
import { draw_pointer_system_definition } from "../10_draw/draw_pointer_system";
import { draw_camera_restore_system_definition } from "../10_draw/draw_camera_restore_system";
import { draw_cursor_system_definition } from "../10_draw/draw_cursor_system";
import { draw_nav_mesh_system_definition } from "../10_draw/draw_nav_mesh_system";
import { draw_isovist_system_definition } from "../10_draw/draw_isovist_system";
import { draw_danger_heatmap_system_definition } from "../10_draw/draw_danger_heatmap_system";
import { draw_collision_system_definition } from "../10_draw/draw_collision_system";
import { draw_sight_range_system_definition } from "../10_draw/draw_sight_range_system";
import { draw_share_ranges_system_definition } from "../10_draw/draw_share_ranges_system";
import { draw_attack_range_system_definition } from "../10_draw/draw_attack_range_system";
import { draw_awareness_highlight_system_definition } from "../10_draw/draw_awareness_highlight_system";
import { draw_chunk_scores_system_definition } from "../10_draw/draw_chunk_scores_system";
import { draw_waypoints_system_definition } from "../10_draw/draw_waypoints_system";
import { draw_selection_box_system_definition } from "../10_draw/draw_selection_box_system";
import { draw_dragged_system_definition } from "../09_systems/draw_dragged_system";
import { draw_button_system_definition } from "../09_systems/draw_button_system";
import { draw_hud_system_definition } from "../10_draw/draw_hud_system";
import { draw_fx_ring_system_definition } from "../10_draw/draw_fx_ring_system";
import { draw_fx_thunder_system_definition } from "../10_draw/draw_fx_thunder_system";
import { draw_fx_float_text_system_definition } from "../10_draw/draw_fx_float_text_system";
import { draw_fx_fire_system_definition } from "../10_draw/draw_fx_fire_system";
import { fx_lifetime_system } from "../09_systems/fx_lifetime_system";
import { fx_fire_system } from "../09_systems/fx_fire_system";
import { void_click_fx_system } from "../09_systems/void_click_fx_system";
import { view_drag_system } from "../09_systems/view_drag_system";
import { sticky_system } from "../09_systems/sticky_system";
import { representation_pose_system } from "../09_systems/representation_pose_system";
import { sprite_animator_system } from "../09_systems/sprite_animator_system";
import { draw_view_layer_system_definition } from "../10_draw/draw_view_layer_system";
import { draw_world_representation_system_definition } from "../10_draw/draw_world_representation_system";
import { draw_fx_shockwave_system_definition } from "../10_draw/draw_fx_shockwave_system";
import { draw_chamber_world_system_definition } from "../10_draw/draw_chamber_world_system";
import { rts_mana_spawn_system } from "../09_systems/rts_mana_spawn_system";
import { rts_mana_pickup_system } from "../09_systems/rts_mana_pickup_system";
import { rts_mana_drop_system } from "../09_systems/rts_mana_drop_system";
import { rts_mana_unit_spawn_system } from "../09_systems/rts_mana_unit_spawn_system";
import { rts2_director_system } from "../09_systems/rts2_director_system";
import { rts2_consume_system } from "../09_systems/rts2_consume_system";
import { rts2_room_visit_system } from "../09_systems/rts2_room_visit_system";
import { rts2_sight_system } from "../09_systems/rts2_sight_system";
import { rts2_curiosity_system } from "../09_systems/rts2_curiosity_system";
import { draw_rts2_room_heatmap_system_definition } from "../10_draw/draw_rts2_room_heatmap_system";
import { draw_rts2_sight_fog_system_definition } from "../10_draw/draw_rts2_sight_fog_system";
import { harvest_call_every_ticks } from "../07_data/identities/harvest_call";
import { create_rts2_share_listen_system, rts2_harvest_call_system, rts2_mate_listen_system, rts2_mate_meeting_system, rts2_share_trade_system } from "../09_systems/rts2_share_system";
import { mate_listen_every_ticks } from "../07_data/identities/mate";
import { share_listen_every_ticks } from "../07_data/identities/share";
import { rts2_modifier_system } from "../09_systems/rts2_modifier_system";
import { rts2_season_system } from "../09_systems/rts2_season_system";
import { draw_rts2_season_cards_system_definition } from "../10_draw/draw_rts2_season_cards_system";
import { rts2_craft_system } from "../09_systems/rts2_craft_system";
import { create_rts2_recipe_scroll_system } from "../09_systems/rts2_recipe_scroll_system";
import { rts2_firm_shop_system } from "../09_systems/rts2_firm_shop_system";
import { create_rts2_start_selection_system } from "../09_systems/rts2_start_selection_system";
import { draw_mana_pip_system_definition } from "../10_draw/draw_mana_pip_system";
import { draw_rts2_mana_generator_system_definition } from "../10_draw/draw_rts2_mana_generator_system";
import { draw_rts2_crafter_system_definition } from "../10_draw/draw_rts2_crafter_system";
import { draw_base_reference_region_system_definition } from "../10_draw/draw_base_reference_region_system";
import { draw_rts2_dock_system_definition } from "../10_draw/draw_rts2_dock_system";
import { draw_rts2_clock_system_definition } from "../10_draw/draw_rts2_clock_system";
import { draw_rts2_board_system_definition } from "../10_draw/draw_rts2_board_system";
import { draw_rts2_ledger_system_definition } from "../10_draw/draw_rts2_ledger_system";
import { create_rts2_dock_input_system } from "../09_systems/rts2_dock_input_system";
import { create_first_person_toggle_system } from "../09_systems/first_person_toggle_system";
import { create_first_person_walk_system } from "../09_systems/first_person_walk_system";
import { first_person_action_reset_system, first_person_action_system } from "../09_systems/first_person_action_system";
import { draw_first_person_system_definition } from "../10_draw/draw_first_person_system";

export type { game_mode_type } from "./game_mode";

export type system_deps_type = {
    canvas: HTMLCanvasElement;
    ctx: CanvasRenderingContext2D | null;
    game_mode: game_mode_type | string;
    resolved_level?: resolved_level_type;
};

export type system_entry_type = {
    create: (deps: system_deps_type) => system_type;
    interval: number;
    priority: number;
    pausable?: boolean;
    needs_ctx?: boolean;
    render?: boolean;
    /** Picture-only helper: runs once per frame before drawing, not on every sim tick. */
    visual?: boolean;
};

export type system_group_id_type =
    | "bootstrap"
    | "core"
    | "input"
    | "sense"
    | "ai"
    | "combat"
    | "movement"
    | "rts"
    | "rts2"
    | "draw_core"
    | "draw_rts";

export function resolve_game_mode(): scene_id_type {
    return "rts2";
}

export const system_registry: Record<system_group_id_type, system_entry_type[]> = {
    bootstrap: [
        {
            create: (d) => new initial_spawn_system_definition(d.canvas, d.game_mode, d.resolved_level),
            interval: 1,
            priority: 0,
        },
        {
            create: (d) => new map_making_system_definition(d.game_mode),
            interval: 1,
            priority: 1,
        },
    ],
    core: [
        { create: () => view_drag_system, interval: 1, priority: 28, pausable: false },
        { create: () => ui_system, interval: 1, priority: 30, pausable: false },
        { create: () => spatial_grid_system, interval: 2, priority: 50 },
        { create: () => sticky_system, interval: 1, priority: 85 },
        { create: () => sprite_animator_system, interval: 1, priority: 86, visual: true },
        { create: () => representation_pose_system, interval: 1, priority: 87, visual: true },
        { create: () => death_system, interval: 1, priority: 88 },
        { create: () => fx_fire_system, interval: 1, priority: 88, visual: true },
        { create: () => fx_lifetime_system, interval: 1, priority: 89 },
        { create: () => attention_event_system, interval: 1, priority: 90 },
        { create: () => event_system, interval: 1, priority: 91 },
        { create: () => command_system, interval: 1, priority: 92 },
        { create: () => clear_input_system, interval: 1, priority: 100, pausable: false },
    ],
    input: [
        {
            create: (d) => new camera_movement_system_definition(d.canvas.width, d.canvas.height),
            interval: 1,
            priority: 90,
            pausable: false,
        },
        { create: () => void_click_fx_system, interval: 1, priority: 89, pausable: false },
        { create: () => debug_input_system, interval: 1, priority: 95, pausable: false },
    ],
    sense: [
        { create: () => new awareness_system_definition(), interval: 10, priority: 55 },
        // The map memory (memory_system, share_memory_system) is left out: nothing in rts2 reads it,
        // and sharing it between nearby teammates cost about a seventh of every tick.
    ],
    ai: [
        { create: () => spawner_system, interval: 10, priority: 60 },
        // One worker in 180 decides every tick: each busy worker still decides once per 180 ticks, without one big lump.
        // An idle worker decides on every tick, so she sets off again as soon as her last goal ends.
        { create: () => new goal_system_definition(180), interval: 1, priority: 80 },
        { create: () => new goal_action_system_definition(), interval: 3, priority: 85 },
        { create: () => new controllable_system_definition(), interval: 2, priority: 85 },
    ],
    combat: [
        { create: () => new attack_system_definition(), interval: 1, priority: 86 },
        { create: () => new projectile_system_definition(), interval: 1, priority: 87 },
        { create: () => new ballistic_system_definition(), interval: 1, priority: 87 },
    ],
    movement: [
        { create: () => new pathfinding_system_definition(), interval: 6, priority: 86 },
        { create: () => new steering_system_definition(), interval: 2, priority: 87 },
        { create: () => animal_movement_system, interval: 1, priority: 88 },
        { create: () => new collision_system_definition(), interval: 1, priority: 89 },
    ],
    rts: [
        { create: () => selection_input_system, interval: 1, priority: 45 },
        { create: () => drag_system, interval: 1, priority: 50 },
        { create: () => new zone_reporting_system_definition(), interval: 10, priority: 56 },
        { create: () => new player_command_system_definition(), interval: 1, priority: 89 },
        { create: () => win_condition_system, interval: 10, priority: 95 },
    ],
    rts2: [
        { create: () => rts2_season_system, interval: 30, priority: 59, pausable: false },
        { create: () => rts2_firm_shop_system, interval: 1, priority: 60 },
        { create: () => create_rts2_start_selection_system(), interval: 1, priority: 61, pausable: false },
        // Generators, pickup, crafting and share listening run every 5 ticks to spare the processor;
        // workers spend most of their time walking, so nobody waits on them.
        { create: () => rts_mana_spawn_system, interval: 5, priority: 61 },
        { create: () => rts_mana_pickup_system, interval: 5, priority: 62 },
        { create: () => rts_mana_drop_system, interval: 1, priority: 63 },
        { create: () => rts_mana_unit_spawn_system, interval: 1, priority: 64 },
        { create: () => rts2_director_system, interval: 45, priority: 65 },
        { create: () => rts2_consume_system, interval: 1, priority: 66 },
        { create: () => rts2_room_visit_system, interval: 60, priority: 67 },
        // Every 5 ticks: a worker can't cross a room that fast, so she still learns every room she walks into.
        { create: () => rts2_sight_system, interval: 5, priority: 67.2 },
        { create: () => rts2_curiosity_system, interval: 30, priority: 67.3 },
        { create: () => rts2_mate_listen_system, interval: mate_listen_every_ticks, priority: 69 },
        { create: () => rts2_mate_meeting_system, interval: 1, priority: 69.5 },
        { create: () => create_rts2_share_listen_system(), interval: share_listen_every_ticks, priority: 70 },
        { create: () => rts2_share_trade_system, interval: 1, priority: 71 },
        { create: () => rts2_harvest_call_system, interval: harvest_call_every_ticks, priority: 72 },
        { create: () => rts2_modifier_system, interval: 1, priority: 67 },
        { create: () => rts2_craft_system, interval: 5, priority: 68 },
        { create: () => create_rts2_recipe_scroll_system(), interval: 10, priority: 68.5 },
        {
            // F, and the click that locks the cursor; before the dock (44) and map selection (45) see the click.
            create: (d) => create_first_person_toggle_system(d.canvas),
            interval: 1,
            priority: 43,
            pausable: false,
        },
        {
            // E, the hero's action key: right before the command system (92) runs the pick it sends.
            create: () => first_person_action_system,
            interval: 1,
            priority: 91.5,
        },
        {
            // Right after the command system: her one-moment pick goal goes back to idle.
            create: () => first_person_action_reset_system,
            interval: 1,
            priority: 92.5,
        },
        {
            // Once per drawn frame, before anything is drawn: her look and walk follow real time, not sim ticks.
            create: () => create_first_person_walk_system(),
            interval: 1,
            priority: 8,
            pausable: false,
            render: true,
        },
        {
            // After the sky layer (9 to 20, resting in first person) and under the dock (22).
            create: (d) => new draw_first_person_system_definition(d.ctx!),
            interval: 1,
            priority: 20.5,
            pausable: false,
            needs_ctx: true,
            render: true,
        },
        {
            create: (d) => create_rts2_dock_input_system(d.canvas),
            interval: 1,
            priority: 44,
            pausable: false,
        },
        {
            create: (d) => new draw_chamber_world_system_definition(d.ctx!),
            interval: 1,
            priority: 11,
            pausable: false,
            needs_ctx: true,
            render: true,
        },
        {
            create: (d) => new draw_rts2_room_heatmap_system_definition(d.ctx!),
            interval: 1,
            priority: 12,
            pausable: false,
            needs_ctx: true,
            render: true,
        },
        {
            // Over everything drawn in the world (spawners, stations, other workers are representations at 19),
            // and before the camera is restored at 20, so nothing in a room she does not know shows through.
            create: (d) => new draw_rts2_sight_fog_system_definition(d.ctx!),
            interval: 1,
            priority: 19.5,
            pausable: false,
            needs_ctx: true,
            render: true,
        },
        {
            create: (d) => new draw_mana_pip_system_definition(d.ctx!),
            interval: 1,
            priority: 14,
            pausable: false,
            needs_ctx: true,
            render: true,
        },
        {
            create: (d) => new draw_rts2_mana_generator_system_definition(d.ctx!),
            interval: 1,
            priority: 15,
            pausable: false,
            needs_ctx: true,
            render: true,
        },
        {
            create: (d) => new draw_rts2_crafter_system_definition(d.ctx!),
            interval: 1,
            priority: 16,
            pausable: false,
            needs_ctx: true,
            render: true,
        },
        {
            create: (d) => new draw_base_reference_region_system_definition(d.ctx!),
            interval: 1,
            priority: 12,
            pausable: false,
            needs_ctx: true,
            render: true,
        },
        {
            create: (d) => new draw_rts2_board_system_definition(d.ctx!),
            interval: 1,
            priority: 21,
            pausable: false,
            needs_ctx: true,
            render: true,
        },
        {
            create: (d) => new draw_rts2_ledger_system_definition(d.ctx!),
            interval: 1,
            priority: 21,
            pausable: false,
            needs_ctx: true,
            render: true,
        },
        {
            create: (d) => new draw_rts2_dock_system_definition(d.ctx!),
            interval: 1,
            priority: 22,
            pausable: false,
            needs_ctx: true,
            render: true,
        },
        {
            create: (d) => new draw_rts2_season_cards_system_definition(d.ctx!),
            interval: 1,
            priority: 23,
            pausable: false,
            needs_ctx: true,
            render: true,
        },
        {
            create: (d) => new draw_rts2_clock_system_definition(d.ctx!),
            interval: 1,
            priority: 23,
            pausable: false,
            needs_ctx: true,
            render: true,
        },
    ],
    draw_core: [
        {
            create: (d) => new draw_cozy_background_system_definition(d.ctx!),
            interval: 1,
            priority: 9,
            pausable: false,
            needs_ctx: true,
        },
        {
            create: (d) => new draw_camera_setup_system_definition(d.ctx!),
            interval: 1,
            priority: 10,
            pausable: false,
            needs_ctx: true,
        },
        {
            create: (d) => new draw_terrain_system_definition(d.ctx!),
            interval: 1,
            priority: 11,
            pausable: false,
            needs_ctx: true,
        },
        {
            create: (d) => new draw_controllable_system_definition(d.ctx!),
            interval: 1,
            priority: 11,
            pausable: false,
            needs_ctx: true,
        },
        {
            create: (d) => new draw_character_system_definition(d.ctx!),
            interval: 1,
            priority: 12,
            pausable: false,
            needs_ctx: true,
        },
        {
            create: (d) => new draw_health_bar_system_definition(d.ctx!),
            interval: 1,
            priority: 13,
            pausable: false,
            needs_ctx: true,
        },
        {
            create: (d) => new draw_projectile_system_definition(d.ctx!),
            interval: 1,
            priority: 14,
            pausable: false,
            needs_ctx: true,
        },
        {
            create: (d) => new draw_animals_system_definition(d.ctx!),
            interval: 1,
            priority: 15,
            pausable: false,
            needs_ctx: true,
        },
        {
            create: (d) => new draw_pointer_system_definition(d.ctx!),
            interval: 1,
            priority: 16,
            pausable: false,
            needs_ctx: true,
        },
        {
            create: (d) => new draw_fx_shockwave_system_definition(d.ctx!),
            interval: 1,
            priority: 15,
            pausable: false,
            needs_ctx: true,
        },
        {
            create: (d) => new draw_fx_fire_system_definition(d.ctx!),
            interval: 1,
            priority: 16,
            pausable: false,
            needs_ctx: true,
        },
        {
            create: (d) => new draw_fx_ring_system_definition(d.ctx!),
            interval: 1,
            priority: 17,
            pausable: false,
            needs_ctx: true,
        },
        {
            create: (d) => new draw_fx_thunder_system_definition(d.ctx!),
            interval: 1,
            priority: 18,
            pausable: false,
            needs_ctx: true,
        },
        {
            create: (d) => new draw_fx_float_text_system_definition(d.ctx!),
            interval: 1,
            priority: 19,
            pausable: false,
            needs_ctx: true,
        },
        {
            create: (d) => new draw_world_representation_system_definition(d.ctx!),
            interval: 1,
            priority: 19,
            pausable: false,
            needs_ctx: true,
        },
        {
            create: (d) => new draw_camera_restore_system_definition(d.ctx!),
            interval: 1,
            priority: 20,
            pausable: false,
            needs_ctx: true,
        },
        {
            create: (d) => new draw_view_layer_system_definition(d.ctx!),
            interval: 1,
            priority: 21,
            pausable: false,
            needs_ctx: true,
        },
        {
            create: (d) => new draw_cursor_system_definition(d.ctx!),
            interval: 1,
            priority: 99,
            pausable: false,
            needs_ctx: true,
        },
    ],
    draw_rts: [
        {
            // Under the workers (drawn at 19), over the map.
            create: (d) => new draw_share_ranges_system_definition(d.ctx!),
            interval: 1,
            priority: 18.5,
            pausable: false,
            needs_ctx: true,
        },
        {
            create: (d) => new draw_nav_mesh_system_definition(d.ctx!),
            interval: 1,
            priority: 10,
            pausable: false,
            needs_ctx: true,
        },
        {
            create: (d) => new draw_isovist_system_definition(d.ctx!),
            interval: 1,
            priority: 10,
            pausable: false,
            needs_ctx: true,
        },
        {
            create: (d) => new draw_danger_heatmap_system_definition(d.ctx!),
            interval: 1,
            priority: 11,
            pausable: false,
            needs_ctx: true,
        },
        {
            create: (d) => new draw_collision_system_definition(d.ctx!),
            interval: 1,
            priority: 11,
            pausable: false,
            needs_ctx: true,
        },
        {
            create: (d) => new draw_sight_range_system_definition(d.ctx!),
            interval: 1,
            priority: 11,
            pausable: false,
            needs_ctx: true,
        },
        {
            create: (d) => new draw_attack_range_system_definition(d.ctx!),
            interval: 1,
            priority: 11,
            pausable: false,
            needs_ctx: true,
        },
        {
            create: (d) => new draw_awareness_highlight_system_definition(d.ctx!),
            interval: 1,
            priority: 13,
            pausable: false,
            needs_ctx: true,
        },
        {
            create: (d) => new draw_chunk_scores_system_definition(d.ctx!),
            interval: 1,
            priority: 15,
            pausable: false,
            needs_ctx: true,
        },
        {
            create: (d) => new draw_waypoints_system_definition(d.ctx!),
            interval: 1,
            priority: 15,
            pausable: false,
            needs_ctx: true,
        },
        {
            create: (d) => new draw_selection_box_system_definition(d.ctx!),
            interval: 1,
            priority: 18,
            pausable: false,
            needs_ctx: true,
        },
        {
            create: (d) => new draw_dragged_system_definition(d.ctx!),
            interval: 1,
            priority: 18,
            pausable: false,
            needs_ctx: true,
        },
        {
            create: (d) => new draw_button_system_definition(d.ctx!),
            interval: 1,
            priority: 20,
            pausable: false,
            needs_ctx: true,
        },
        {
            create: (d) => new draw_hud_system_definition(d.ctx!),
            interval: 1,
            priority: 25,
            pausable: false,
            needs_ctx: true,
        },
    ],
};

export const mode_system_groups: Record<game_mode_type, system_group_id_type[]> = {
    rts2: ["bootstrap", "core", "input", "sense", "ai", "combat", "movement", "rts", "rts2", "draw_core", "draw_rts"],
};

export function install_system_entries(engine: tick_engine_definition, deps: system_deps_type, entries: system_entry_type[]): void {
    for (const entry of entries) {
        if (entry.needs_ctx && !deps.ctx) continue;
        engine.add_system(entry.create(deps), entry.interval, entry.priority, entry.pausable ?? true, entry.render ?? false, entry.visual ?? false);
    }
}

export function install_system_groups(engine: tick_engine_definition, deps: system_deps_type, groups: system_group_id_type[]): void {
    for (const group_id of groups) {
        const entries = system_registry[group_id];
        const is_render_group = group_id.startsWith("draw");
        for (const entry of entries) {
            if (entry.needs_ctx && !deps.ctx) continue;
            engine.add_system(entry.create(deps), entry.interval, entry.priority, entry.pausable ?? true, entry.render ?? is_render_group, entry.visual ?? false);
        }
    }
}
