import type { system_type } from "../02_engine/tick_engine";
import { rts2_clock, rts2_hours_to_ticks } from "../03_helpers/rts2/rts2_clock";
import { season_spawn_mul } from "../03_helpers/rts2/rts2_seasons";
import { live_spawn_rate_hours } from "../03_helpers/rts2/rts2_tempo";

export const rts_mana_spawn_system: system_type = {
    update(manager, _rng, tick, elapsed = 1) {
        const generators = manager.query(["rts2_mana_generator", "location"]);
        if (generators.length === 0) return;
        const cycle = rts2_clock(tick).cycle;

        for (const ent of generators) {
            const gen = ent.components.rts2_mana_generator!;
            const rep = ent.components.representation;
            if (rep) rep.alpha = gen.stored > 0 ? 1 : 0.4;
            if (gen.stored >= gen.max_storage) continue;
            const ticks = rts2_hours_to_ticks(live_spawn_rate_hours(gen.spawn_rate_hours));
            // Counts every tick since the last run, so a generator fills at the same game speed at any interval.
            gen.spawn_progress += (season_spawn_mul(manager, cycle, gen.resource_id) * elapsed) / ticks;
            if (gen.spawn_progress < 1) continue;
            gen.spawn_progress = 0;
            gen.stored = Math.min(gen.max_storage, gen.stored + gen.spawn_quantity);
            if (rep) rep.alpha = gen.stored > 0 ? 1 : 0.4;
        }
    },
};
