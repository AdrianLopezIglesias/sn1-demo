import { type entity_type } from "../01_types/entity";

export const with_spawner =
    (unit_id: string = "basic", interval_ticks: number = 1200) =>
    (e: entity_type): entity_type => {
        e.components.spawner = { unit_id, interval_ticks, last_spawn_tick: 0 };
        return e;
    };
