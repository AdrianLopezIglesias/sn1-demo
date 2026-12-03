import type { board_game_portal_color_type } from "../../01_types/boardgame/board_game_types";

export const board_game_portal_colors: readonly board_game_portal_color_type[] = ["red", "blue", "green", "yellow"];

export const board_game_portal_hex: Record<board_game_portal_color_type, string> = {
    red: "#e04545",
    blue: "#3d7eff",
    green: "#3cb86a",
    yellow: "#e6c21a",
};
