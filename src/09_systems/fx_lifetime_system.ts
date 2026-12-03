import type { system_type } from "../02_engine/tick_engine";
import { enqueue_immediate_command, get_command_queue } from "../03_helpers/dispatch/queue_helpers";

function enqueue_immediate_destroy(queue: NonNullable<ReturnType<typeof get_command_queue>>, id: number): void {
    const already =
        (queue.immediate ?? []).some((c) => c.action === "destroy_entity" && c.payload?.id === id) ||
        queue.commands.some((c) => c.action === "destroy_entity" && c.payload?.id === id);
    if (already) return;
    enqueue_immediate_command(queue, {
        action: "destroy_entity",
        payload: { id },
    });
}

export const fx_lifetime_system: system_type = {
    update(manager, _rng, tick) {
        const queue = get_command_queue(manager);
        if (!queue) return;

        for (const e of manager.query(["fx_power_lock"])) {
            const fx = e.components.fx_power_lock!;
            if (tick - fx.created_at_tick < fx.duration_ticks) continue;
            enqueue_immediate_destroy(queue, e.id);
        }

        for (const e of manager.query(["fx_ring"])) {
            const fx = e.components.fx_ring!;
            if (tick - fx.created_at_tick < fx.duration_ticks) continue;
            enqueue_immediate_destroy(queue, e.id);
        }

        for (const e of manager.query(["fx_shockwave"])) {
            const fx = e.components.fx_shockwave!;
            if (tick - fx.created_at_tick < fx.duration_ticks) continue;
            enqueue_immediate_destroy(queue, e.id);
        }

        for (const e of manager.query(["fx_float_text"])) {
            const fx = e.components.fx_float_text!;
            if (tick - fx.created_at_tick < fx.duration_ticks) continue;
            enqueue_immediate_destroy(queue, e.id);
        }

        for (const e of manager.query(["fx_disc"])) {
            const fx = e.components.fx_disc!;
            if (tick - fx.created_at_tick < fx.duration_ticks) continue;
            enqueue_immediate_destroy(queue, e.id);
        }

        for (const e of manager.query(["fx_flight"])) {
            const fx = e.components.fx_flight!;
            if (tick - fx.created_at_tick < fx.duration_ticks) continue;
            enqueue_immediate_destroy(queue, e.id);
        }

        for (const e of manager.query(["fx_fire"])) {
            const fx = e.components.fx_fire!;
            if (fx.duration_ticks <= 0) continue;
            if (tick - fx.created_at_tick < fx.duration_ticks) continue;
            enqueue_immediate_destroy(queue, e.id);
        }

        for (const e of manager.query(["fx_thunder"])) {
            const bolt = e.components.fx_thunder!;
            if (bolt.released_at_tick === null) continue;
            if (tick - bolt.released_at_tick < bolt.linger_ticks) continue;
            enqueue_immediate_destroy(queue, e.id);
        }
    },
};
