import { pipe } from "remeda";
import type { entity_manager_definition } from "../02_engine/entity_manager";
import type { rts2_skill_id_type } from "../01_types/rts2/rts2_skill";
import { with_location } from "../04_builders/with_location";
import { with_representation } from "../04_builders/with_representation";
import { with_selectionable } from "../04_builders/with_selectionable";
import { with_rts2_recipe_scroll } from "../04_builders/with_rts2_recipe_scroll";

const recipe_scroll_size = 10;

// A recipe lying on the map: a small parchment square marked "R".
export function spawn_rts2_recipe_scroll(manager: entity_manager_definition, x: number, y: number, skill_id: rts2_skill_id_type, tick: number) {
    return pipe(
        manager.spawn(),
        with_location(x, y, 0),
        with_selectionable(),
        with_rts2_recipe_scroll(skill_id, tick),
        with_representation(
            {
                kind: "boardGameDisc",
                size: recipe_scroll_size,
                shape: "square",
                fill_color: "#e8dcb0",
                border_color: "#5a4020",
                label: "R",
            },
            { x, y, space: "world", alpha: 1 },
        ),
    );
}
