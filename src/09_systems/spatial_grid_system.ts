import { type system_type } from "../02_engine/tick_engine";
import { sim_config } from "../../sim_config";

export const spatial_grid_system: system_type = {
    update(manager) {
        const units = manager.query(["location", "chunk"]);

        for (const unit of units) {
            const loc = unit.components.location!;
            const chunk = unit.components.chunk!;

            const current_chunk_x = Math.floor(loc.x.value / sim_config.chunk_size);
            const current_chunk_y = Math.floor(loc.y.value / sim_config.chunk_size);

            if (chunk.x !== current_chunk_x || chunk.y !== current_chunk_y) {
                if (chunk.x !== null && chunk.y !== null) {
                    const old_key = `${chunk.x},${chunk.y}`;
                    const old_set = manager.spatial_grid.get(old_key);
                    if (old_set) old_set.delete(unit.id);
                }

                const new_key = `${current_chunk_x},${current_chunk_y}`;
                if (!manager.spatial_grid.has(new_key)) {
                    manager.spatial_grid.set(new_key, new Set());
                }
                manager.spatial_grid.get(new_key)!.add(unit.id);

                chunk.x = current_chunk_x;
                chunk.y = current_chunk_y;
            }
        }
    },
};
