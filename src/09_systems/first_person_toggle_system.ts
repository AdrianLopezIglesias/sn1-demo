import type { system_type } from "../02_engine/tick_engine";
import { enqueue_command, get_command_queue } from "../03_helpers/dispatch/queue_helpers";
import { find_hero, first_person_is_on } from "../03_helpers/first_person/first_person";
import { point_in_rect, set_worker_panels_folded } from "../03_helpers/rts2/rts2_dock_layout";
import { spawn_hero } from "../08_spwaners/spawn_hero";
import { with_goal } from "../04_builders/with_goal";
import { with_action } from "../04_builders/with_action";
import { with_path } from "../04_builders/with_path";
import { unit_is_dead } from "../03_helpers/hp/unit_is_dead";
import type { entity_type } from "../01_types/entity";

// F drops the player into the hero's eyes, and F again floats them back up to the sky.
// While in first person, a click on the view (not on the dock or its panels) locks the cursor for looking around.
// Esc is handled by the browser: it frees the cursor, and the player stays in first person with the dock usable.
export function create_first_person_toggle_system(canvas: HTMLCanvasElement): system_type {
    return {
        update(manager, rng) {
            const player = manager.query(["keyboard_input", "player_selection"])[0];
            if (!player) return;
            const input = player.components.keyboard_input!;
            const selection = player.components.player_selection!;

            if (input.pressed.has("KeyF")) {
                input.pressed.delete("KeyF");
                const hero = living_hero(manager) ?? spawn_hero(manager, rng);
                const fp = hero.components.first_person!;
                fp.active = !fp.active;
                if (fp.active) {
                    switch_brain_off(hero);
                    // The dock always shows the hero's page when the player steps into her.
                    const commands = get_command_queue(manager);
                    if (commands) enqueue_command(commands, { action: "select_unit", payload: { ids: [hero.id] } });
                    lock_cursor(canvas);
                } else {
                    switch_brain_on(hero);
                    free_cursor(canvas);
                    // Back in the sky, the camera finds her where she walked to.
                    const cam = manager.query(["camera"])[0]?.components.camera;
                    if (cam) cam.follow_id = hero.id;
                }
                set_worker_panels_folded(fp.active);
                return;
            }
            set_worker_panels_folded(first_person_is_on(manager));

            const fp = find_hero(manager)?.components.first_person;
            if (!fp?.active || input.pointer_locked) return;
            if (!input.pressed.has("Mouse0")) return;
            const mx = input.mouse.x;
            const my = input.mouse.y;
            const panels = [selection.hud_panel_rect, ...(selection.hud_extra_rects ?? [])];
            const on_a_panel = panels.some((rect) => rect !== undefined && point_in_rect(mx, my, rect));
            if (on_a_panel) return;
            input.pressed.delete("Mouse0");
            lock_cursor(canvas);
        },
    };
}

// The hero, while she lives. A dead hero is let go, so the next F brings a new one.
function living_hero(manager: Parameters<system_type["update"]>[0]): entity_type | undefined {
    const hero = find_hero(manager);
    if (!hero || !unit_is_dead(hero)) return hero;
    delete hero.components.first_person;
    return undefined;
}

// While the player is inside her, the systems that pick goals, act on them, plan paths and steer skip her
// (see is_player_steered). Her bag, needs, crafts, trades and family keep going like any worker's.
// Stepping in stops whatever walk she was on.
function switch_brain_off(hero: entity_type) {
    with_action()(hero);
    with_path()(hero);
}

// Back to her own mind: a fresh idle goal, so she picks her next goal like any worker.
function switch_brain_on(hero: entity_type) {
    with_goal()(hero);
    with_action()(hero);
    with_path()(hero);
}

function lock_cursor(canvas: HTMLCanvasElement) {
    if (typeof document === "undefined" || document.pointerLockElement === canvas) return;
    // The browser may refuse (no recent click or key press); a click on the view tries again.
    try {
        const result = canvas.requestPointerLock() as unknown;
        if (result instanceof Promise) result.catch(() => undefined);
    } catch {
        // ignored: the next click on the view asks again
    }
}

function free_cursor(canvas: HTMLCanvasElement) {
    if (typeof document === "undefined" || document.pointerLockElement !== canvas) return;
    document.exitPointerLock();
}
