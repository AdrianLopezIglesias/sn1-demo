import { pipe } from "remeda";
import type { entity_manager_definition } from "../02_engine/entity_manager";
import type { rts2_resource_id_type } from "../01_types/rts2/rts2_resource_id";
import type { rts2_generator_kind_type } from "../01_types/components/rts2_mana_generator_component";
import { with_location } from "../04_builders/with_location";
import { with_rts2_mana_generator } from "../04_builders/with_rts2_mana_generator";
import { with_representation } from "../04_builders/with_representation";
import { with_selectionable } from "../04_builders/with_selectionable";
import { get_rts2_resource } from "../07_data/resources/resource_catalog";
import { clamp_generator_storage } from "../07_data/sim_config/rts2_scene_config";
import { rts2_generator_slowdown } from "../07_data/policy/generators";

const generator_size = 32;

export function spawn_rts_mana_generator(
    manager: entity_manager_definition,
    x: number,
    y: number,
    resource_id: rts2_resource_id_type,
    opts: {
        kind: rts2_generator_kind_type;
        spawn_rate_hours: number;
        max_storage: number;
        spawn_quantity: number;
        spawn_progress: number;
    },
) {
    const def = get_rts2_resource(resource_id);
    const fill = def?.fill_color ?? "#c8b090";
    const spawn_quantity = Math.max(1, opts.spawn_quantity);
    return pipe(
        manager.spawn(),
        with_location(x, y, 0),
        with_selectionable(),
        with_rts2_mana_generator({
            resource_id,
            kind: opts.kind,
            spawn_rate_hours: Math.max(0.1, opts.spawn_rate_hours) * rts2_generator_slowdown,
            max_storage: clamp_generator_storage(spawn_quantity, opts.max_storage),
            spawn_quantity,
            spawn_progress: opts.spawn_progress,
            stored: 0,
        }),
        with_representation(
            {
                kind: "boardGameDisc",
                size: generator_size,
                shape: "circle",
                fill_color: fill,
                border_color: "#1a1410",
                icon_asset_id: def?.icon,
            },
            { x, y, space: "world", alpha: 0.4 },
        ),
    );
}
