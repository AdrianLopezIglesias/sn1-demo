import { entity_manager_definition } from "./entity_manager";
import { rng_definition } from "./rng";

export type system_type = {
    /** elapsed = ticks since this system last ran (1 for most sim systems; can be larger for visual ones). */
    update(manager: entity_manager_definition, rng: rng_definition, tick: number, elapsed?: number): void;
};

type system_record_type = {
    name: string;
    system: system_type;
    tick_interval: number;
    last_tick: number;
    priority: number;
    pausable: boolean;
    render: boolean;
    /** Runs at most once per frame, right before render, catching up on all ticks since its last run. */
    visual: boolean;
};

export class tick_engine_definition {
    private ledger: system_record_type[] = [];
    private current_tick: number = 0;
    // Raw ms per system; formatted only when someone asks (get_metrics), not on every call.
    private metrics: Record<string, number> = {};
    // Asked once per drawing: drawing systems at the priorities it returns true for are skipped this time.
    private skip_render: ((priority: number) => boolean) | null = null;

    constructor(
        private manager: entity_manager_definition,
        private rng: rng_definition,
    ) {}

    add_system(
        system: system_type,
        interval: number,
        priority: number = 50,
        pausable: boolean = true,
        render: boolean = false,
        visual: boolean = false,
    ) {
        const sys_name = system.constructor.name;

        this.ledger.push({
            name: sys_name,
            system,
            tick_interval: interval,
            last_tick: 0,
            priority,
            pausable,
            render,
            visual,
        });

        this.ledger.sort((a, b) => a.priority - b.priority);
    }

    advance(ticks: number = 1) {
        for (let i = 0; i < ticks; i++) {
            this.current_tick++;
            this.process_sim_ledger();
        }
    }

    pump_unpausable() {
        for (const record of this.ledger) {
            if (record.render) {
                continue;
            }
            if (record.pausable) {
                continue;
            }
            record.system.update(this.manager, this.rng, this.current_tick);
        }
    }

    render() {
        this.process_visual_ledger();
        this.process_render_ledger();
    }

    /** Lets the host rest some drawing systems (the sky view while the hero is in first person). Null draws them all. */
    set_render_skip(skip: ((priority: number) => boolean) | null): void {
        this.skip_render = skip;
    }

    get_tick(): number {
        return this.current_tick;
    }

    set_tick(tick: number): void {
        this.current_tick = Math.max(0, tick);
    }

    list_systems(): { name: string; priority: number; interval: number; render: boolean; pausable: boolean; visual: boolean }[] {
        return this.ledger.map((r) => ({
            name: r.name,
            priority: r.priority,
            interval: r.tick_interval,
            render: r.render,
            pausable: r.pausable,
            visual: r.visual,
        }));
    }

    get_metrics(): Record<string, string> {
        const formatted: Record<string, string> = {};
        for (const name in this.metrics) {
            formatted[name] = this.metrics[name].toFixed(2) + "ms";
        }
        return formatted;
    }

    /** Remove all systems and reset tick (scene unload / reinstall). */
    clear_systems(): void {
        this.ledger = [];
        this.current_tick = 0;
        this.metrics = {};
    }

    /** point_type the engine at a new world (after scene swap). */
    rebind(manager: entity_manager_definition, rng: rng_definition): void {
        this.manager = manager;
        this.rng = rng;
        this.manager.rng = rng;
        this.clear_systems();
    }

    private is_finished(): boolean {
        const states = this.manager.query(["game_state"]);
        return states.length > 0 && states[0].components.game_state!.status === "finished";
    }

    private process_sim_ledger() {
        const finished = this.is_finished();

        for (const record of this.ledger) {
            if (record.render || record.visual) continue;
            if (finished && record.pausable) continue;

            const delta = this.current_tick - record.last_tick;
            if (delta >= record.tick_interval) {
                const start = performance.now();

                record.system.update(this.manager, this.rng, this.current_tick, delta);

                const end = performance.now();
                this.metrics[record.name] = end - start;

                record.last_tick = this.current_tick;
            }
        }
    }

    /** Visual systems: once per frame, handed every tick that passed since their last run. */
    private process_visual_ledger() {
        const finished = this.is_finished();

        for (const record of this.ledger) {
            if (!record.visual) continue;
            if (finished && record.pausable) continue;

            const delta = this.current_tick - record.last_tick;
            if (delta < record.tick_interval || delta <= 0) continue;

            const start = performance.now();
            record.system.update(this.manager, this.rng, this.current_tick, delta);
            const end = performance.now();
            this.metrics[record.name] = end - start;

            record.last_tick = this.current_tick;
        }
    }

    private process_render_ledger() {
        const skip = this.skip_render;
        for (const record of this.ledger) {
            if (!record.render) continue;
            if (skip && skip(record.priority)) continue;

            const start = performance.now();
            record.system.update(this.manager, this.rng, this.current_tick);
            const end = performance.now();
            this.metrics[record.name] = end - start;
        }
    }
}
