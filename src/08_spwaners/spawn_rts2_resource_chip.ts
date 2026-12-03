import { pipe } from "remeda";
import type { entity_manager_definition } from "../02_engine/entity_manager";
import type { rts2_resource_id_type } from "../01_types/rts2/rts2_resource_id";
import { with_location } from "../04_builders/with_location";
import { with_rts2_resource_chip } from "../04_builders/with_rts2_resource_chip";
import { with_representation } from "../04_builders/with_representation";
import { get_rts2_resource } from "../07_data/resources/resource_catalog";

const chip_w = 64;
const chip_h = 40;

export function spawn_rts2_resource_chip(
    manager: entity_manager_definition,
    x: number,
    y: number,
    resource_id: rts2_resource_id_type,
    source_id: number | null = null,
    amount = 1,
) {
    const def = get_rts2_resource(resource_id);
    pipe(
        manager.spawn(),
        with_location(x, y, 0),
        with_rts2_resource_chip(resource_id, source_id, amount),
        with_representation(
            {
                kind: "resource_chip",
                width: chip_w,
                height: chip_h,
                icon_asset_id: def?.icon,
                fill_color: def?.fill_color ?? "#c8b090",
                border_color: "#1a1410",
                font_color: "#f4efe2",
                label: String(amount),
            },
            { x, y, space: "world" },
        ),
    );
}
