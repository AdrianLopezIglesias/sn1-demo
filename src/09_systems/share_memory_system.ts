import { type system_type } from "../02_engine/tick_engine";
import { type entity_manager_definition } from "../02_engine/entity_manager";

export class share_memory_system_definition implements system_type {
    update(manager: entity_manager_definition): void {
        const units = manager.query(["location", "team", "memory"]);

        // 1. Group by team first
        const team_groups = new Map<string, typeof units>();
        for (let i = 0; i < units.length; i++) {
            const team_id = units[i].components.team!.id;
            if (!team_groups.has(team_id)) team_groups.set(team_id, []);
            team_groups.get(team_id)!.push(units[i]);
        }

        for (const team_units of team_groups.values()) {
            for (let i = 0; i < team_units.length; i++) {
                const sender = team_units[i];
                const share = sender.components.share_memory;

                if (!share || share.range <= 0) continue;

                const s_loc = sender.components.location!;
                const s_mem = sender.components.memory!;
                const range_sq = share.range * share.range; // Squared distance

                // 2. Bidirectional sync: Start from i + 1
                for (let j = i + 1; j < team_units.length; j++) {
                    const receiver = team_units[j];
                    const r_loc = receiver.components.location!;

                    const dx = s_loc.x.value - r_loc.x.value;
                    const dy = s_loc.y.value - r_loc.y.value;
                    const dist_sq = dx * dx + dy * dy;

                    // 3. Compare squared distance
                    if (dist_sq > range_sq) continue;

                    const r_mem = receiver.components.memory!;

                    // Sync Sender to Receiver AND Receiver to Sender simultaneously
                    for (const [key, sChunk] of s_mem.chunks) {
                        let r_chunk = r_mem.chunks.get(key);
                        if (!r_chunk) {
                            r_mem.chunks.set(key, { ...sChunk });
                        } else {
                            r_chunk.last_visited = Math.max(r_chunk.last_visited, sChunk.last_visited);
                            r_chunk.last_seen = Math.max(r_chunk.last_seen, sChunk.last_seen);
                            r_chunk.last_enemy_seen = Math.max(r_chunk.last_enemy_seen, sChunk.last_enemy_seen);
                            r_chunk.last_ally_seen = Math.max(r_chunk.last_ally_seen, sChunk.last_ally_seen);

                            // Propagate highest values back to sender
                            sChunk.last_visited = r_chunk.last_visited;
                            sChunk.last_seen = r_chunk.last_seen;
                            sChunk.last_enemy_seen = r_chunk.last_enemy_seen;
                            sChunk.last_ally_seen = r_chunk.last_ally_seen;
                        }
                    }

                    // Push keys that receiver has but sender doesn't
                    for (const [key, r_chunk] of r_mem.chunks) {
                        if (!s_mem.chunks.has(key)) {
                            s_mem.chunks.set(key, { ...r_chunk });
                        }
                    }
                }
            }
        }
    }
}
