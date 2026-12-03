import { pipe } from "remeda";
import type { entity_manager_definition } from "../02_engine/entity_manager";
import type { board_game_mana_color_type } from "../01_types/boardgame/board_game_combat_types";
import { with_location } from "../04_builders/with_location";
import { with_mana_chip } from "../04_builders/with_mana_chip";
import { with_representation } from "../04_builders/with_representation";
import { board_game_mana_hex } from "../03_helpers/boardgame/mana_colors";

const chip_size = 14;

export function spawn_rts_mana_chip(
    manager: entity_manager_definition,
    x: number,
    y: number,
    color: board_game_mana_color_type,
    source_id: number | null = null,
    amount = 1,
) {
    pipe(
        manager.spawn(),
        with_location(x, y, 0),
        with_mana_chip(color, source_id, amount),
        with_representation(
            {
                kind: "boardGameDisc",
                size: chip_size,
                shape: "diamond",
                fill_color: board_game_mana_hex[color],
                border_color: "#1a1410",
                font_color: "#ffffff",
                label: String(amount),
            },
            { x, y, space: "world" },
        ),
    );
}
