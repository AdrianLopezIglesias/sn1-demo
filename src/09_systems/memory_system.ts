import { type system_type } from "../02_engine/tick_engine";
import { type entity_manager_definition } from "../02_engine/entity_manager";
import type { rng_definition } from "../02_engine/rng";
import { sim_config } from "../../sim_config";

export class memory_system_definition implements system_type {
    update(manager: entity_manager_definition, rng: rng_definition, tick: number): void {
        const units = manager.query(["chunk", "memory", "awareness", "location", "sight"]);
        const all_chunks = manager.query(["chunk"]);

        // 1. Build a lookup map once per tick
        const chunk_map = new Map<number, (typeof all_chunks)[0]>();
        for (let i = 0; i < all_chunks.length; i++) {
            chunk_map.set(all_chunks[i].id, all_chunks[i]);
        }

        for (const unit of units) {
            const chunk = unit.components.chunk!;
            const memory = unit.components.memory!;
            const awareness = unit.components.awareness!;
            const loc = unit.components.location!;
            const sight = unit.components.sight!;

            if (chunk.x !== null && chunk.y !== null) {
                const chunk_key = `${chunk.x},${chunk.y}`;
                if (!memory.chunks.has(chunk_key)) {
                    memory.chunks.set(chunk_key, { last_visited: 0, last_seen: 0, last_enemy_seen: 0, last_ally_seen: 0 });
                }
                memory.chunks.get(chunk_key)!.last_visited = tick;
            }

            const min_cx = Math.floor((loc.x.value - sight.range) / sim_config.chunk_size);
            const max_cx = Math.floor((loc.x.value + sight.range) / sim_config.chunk_size);
            const min_cy = Math.floor((loc.y.value - sight.range) / sim_config.chunk_size);
            const max_cy = Math.floor((loc.y.value + sight.range) / sim_config.chunk_size);

            const sight_range_sq = sight.range * sight.range;

            for (let cx = min_cx; cx <= max_cx; cx++) {
                for (let cy = min_cy; cy <= max_cy; cy++) {
                    const c_x = cx * sim_config.chunk_size + sim_config.chunk_size / 2;
                    const c_y = cy * sim_config.chunk_size + sim_config.chunk_size / 2;
                    const dx = c_x - loc.x.value;
                    const dy = c_y - loc.y.value;

                    if (dx * dx + dy * dy <= sight_range_sq) {
                        const c_key = `${cx},${cy}`;
                        if (!memory.chunks.has(c_key)) {
                            memory.chunks.set(c_key, { last_visited: 0, last_seen: 0, last_enemy_seen: 0, last_ally_seen: 0 });
                        }
                        memory.chunks.get(c_key)!.last_seen = tick;
                    }
                }
            }

            for (const enemy_id of awareness.known_enemies) {
                const enemy = chunk_map.get(enemy_id); // 2. O(1) lookup
                if (!enemy || enemy.components.chunk?.x === null) continue;

                const e_chunk = enemy.components.chunk!;
                const e_key = `${e_chunk.x},${e_chunk.y}`;

                if (!memory.chunks.has(e_key)) {
                    memory.chunks.set(e_key, { last_visited: 0, last_seen: 0, last_enemy_seen: 0, last_ally_seen: 0 });
                }
                memory.chunks.get(e_key)!.last_enemy_seen = tick;
            }

            for (const ally_id of awareness.known_allies) {
                const ally = chunk_map.get(ally_id); // 3. O(1) lookup
                if (!ally || ally.components.chunk?.x === null) continue;

                const a_chunk = ally.components.chunk!;
                const a_key = `${a_chunk.x},${a_chunk.y}`;

                if (!memory.chunks.has(a_key)) {
                    memory.chunks.set(a_key, { last_visited: 0, last_seen: 0, last_enemy_seen: 0, last_ally_seen: 0 });
                }
                memory.chunks.get(a_key)!.last_ally_seen = tick;
            }
        }
    }
}
