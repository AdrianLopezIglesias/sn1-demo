import type { entity_type } from "../01_types/entity";

export const with_director_desire_strictness =
    (how_strict_the_worker_takes_director_desires: number) =>
    (e: entity_type): entity_type => {
        e.components.director_desire_strictness = {
            value: how_strict_the_worker_takes_director_desires,
        };
        return e;
    };
