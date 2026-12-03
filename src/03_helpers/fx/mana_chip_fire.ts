import type { entity_type } from "../../01_types/entity";
import type { board_game_mana_color_type } from "../../01_types/boardgame/board_game_combat_types";
import type { fx_fire_colors_type } from "../../01_types/components/fx_fire_component";
import { board_game_mana_hex } from "../boardgame/mana_colors";
import { with_fx_fire } from "../../04_builders/with_fx_fire";
import { prewarm_fire } from "./step_fire";

const mana_fire_palettes: Record<board_game_mana_color_type, fx_fire_colors_type> = {
    red: ["#ffd2c4", "#e04545", "#6a1018"],
    green: ["#d6ffdc", "#3cb86a", "#0c3d20"],
    blue: ["#cfe6ff", "#3d7eff", "#12306a"],
    yellow: ["#fff6b8", "#e6c21a", "#7a5a00"],
    purple: ["#f3d4ff", "#a64de6", "#4a1870"],
};

export function mana_fire_colors(color: board_game_mana_color_type): fx_fire_colors_type {
    return mana_fire_palettes[color] ?? ["#fff6c2", board_game_mana_hex[color] ?? "#ff7a14", "#5a1000"];
}

export function attach_mana_chip_fire(entity: entity_type, mana_color: board_game_mana_color_type, tick = 0): entity_type {
    const loc = entity.components.location;
    const seed = loc
        ? (Math.imul(Math.floor(loc.x.value * 13), 374761393) ^ Math.imul(Math.floor(loc.y.value * 17), 668265263) ^ 91) >>> 0
        : 1;

    with_fx_fire({
        variant: "mana_wisp",
        size: 22,
        intensity: 0.38,
        speed: 0.22,
        body: 0.16,
        space: entity.components.representation?.space ?? "screen",
        colors: mana_fire_colors(mana_color),
        duration_ticks: 0,
        created_at_tick: tick,
        seed: seed === 0 ? 1 : seed,
        spawn_acc: 0,
        spawn_index: 0,
        particles: [],
    })(entity);

    const fx = entity.components.fx_fire;
    if (fx) prewarm_fire(fx, 36);
    return entity;
}
