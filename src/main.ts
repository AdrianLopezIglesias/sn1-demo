import { resolve_game_mode } from "./02_engine/system_registry";
import { sim_config } from "../sim_config";
import { asset_catalog } from "./12_assets/asset_catalog";
import { load_asset_catalog } from "./12_assets/asset_registry";
import { create_demo_pulse_sheet } from "./12_assets/create_demo_pulse_sheet";
import { install_debug_console, type debug_console_host_type } from "./02_engine/debug_console";
import { scene_manager_definition } from "./16_scenes/scene_manager";
import type { scene_id_type } from "./16_scenes/scene_definition";
import { find_view_by_name } from "./03_helpers/view/view_helpers";
import { bind_scene_reload } from "./03_helpers/scene/scene_reload";
import { fast_forward_active, fast_forward_progress, run_fast_forward_chunk_ticks, take_fast_forward_ticks } from "./03_helpers/sim/fast_forward";
import { first_person_is_on, sky_layer_first_priority, sky_layer_last_priority } from "./03_helpers/first_person/first_person";

const canvas = document.getElementById("game_canvas") as HTMLCanvasElement;
// The game is drawn by the processor, not the graphics card, so the card stays free and steady for other apps.
// willReadFrequently is how Chrome is told to keep a canvas off the graphics card.
const ctx = canvas.getContext("2d", { willReadFrequently: true });
const initial_scene = resolve_game_mode() as scene_id_type;

function size_canvas_to_window() {
    const w = Math.max(1, Math.floor(window.innerWidth));
    const h = Math.max(1, Math.floor(window.innerHeight));
    if (canvas.width !== w) canvas.width = w;
    if (canvas.height !== h) canvas.height = h;
    const manager = scene_manager?.get_runtime()?.manager;
    const view = manager ? find_view_by_name(manager, "main")?.components.view : undefined;
    if (view) {
        view.width = w;
        view.height = h;
    }
}

const host: debug_console_host_type = {
    manager: null as unknown as debug_console_host_type["manager"],
    engine: null as unknown as debug_console_host_type["engine"],
    rng: null as unknown as debug_console_host_type["rng"],
    game_mode: initial_scene,
    scene_id: initial_scene,
    canvas,
};

const scene_manager = new scene_manager_definition(
    { canvas, ctx },
    {
        on_scene_ready: (runtime) => {
            host.manager = runtime.manager;
            host.engine = runtime.engine;
            host.rng = runtime.rng;
            host.game_mode = runtime.scene_id;
            host.scene_id = runtime.scene_id;
            // While the hero is in first person, the systems that draw the map from the sky rest; the dock still draws.
            runtime.engine.set_render_skip(
                (priority) =>
                    priority >= sky_layer_first_priority && priority <= sky_layer_last_priority && first_person_is_on(runtime.manager),
            );
        },
    },
);
host.scene_manager = scene_manager;
bind_scene_reload(() => scene_manager.reload());

install_debug_console(host);

const tick_rate = 1000 / 60;
// The sim may use this share of real time: a quarter of a core at x1 and x2, so normal play stays cool.
// From x4 up it may use most of it, since running fast is the whole point; the rest is left for drawing and input.
// Each frame adds its share to an allowance; every tick spends what it really took. A slow tick leaves the
// allowance below zero, and the next frames skip the sim until it is paid back, so the share holds on average.
// Past the allowance, leftover ticks are dropped: the game runs slower than the chosen speed instead.
const sim_share_of_real_time = 0.25;
const fast_sim_share_from = 4;
const fast_sim_share_of_real_time = 0.8;
function sim_share(speed: number): number {
    return speed >= fast_sim_share_from ? fast_sim_share_of_real_time : sim_share_of_real_time;
}
// An unused allowance can't pile up past this, so a quiet moment doesn't turn into a long burst later.
const sim_allowance_max_ms = 25;
// One very slow tick (the map build at start) can't freeze the sim for longer than this.
const sim_allowance_min_ms = -100;
let sim_allowance_ms = 0;
let last_time = performance.now();
let accumulator = 0;
let assets_ready = false;
// Fast-forward chunks: sim work per frame while "advance N cycles" runs. Nothing is drawn meanwhile but the progress bar,
// so each frame spends up to this long simulating: the bar still moves about ten times a second,
// and a tab the browser slows down (out of view) still gets most of its time simulating.
const fast_forward_budget_ms_per_frame = 100;
const fast_forward_ticks_per_check = 60;
// From this speed up, the picture is redrawn less often to spare the processor and the graphics card.
// Workers cross a room in a blink at these speeds, so fewer drawings a second show the same story.
const fast_speed_from = 8;
const fast_speed_draw_every_ms = 50;
// Below that speed the picture is redrawn 30 times a second, which keeps motion smooth at half the work.
const normal_speed_draw_every_ms = 33;
// While another window has the focus (the 3D app, the editor), the picture is redrawn only 5 times a second.
// The simulation keeps its pace; only the drawing slows, so the graphics card mostly rests.
const unfocused_draw_every_ms = 200;
let last_draw_time = 0;

// Load meter: every few seconds, one console line with how much time the sim and the drawing took per second.
const load_meter_every_ms = 5000;
const load_meter = { started_at: performance.now(), sim_ms: 0, ticks: 0, longest_sim_ms: 0, draw_ms: 0, draws: 0, frames: 0 };

function report_load_meter(now: number) {
    const elapsed_ms = now - load_meter.started_at;
    if (elapsed_ms < load_meter_every_ms) return;
    const per_second = 1000 / elapsed_ms;
    const sim = Math.round(load_meter.sim_ms * per_second);
    const ticks = Math.round(load_meter.ticks * per_second);
    const longest = Math.round(load_meter.longest_sim_ms);
    const draw = Math.round(load_meter.draw_ms * per_second);
    const draws = Math.round(load_meter.draws * per_second);
    const frames = Math.round(load_meter.frames * per_second);
    console.info(
        `[sn1 load] x${sim_config.sim_speed} · sim ${sim} ms/s (ticks ${ticks}/s, longest frame ${longest} ms) · drawing ${draw} ms/s (${draws} drawings/s) · frames ${frames}/s`,
    );
    Object.assign(load_meter, { started_at: now, sim_ms: 0, ticks: 0, longest_sim_ms: 0, draw_ms: 0, draws: 0, frames: 0 });
}

function run_fast_forward_chunk(engine: { advance(ticks: number): void }) {
    const started_at = performance.now();
    while (fast_forward_active() && performance.now() - started_at < fast_forward_budget_ms_per_frame) {
        run_fast_forward_chunk_ticks(() => engine.advance(take_fast_forward_ticks(fast_forward_ticks_per_check)));
    }
}

function draw_fast_forward_progress() {
    if (!ctx) return;
    const { done, total } = fast_forward_progress();
    const pct = total > 0 ? Math.floor((done / total) * 100) : 100;
    const w = 280;
    const h = 44;
    const x = Math.floor((canvas.width - w) / 2);
    const y = Math.floor((canvas.height - h) / 2);
    ctx.save();
    ctx.fillStyle = "#1c1814";
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = "#c8b090";
    ctx.strokeRect(x, y, w, h);
    ctx.fillStyle = "#5a4a38";
    ctx.fillRect(x + 1, y + h - 8, Math.floor(((w - 2) * pct) / 100), 7);
    ctx.fillStyle = "#f0e6d4";
    ctx.font = "700 12px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(`Advancing… ${pct}%`, x + w / 2, y + 18);
    ctx.restore();
}

function loop(current_time: number) {
    const delta = current_time - last_time;
    last_time = current_time;

    if (!assets_ready) {
        requestAnimationFrame(loop);
        return;
    }

    const runtime = scene_manager.get_runtime();
    if (!runtime) {
        requestAnimationFrame(loop);
        return;
    }

    if (fast_forward_active()) {
        accumulator = 0;
        run_fast_forward_chunk(runtime.engine);
        if (fast_forward_active()) {
            draw_fast_forward_progress();
            requestAnimationFrame(loop);
            return;
        }
    }

    const simulation_is_paused = sim_config.sim_paused;
    if (simulation_is_paused) {
        accumulator = 0;
        runtime.engine.pump_unpausable();
    }
    if (!simulation_is_paused) {
        accumulator += delta * sim_config.sim_speed;
        sim_allowance_ms = Math.min(sim_allowance_max_ms, sim_allowance_ms + Math.min(delta, 250) * sim_share(sim_config.sim_speed));

        const sim_started_at = performance.now();
        while (accumulator >= tick_rate && sim_allowance_ms > 0) {
            const tick_started_at = performance.now();
            runtime.engine.advance(1);
            sim_allowance_ms -= performance.now() - tick_started_at;
            load_meter.ticks += 1;
            accumulator -= tick_rate;
        }
        sim_allowance_ms = Math.max(sim_allowance_min_ms, sim_allowance_ms);
        accumulator = Math.min(accumulator, tick_rate);
        const sim_ms = performance.now() - sim_started_at;
        load_meter.sim_ms += sim_ms;
        load_meter.longest_sim_ms = Math.max(load_meter.longest_sim_ms, sim_ms);
    }

    const runs_fast = !simulation_is_paused && sim_config.sim_speed >= fast_speed_from;
    // 30 drawings a second at normal speeds, 20 at fast ones, 5 out of focus. A little slack so a frame that lands
    // a hair early still draws, keeping the pace steady.
    const in_focus = document.hasFocus();
    // In first person the whole view swings with the mouse, so it is redrawn on every screen frame.
    const looking_through_hero = in_focus && first_person_is_on(runtime.manager);
    const draw_every_ms = !in_focus
        ? unfocused_draw_every_ms
        : looking_through_hero
          ? 0
          : runs_fast
            ? fast_speed_draw_every_ms
            : normal_speed_draw_every_ms;
    const drawing_is_due = current_time - last_draw_time >= draw_every_ms - 4;
    if (drawing_is_due) {
        const draw_started_at = performance.now();
        runtime.engine.render();
        document.getElementById("loading")?.remove();
        load_meter.draw_ms += performance.now() - draw_started_at;
        load_meter.draws += 1;
        last_draw_time = current_time;
    }
    load_meter.frames += 1;
    report_load_meter(current_time);

    requestAnimationFrame(loop);
}

async function start() {
    const loading_text = document.getElementById("loading_text");
    const show_loading = (label: string, percent: number) => {
        if (loading_text) loading_text.textContent = `${label} ${percent}%`;
    };
    // The art is the first 90% of the wait; building the map is the rest, in one go on the first tick.
    try {
        await load_asset_catalog(asset_catalog, (done, total) => show_loading("Loading art…", Math.floor((done / total) * 90)));
        create_demo_pulse_sheet();
    } catch (err) {
        console.error("Asset preload failed", err);
        create_demo_pulse_sheet();
    }
    show_loading("Building the colony…", 90);

    size_canvas_to_window();
    await scene_manager.change_scene(initial_scene);
    size_canvas_to_window();
    window.addEventListener("resize", size_canvas_to_window);
    assets_ready = true;
    last_time = performance.now();
    requestAnimationFrame(loop);
}

start();
