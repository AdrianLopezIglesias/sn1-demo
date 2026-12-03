import type { board_game_mana_color_type } from "../../01_types/boardgame/board_game_combat_types";
import { get_asset_image } from "../../12_assets/asset_registry";

const move_art_id: Record<string, string> = {
    rune_spark: "art_firebolt",
    rune_brand: "art_spear_thrust",
    ivy_thorns: "art_barbed_tip",
    ivy_mend: "art_holy_mend",
    nyx_veilcut: "art_veil_step",
    nyx_hex: "art_hex",
    ash_cinder: "art_cinder_burst",
    ash_inferno: "art_fissure",
    fen_tide: "art_tide_lash",
    fen_well: "art_living_stream",
    sol_dawn: "art_lay_on_hands",
    sol_flare: "art_consecrate_strike",
    wall_riftwalk: "art_riftwalk",
    wall_meditate: "art_meditate",
    wall_confrontation: "art_confrontation",
    wall_find_the_truth: "art_find_the_truth",
    onn_corruption: "art_corruption",
    onn_hex: "art_onn_hex",
    onn_summon_voidspark: "art_summon_voidspark",
    onn_dark_atmosphere: "art_dark_atmosphere",
    voidspark_grim_attack: "art_grim_attack",
    ean_fatal_strike: "art_fatal_strike",
    ean_saint_call: "art_saint_call",
    ean_restore: "art_restore",
};

const mana_art_id: Record<board_game_mana_color_type, string> = {
    red: "art_mana_red",
    green: "art_mana_green",
    blue: "art_mana_blue",
    yellow: "art_mana_yellow",
    purple: "art_mana_purple",
};

export function draw_cover_art(
    ctx: CanvasRenderingContext2D,
    asset_id: string | undefined,
    x: number,
    y: number,
    w: number,
    h: number,
): void {
    const img = asset_id ? get_asset_image(asset_id) : null;
    if (!img) {
        ctx.fillStyle = "#1a1612";
        ctx.fillRect(x, y, w, h);
        return;
    }
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, w, h);
    ctx.clip();
    const scale = Math.max(w / img.width, h / img.height);
    const dw = img.width * scale;
    const dh = img.height * scale;
    ctx.drawImage(img, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh);
    ctx.restore();
}

export function draw_move_art(ctx: CanvasRenderingContext2D, move_id: string, x: number, y: number, w: number, h: number): void {
    draw_cover_art(ctx, move_art_id[move_id], x, y, w, h);
}

export function draw_mana_art(
    ctx: CanvasRenderingContext2D,
    color: board_game_mana_color_type,
    x: number,
    y: number,
    w: number,
    h: number,
): void {
    draw_cover_art(ctx, mana_art_id[color], x, y, w, h);
}
