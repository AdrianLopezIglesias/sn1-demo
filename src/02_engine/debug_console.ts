import { start_fast_forward_cycles } from "../03_helpers/sim/fast_forward";
import type { component_map_type } from "../01_types/component_map";
import type { entity_type } from "../01_types/entity";
import type { entity_manager_definition } from "./entity_manager";
import type { tick_engine_definition } from "./tick_engine";
import type { rng_definition } from "./rng";
import { command_registry } from "../05_commands/command_registry";
import { sim_config } from "../../sim_config";
import type { scene_manager_definition } from "../16_scenes/scene_manager";
import type { scene_id_type } from "../16_scenes/scene_definition";
import { load_scene_state } from "../16_scenes/scene_state_io";
import { list_scene_ids } from "../16_scenes/scene_registry";
import { get_dispatch_log } from "../03_helpers/dispatch/dispatch_log";
import { list_fire_color_presets, resolve_fire_colors } from "../03_helpers/fx/fire_color";
import { enqueue_command, get_command_queue, get_event_queue } from "../03_helpers/dispatch/queue_helpers";

/** Mutable host so scene swaps can rebind manager/engine without reinstalling sn1. */
export type debug_console_host_type = {
    manager: entity_manager_definition;
    engine: tick_engine_definition;
    rng: rng_definition;
    game_mode: scene_id_type;
    scene_id: string;
    canvas?: HTMLCanvasElement;
    scene_manager?: scene_manager_definition;
};

export type sn1_console_type = {
    help: () => string;
    mode: () => scene_id_type;
    scene: () => Record<string, unknown> | null;
    scenes: () => string[];
    config: typeof sim_config;
    tick: () => number;
    summary: () => Record<string, unknown>;
    systems: () => ReturnType<tick_engine_definition["list_systems"]>;
    metrics: () => Record<string, string>;
    query: (keys: (keyof component_map_type)[]) => entity_type[];
    count: (keys?: (keyof component_map_type)[]) => number;
    get: (id: number) => entity_type | undefined;
    dump: (id_or_entity: number | entity_type) => Record<string, unknown> | null;
    ids: (keys?: (keyof component_map_type)[]) => number[];
    actions: () => string[];
    cmd: (action: string, payload?: Record<string, unknown>) => string;
    cmd_now: (action: string, payload?: Record<string, unknown>) => string;
    explode: (x: number, y: number) => string;
    thunder: (x: number, y: number) => string;
    fire: (x: number, y: number, variant?: string, colors?: [string, string, string]) => string;
    fire_colors: (...args: unknown[]) => string;
    open_view: (name: string) => string;
    close_view: (name: string) => string;
    open_demo_panel: () => string;
    close_demo_panel: () => string;
    change_scene: (scene_id: string, state_id?: string) => Promise<string>;
    levels: () => string[];
    start_level: (level_id: string, state_id?: string) => Promise<string>;
    reload_scene: (state_id?: string) => Promise<string>;
    save_scene_state: (state_id?: string) => string;
    load_scene_state: (scene_id: string, state_id?: string) => Promise<unknown>;
    advance: (ticks?: number) => void;
    fast_forward: (cycles: number) => string;
    render: () => void;
    manager: () => entity_manager_definition;
    engine: () => tick_engine_definition;
    rng: () => rng_definition;
    dispatch_log: (limit?: number) => Record<string, unknown>;
};

function plain_value(value: unknown, depth = 0): unknown {
    if (value == null) return value;
    if (depth > 6) return "[MaxDepth]";
    if (typeof value !== "object") return value;

    if (value instanceof Set) return [...value].map((v) => plain_value(v, depth + 1));
    if (value instanceof Map) {
        const out: Record<string, unknown> = {};
        for (const [k, v] of value.entries()) {
            out[String(k)] = plain_value(v, depth + 1);
        }
        return out;
    }

    const rec = value as Record<string, unknown>;
    if (typeof rec.value === "number" && typeof rec.set === "function") {
        return rec.value;
    }

    if (Array.isArray(value)) {
        return value.map((v) => plain_value(v, depth + 1));
    }

    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(rec)) {
        if (typeof v === "function") continue;
        out[k] = plain_value(v, depth + 1);
    }
    return out;
}

function dump_entity(entity: entity_type): Record<string, unknown> {
    return {
        id: entity.id,
        components: plain_value(entity.components) as Record<string, unknown>,
    };
}

function parse_fire_colors_args(args: unknown[]): { colors: [string, string, string]; variant?: string } | null {
    if (args.length === 0) return null;

    if (Array.isArray(args[0])) {
        const colors = resolve_fire_colors(args[0]);
        if (!colors) return null;
        const variant = typeof args[1] === "string" ? args[1] : undefined;
        return { colors, variant };
    }

    if (
        args.length >= 3 &&
        typeof args[0] === "string" &&
        typeof args[1] === "string" &&
        typeof args[2] === "string" &&
        (args[0].startsWith("#") || !resolve_fire_colors(args[0]))
    ) {
        const colors = resolve_fire_colors([args[0], args[1], args[2]]);
        if (!colors) return null;
        const variant = typeof args[3] === "string" ? args[3] : undefined;
        return { colors, variant };
    }

    const colors = resolve_fire_colors(args[0]);
    if (!colors) return null;
    const variant = typeof args[1] === "string" ? args[1] : undefined;
    return { colors, variant };
}

function find_command_queue(manager: entity_manager_definition) {
    const queues = manager.query(["command_queue"]);
    if (queues.length === 0) return null;
    return queues[0].components.command_queue!;
}

const help_text = [
    "sn1 browser console API",
    "",
    "Inspect:",
    "  sn1.help()",
    "  sn1.summary()",
    "  sn1.tick()",
    "  sn1.mode()",
    "  sn1.scene()",
    "  sn1.scenes()",
    "  sn1.config",
    "  sn1.systems()",
    "  sn1.metrics()",
    "  sn1.actions()",
    "  sn1.dispatch_log()",
    "  sn1.dispatch_log(40)",
    "",
    "Query:",
    "  sn1.query(['location','representation'])",
    "  sn1.count(['hp'])",
    "  sn1.ids(['representation'])",
    "  sn1.get(3)",
    "  sn1.dump(3)",
    "",
    "Commands (queued, preferred):",
    "  sn1.cmd('display_explosion', { x: 400, y: 300 })",
    "  sn1.explode(400, 300)",
    "  sn1.thunder(400, 300)",
    "  sn1.fire(400, 300)",
    "  sn1.fire(400, 300, 'torch', ['#fff6c2', '#3c9cff', '#142c9a'])",
    "  sn1.fire_colors('blue')",
    "  sn1.fire_colors('#fff6c2', '#ff7a14', '#b10c00')",
    "  sn1.fire_colors('violet', 'candle')",
    "  sn1.change_scene('test-fx')",
    "  sn1.change_scene('telenovela-001')",
    "  sn1.change_scene('telenovela-002')",
    "  sn1.open_demo_panel()",
    "  sn1.close_demo_panel()",
    "",
    "Scenes:",
    "  sn1.change_scene('rts')",
    "  sn1.change_scene('rts2')",
    "  sn1.change_scene('blank', 'default')",
    "  sn1.levels()",
    "  sn1.start_level('map0001')",
    "  sn1.start_level('map0002')",
    "  sn1.reload_scene()",
    "  sn1.save_scene_state()",
    "  sn1.save_scene_state('work')",
    "  sn1.reload_scene('work')",
    "  sn1.load_scene_state('blank', 'default')",
    "",
    "Engine:",
    "  sn1.advance(1)",
    "  sn1.fast_forward(100)   // run 100 cycles without drawing",
    "  sn1.render()",
    "",
    "Raw handles: sn1.manager(), sn1.engine(), sn1.rng()",
].join("\n");

export function create_debug_console(host: debug_console_host_type): sn1_console_type {
    const api: sn1_console_type = {
        help: () => {
            console.log(help_text);
            return help_text;
        },
        mode: () => host.game_mode,
        scene: () => {
            const rt = host.scene_manager?.get_runtime();
            if (!rt) return null;
            return {
                scene_id: rt.scene_id,
                state_id: rt.state_id,
                tick: rt.engine.get_tick(),
                seed: rt.state.seed,
                level: rt.resolved_level
                    ? {
                          id: rt.resolved_level.id,
                          map_seed: rt.resolved_level.map_seed,
                          run_seed: rt.resolved_level.run_seed,
                          roster: rt.resolved_level.roster.map((row) => ({
                              champion_id: row.champion_id,
                              name: row.name,
                          })),
                      }
                    : null,
                data: rt.state.data,
            };
        },
        scenes: () => list_scene_ids(),
        config: sim_config,
        tick: () => host.engine.get_tick(),
        summary: () => ({
            mode: host.game_mode,
            scene_id: host.scene_id,
            tick: host.engine.get_tick(),
            entity_count: host.manager.query([]).length,
            sim_speed: sim_config.sim_speed,
            seed: sim_config.seed,
            canvas: host.canvas ? { width: host.canvas.width, height: host.canvas.height } : null,
        }),
        systems: () => host.engine.list_systems(),
        metrics: () => host.engine.get_metrics(),
        query: (keys) => host.manager.query(keys),
        count: (keys = []) => host.manager.query(keys).length,
        get: (id) => host.manager.get(id),
        dump: (id_or_entity) => {
            const entity = typeof id_or_entity === "number" ? host.manager.get(id_or_entity) : id_or_entity;
            if (!entity) return null;
            return dump_entity(entity);
        },
        ids: (keys = []) => host.manager.query(keys).map((e) => e.id),
        actions: () => Object.keys(command_registry).sort(),
        cmd: (action, payload) => {
            if (!command_registry[action]) {
                return `Unknown action "${action}". Try sn1.actions().`;
            }
            const queue = find_command_queue(host.manager);
            if (!queue) return "No command_queue entity in the world.";
            enqueue_command(queue, { action, payload });
            return `Queued ${action}`;
        },
        cmd_now: (action, payload) => {
            const handler = command_registry[action];
            if (!handler) {
                return `Unknown action "${action}". Try sn1.actions().`;
            }
            handler.execute(host.manager, host.rng, host.engine.get_tick(), payload);
            return `Executed ${action}`;
        },
        explode: (x, y) => api.cmd("display_explosion", { x, y }),
        thunder: (x, y) => api.cmd("display_thunder", { x, y }),
        fire: (x, y, variant, colors) =>
            api.cmd("display_fire", {
                x,
                y,
                variant,
                colors,
                duration_ms: 2200,
            }),
        fire_colors: (...args) => {
            const parsed = parse_fire_colors_args(args);
            if (!parsed) {
                const presets = list_fire_color_presets().join(", ");
                return `Need a preset or 3 hex colors. Presets: ${presets}`;
            }
            return api.cmd_now("set_fire_colors", {
                colors: parsed.colors,
                variant: parsed.variant,
            });
        },
        open_view: (name) => api.cmd("open_view", { name }),
        close_view: (name) => api.cmd("close_view", { name }),
        open_demo_panel: () => api.cmd("open_view", { name: "demo_panel" }),
        close_demo_panel: () => api.cmd("close_view", { name: "demo_panel" }),
        change_scene: async (scene_id, state_id) => {
            if (!host.scene_manager) return "No scene_manager_definition bound";
            try {
                const rt = await host.scene_manager.change_scene(scene_id as scene_id_type, state_id);
                return `Loaded scene ${rt.scene_id} state=${rt.state_id}`;
            } catch (err) {
                return err instanceof Error ? err.message : "change_scene failed";
            }
        },
        levels: () => host.scene_manager?.list_levels() ?? [],
        start_level: async (level_id, state_id) => {
            if (!host.scene_manager) return "No scene_manager_definition bound";
            try {
                const rt = await host.scene_manager.start_level(level_id, state_id);
                return `Loaded level ${rt.resolved_level?.id ?? level_id} scene=${rt.scene_id}`;
            } catch (err) {
                return err instanceof Error ? err.message : "start_level failed";
            }
        },
        reload_scene: async (state_id) => {
            if (!host.scene_manager) return "No scene_manager_definition bound";
            try {
                const rt = await host.scene_manager.reload(state_id);
                return `Reloaded scene ${rt.scene_id} state=${rt.state_id}`;
            } catch (err) {
                return err instanceof Error ? err.message : "reload_scene failed";
            }
        },
        save_scene_state: (state_id) => {
            if (!host.scene_manager) return "No scene_manager_definition bound";
            const result = host.scene_manager.save_current_state(state_id);
            if (!result.ok) return result.error;
            return `Saved ${result.key}`;
        },
        load_scene_state: async (scene_id, state_id = "default") => {
            const state = await load_scene_state(scene_id as scene_id_type, state_id, sim_config.seed);
            console.log(state);
            return state;
        },
        advance: (ticks = 1) => {
            host.engine.advance(ticks);
        },
        fast_forward: (cycles) => {
            const ticks = start_fast_forward_cycles(cycles);
            return `Advancing ${Math.floor(cycles)} cycles (${ticks} ticks)`;
        },
        render: () => {
            host.engine.render();
        },
        manager: () => host.manager,
        engine: () => host.engine,
        rng: () => host.rng,
        dispatch_log: (limit = 100) => {
            const commands = get_command_queue(host.manager);
            const events = get_event_queue(host.manager);
            const snapshot = {
                tick: host.engine.get_tick(),
                log: get_dispatch_log(limit),
                pending_commands: (commands?.commands ?? []).map((command) => ({
                    action: command.action,
                    payload: command.payload,
                })),
                pending_immediate: (commands?.immediate ?? []).map((command) => ({
                    action: command.action,
                    payload: command.payload,
                })),
                pending_events: (events?.events ?? []).map((event) => ({
                    type: event.type,
                    kind: event.kind,
                    attention_ticks: event.attention_ticks,
                    payload: event.payload,
                })),
                active_event: events?.active_event ?? null,
            };
            console.log(snapshot);
            return snapshot;
        },
    };

    return api;
}

export function install_debug_console(host: debug_console_host_type): sn1_console_type {
    const api = create_debug_console(host);
    (window as unknown as { sn1: sn1_console_type }).sn1 = api;
    console.info("[sn1] Debug console ready. Type sn1.help() for commands.");
    return api;
}
