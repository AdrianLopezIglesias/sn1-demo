import { pipe } from "remeda";
import type { entity_manager_definition } from "../02_engine/entity_manager";
import { with_location } from "../04_builders/with_location";
import { with_mana } from "../04_builders/with_mana";
import { with_representation } from "../04_builders/with_representation";
import { with_selectionable } from "../04_builders/with_selectionable";
import { with_rts2_crafter } from "../04_builders/with_rts2_crafter";
import { with_rts2_skills } from "../04_builders/with_rts2_skills";
import { get_rts2_resource } from "../07_data/resources/resource_catalog";

const crafter_size = 32;
const transformer_slots = 4;

export function spawn_transformer(manager: entity_manager_definition, x: number, y: number) {
    const def = get_rts2_resource("hot_water");
    const fill = def?.fill_color ?? "#d4783c";
    return pipe(
        manager.spawn(),
        with_location(x, y, 0),
        with_selectionable(),
        with_mana(transformer_slots),
        with_rts2_skills(["heat_water"]),
        with_rts2_crafter({
            slot_cap: transformer_slots,
            thread_count: 1,
            auto_skill_id: "heat_water",
            provides: ["heat"],
        }),
        with_representation(
            {
                kind: "boardGameDisc",
                size: crafter_size,
                shape: "circle",
                fill_color: fill,
                border_color: "#1a1410",
                icon_asset_id: def?.icon,
            },
            { x, y, space: "world", alpha: 1 },
        ),
    );
}
