import type { god_sim002_sim_component_type } from "../../01_types/components/god_sim002_sim_component";

export function news_harvest_speed(sim: god_sim002_sim_component_type): number {
    return Math.max(0, sim.stats.reading_speed / 100);
}

export function knowledge_pick_ticks(sim: god_sim002_sim_component_type): number {
    return Math.max(0, Math.round(20 * news_harvest_speed(sim)));
}
