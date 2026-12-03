// src/09_systems/camera_movement_system_definition.ts
import { type system_type } from "../02_engine/tick_engine";
import { clamp } from "../03_helpers/math/clamp";
import { sim_config } from "../../sim_config";
import { clamp_board_camera, get_board_view, get_board_view_well, write_world_mouse } from "../03_helpers/boardgame/board_camera";
import { find_view_by_name } from "../03_helpers/view/view_helpers";
import { get_explore_session } from "../03_helpers/boardgame/explore_session";
import {
    rts2_dock_rect,
    rts2_first_panel_rect,
    rts2_global_needs_rect,
    rts2_worker_detail_rect,
    rts2_worker_extension_rect,
} from "../03_helpers/rts2/rts2_dock_layout";
import { rts2_unit_rows } from "../03_helpers/rts2/rts2_unit_rows";
import { rts2_main_view_of } from "../03_helpers/rts2/rts2_view_switch_layout";
import { first_person_is_on } from "../03_helpers/first_person/first_person";

/** Camera speed is in pixels per 60 Hz frame of real time. */
const reference_frame_ms = 1000 / 60;
/** Longest real-time gap one update may cover (tab switch, hitch). */
const max_step_ms = 100;

export class camera_movement_system_definition implements system_type {
    private last_time_ms: number | null = null;
    private follow_watch_id: number | null = null;
    private follow_was_selected = false;

    constructor(
        private viewport_width: number,
        private viewport_height: number,
    ) {}

    update(manager: any) {
        const locals = manager.query(["camera", "keyboard_input"]);
        if (locals.length === 0) return;

        const state = locals[0].components.keyboard_input!;
        const cam = locals[0].components.camera!;

        // In first person, WASD walks the hero and the sky camera waits where it is.
        if (first_person_is_on(manager)) {
            this.last_time_ms = null;
            return;
        }

        if (state.wheel_delta !== 0) {
            cam.zoom -= state.wheel_delta * 0.001;
            cam.zoom = clamp(cam.zoom, 0.25, 3.0);
        }

        // Runs once per sim tick, and ticks per frame scale with sim speed.
        // Scale the step by real elapsed time so panning ignores game speed.
        const now_ms = performance.now();
        const elapsed_ms = this.last_time_ms === null ? 0 : now_ms - this.last_time_ms;
        this.last_time_ms = now_ms;
        const step = cam.speed * (Math.min(elapsed_ms, max_step_ms) / reference_frame_ms);

        let dx = 0;
        let dy = 0;

        const explore = !!get_explore_session(manager);
        if ((!explore && state.held.has("KeyW")) || state.held.has("ArrowUp")) {
            dy -= step;
        }
        if (state.held.has("KeyS") || state.held.has("ArrowDown")) dy += step;
        if (state.held.has("KeyA") || state.held.has("ArrowLeft")) dx -= step;
        if (state.held.has("KeyD") || state.held.has("ArrowRight")) dx += step;

        const bounds = get_board_view(manager);
        const well = get_board_view_well(manager);
        if (dx !== 0 || dy !== 0) cam.follow_id = null;
        const followed = this.followed_location(manager, cam.follow_id);
        if (!followed) cam.follow_id = null;
        if (bounds && well) {
            if (followed) {
                cam.x = Math.round(followed.x - well.w / cam.zoom / 2);
                cam.y = Math.round(followed.y - well.h / cam.zoom / 2);
                write_world_mouse(manager, state, cam);
                return;
            }
            cam.x += dx;
            cam.y += dy;
            clamp_board_camera(cam, bounds, well);
            write_world_mouse(manager, state, cam);
            return;
        }

        const view = find_view_by_name(manager, "main")?.components.view;
        const viewport_w = view?.width ?? this.viewport_width;
        const viewport_h = view?.height ?? this.viewport_height;
        const scaled_width = viewport_w / cam.zoom;
        const scaled_height = viewport_h / cam.zoom;

        const max_x = Math.max(0, sim_config.map_width - scaled_width);
        const max_y = Math.max(0, sim_config.map_height - scaled_height);

        if (followed) {
            // Centre the worker in the part of the map the side panels leave open.
            const open_width = (viewport_w - this.rts2_covered_width(manager, viewport_w, viewport_h)) / cam.zoom;
            const open_height = scaled_height;
            cam.x = followed.x - open_width / 2;
            cam.y = followed.y - open_height / 2;
        } else {
            cam.x = clamp(cam.x + dx, 0, max_x);
            cam.y = clamp(cam.y + dy, 0, max_y);
        }

        write_world_mouse(manager, state, cam);
    }

    /** How much of the right edge the rts2 dock and the worker panels cover, in screen pixels. */
    private rts2_covered_width(manager: any, viewport_w: number, viewport_h: number): number {
        const dock_state = manager.query(["rts2_dock"])[0]?.components.rts2_dock;
        if (!dock_state || rts2_main_view_of(dock_state.main_view) !== "map") return 0;
        const dock = rts2_dock_rect(viewport_w, viewport_h);
        const selected: number[] = manager.query(["player_selection"])[0]?.components.player_selection?.selected_entities ?? [];
        // Global covers the first panel and the colony's needs beside it, even with a worker picked: her own panels are hidden then.
        if (dock_state.tab === "units" && dock_state.global_view === true) return viewport_w - rts2_global_needs_rect(dock).x;
        const rows = rts2_unit_rows(manager);
        // A picked worker's panels reach out to the second panel.
        const extension = rts2_worker_extension_rect(dock, dock_state.tab, rows, selected);
        if (extension) return viewport_w - rts2_worker_detail_rect(dock).x;
        return viewport_w - dock.x;
    }

    /** Where the followed entity stands, or undefined when it is gone or was deselected. */
    private followed_location(manager: any, follow_id: number | null | undefined): { x: number; y: number } | undefined {
        if (follow_id !== this.follow_watch_id) {
            this.follow_watch_id = follow_id ?? null;
            this.follow_was_selected = false;
        }
        if (follow_id == null) return undefined;
        // The panel sets the target before the select command lands, so only let go
        // once the worker has been selected and then the selection moved away.
        const selected: number[] = manager.query(["player_selection"])[0]?.components.player_selection?.selected_entities ?? [];
        const is_selected = selected.includes(follow_id);
        if (is_selected) this.follow_was_selected = true;
        if (!is_selected && this.follow_was_selected) return undefined;
        const location = manager.get(follow_id)?.components.location;
        if (!location) return undefined;
        return { x: location.x.value, y: location.y.value };
    }
}
