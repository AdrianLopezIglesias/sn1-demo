import { entity_manager_definition } from "../02_engine/entity_manager";
import { tick_engine_definition } from "../02_engine/tick_engine";
import { rng_definition } from "../02_engine/rng";
import { install_system_entries, install_system_groups, type system_deps_type } from "../02_engine/system_registry";
import { sim_config } from "../../sim_config";
import type { resolved_level_type } from "../01_types/level/level_definition";
import { default_level_id_for_scene, get_level_definition, list_level_ids } from "../07_data/levels/level_catalog";
import { read_stored_level_id, read_stored_resolved_level, resolve_level, write_resolved_level } from "../03_helpers/level/resolve_level";
import type { scene_id_type } from "./scene_definition";
import { get_scene_definition, list_scene_ids } from "./scene_registry";
import type { scene_state_file_type } from "./scene_state";
import { capture_scene_state, load_scene_state, save_scene_state, upload_scene_state } from "./scene_state_io";
import { capture_world_snapshot, is_world_snapshot, restore_world_snapshot } from "./world_snapshot";

export type scene_runtime_type = {
    scene_id: scene_id_type;
    manager: entity_manager_definition;
    engine: tick_engine_definition;
    rng: rng_definition;
    state: scene_state_file_type;
    state_id: string;
    resolved_level?: resolved_level_type;
};

export type scene_manager_hooks_type = {
    /** Called after a scene is loaded / rebound so debug console can refresh handles. */
    on_scene_ready?: (runtime: scene_runtime_type) => void;
};

/**
 * Owns the active scene lifecycle: unload old world, install system groups,
 * load state bag, bind engine. Bootstrap systems (e.g. InitialSpawn) still
 * populate the world on the first tick.
 */
export class scene_manager_definition {
    private runtime: scene_runtime_type | null = null;
    private level_id: string | null = null;

    constructor(
        private deps: Pick<system_deps_type, "canvas" | "ctx">,
        private hooks: scene_manager_hooks_type = {},
    ) {}

    get_runtime(): scene_runtime_type | null {
        return this.runtime;
    }

    list_scenes(): scene_id_type[] {
        return list_scene_ids();
    }

    list_levels(): string[] {
        return list_level_ids();
    }

    async start_level(level_id: string, state_id?: string): Promise<scene_runtime_type> {
        const level_def = get_level_definition(level_id);
        if (!level_def) {
            throw new Error(`Unknown level "${level_id}"`);
        }
        this.level_id = level_def.id;
        return this.change_scene(level_def.scene_id as scene_id_type, state_id);
    }

    /**
     * Tear down current scene (if any) and load another with optional state id.
     */
    async change_scene(scene_id: scene_id_type, state_id?: string): Promise<scene_runtime_type> {
        const def = get_scene_definition(scene_id);
        if (!def) {
            throw new Error(`Unknown scene "${scene_id}"`);
        }

        this.unload();

        const resolved_state_id = state_id ?? def.default_state_id;
        const state = await load_scene_state(scene_id, resolved_state_id, sim_config.seed);
        const resolved_level = this.resolve_active_level(scene_id, state);
        const seed = resolved_level?.run_seed ?? state.seed ?? sim_config.seed;

        const manager = new entity_manager_definition();
        const rng = new rng_definition(seed);
        manager.rng = rng;
        const world = is_world_snapshot(state.data.world) ? state.data.world : null;
        if (world) {
            restore_world_snapshot(manager, world);
            rng.set_state(world.rng_state);
        }
        const engine = new tick_engine_definition(manager, rng);
        if (world) engine.set_tick(world.tick);

        const system_deps = {
            canvas: this.deps.canvas,
            ctx: this.deps.ctx,
            game_mode: scene_id,
            resolved_level,
        };
        install_system_groups(engine, system_deps, def.system_groups);
        if (def.extra_systems?.length) {
            install_system_entries(engine, system_deps, def.extra_systems);
        }

        this.runtime = {
            scene_id,
            manager,
            engine,
            rng,
            state,
            state_id: resolved_state_id,
            resolved_level,
        };

        this.hooks.on_scene_ready?.(this.runtime);
        const level_note = resolved_level
            ? ` level="${resolved_level.id}" map=${resolved_level.map_seed} run=${resolved_level.run_seed}`
            : "";
        console.info(`[sn1] Scene loaded: ${def.title} (${scene_id}) state="${resolved_state_id}"${level_note}`);
        return this.runtime;
    }

    private resolve_active_level(scene_id: scene_id_type, state: scene_state_file_type): resolved_level_type | undefined {
        const requested_id = this.level_id ?? read_stored_level_id(state) ?? default_level_id_for_scene(scene_id);
        if (!requested_id) return undefined;

        const level_def = get_level_definition(requested_id);
        if (!level_def || level_def.scene_id !== scene_id) {
            this.level_id = default_level_id_for_scene(scene_id) ?? null;
            const fallback_id = this.level_id;
            if (!fallback_id) return undefined;
            const fallback_def = get_level_definition(fallback_id);
            if (!fallback_def) return undefined;
            const resolved = resolve_level(fallback_def);
            write_resolved_level(state, resolved);
            return resolved;
        }

        this.level_id = level_def.id;
        const stored = read_stored_resolved_level(state, level_def.id);
        if (stored) return stored;
        const resolved = resolve_level(level_def);
        write_resolved_level(state, resolved);
        return resolved;
    }

    /** Clear world + systems without loading a replacement. */
    unload(): void {
        if (!this.runtime) return;
        this.runtime.manager.clear();
        this.runtime.engine.clear_systems();
        this.runtime = null;
    }

    /**
     * Save current scene bag to localStorage.
     * Does not yet serialize full ECS entities.
     */
    save_current_state(
        state_id?: string,
        extra_data?: Record<string, unknown>,
    ): { ok: true; key: string; json: string } | { ok: false; error: string } {
        if (!this.runtime) {
            return { ok: false, error: "No active scene" };
        }
        const id = state_id ?? this.runtime.state_id;
        const seed = this.runtime.resolved_level?.run_seed ?? this.runtime.state.seed ?? sim_config.seed;
        const tick = this.runtime.engine.get_tick();
        const world = capture_world_snapshot(this.runtime.manager, this.runtime.rng, tick);
        const state = capture_scene_state(this.runtime.scene_id, seed, {
            ...this.runtime.state.data,
            ...extra_data,
            tick,
            world,
        });
        this.runtime.state = state;
        this.runtime.state_id = id;
        // To disk first (a grown colony is far past what the browser's localStorage holds), then the browser as a small fallback.
        void upload_scene_state(state, id);
        const local = save_scene_state(state, id);
        return local.ok ? local : { ok: true, key: `saves/${state.scene_id}/${id}`, json: "" };
    }

    /** Reload active scene from a state id (or default). */
    async reload(state_id?: string): Promise<scene_runtime_type> {
        if (!this.runtime) {
            throw new Error("No active scene to reload");
        }
        return this.change_scene(this.runtime.scene_id, state_id ?? this.runtime.state_id);
    }
}
