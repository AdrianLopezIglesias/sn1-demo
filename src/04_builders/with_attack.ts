// src/04_builders/with_attack.ts
import { rng_definition } from "../02_engine/rng";
import { type entity_type } from "../01_types/entity";

export const with_attack =
    (damage: number = 10, range: number = 75, cooldown_ticks: number = 60) =>
    (e: entity_type): entity_type => {
        e.components.attack = { damage, range, cooldown_ticks, last_attack_tick: 0 };
        return e;
    };
