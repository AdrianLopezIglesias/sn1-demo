import type { entity_manager_definition } from "../02_engine/entity_manager";
import { get_dungeon_doors } from "../03_helpers/boardgame/dungeon_doors";
import { champion_has_key } from "../03_helpers/boardgame/dungeon_doors";
import { find_champion } from "../03_helpers/boardgame/get_board_game_combat";
import { get_match_flow } from "../03_helpers/boardgame/match_flow";

export function draw_dungeon_doors(ctx: CanvasRenderingContext2D, manager: entity_manager_definition): void {
    const flow = get_match_flow(manager);
    const marker = flow?.active_marker_piece_id ? manager.get(flow.active_marker_piece_id) : undefined;
    const champ_id = marker?.components.board_game_piece?.champion_id;
    const champ = champ_id ? find_champion(manager, champ_id) : undefined;

    ctx.save();
    for (const door of get_dungeon_doors(manager)) {
        const open = champion_has_key(champ, door.key_id);
        for (const e of manager.query(["board_game_section"])) {
            const s = e.components.board_game_section!;
            if (s.kind !== "chamber" || s.section_id !== door.section_id) continue;
            for (const r of s.rects) {
                ctx.strokeStyle = open ? "#ffe566" : "#e6c21a";
                ctx.lineWidth = open ? 3 : 5;
                ctx.strokeRect(r.x + 3, r.y + 3, r.w - 6, r.h - 6);
                if (!open) {
                    ctx.fillStyle = "rgba(90, 58, 12, 0.22)";
                    ctx.fillRect(r.x + 3, r.y + 3, r.w - 6, r.h - 6);
                }
                const cx = r.x + r.w / 2;
                const cy = r.y + 18;
                ctx.fillStyle = open ? "#ffe566" : "#1a1410";
                ctx.strokeStyle = "#e6c21a";
                ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.arc(cx, cy, 8, 0, Math.PI * 2);
                ctx.fill();
                ctx.stroke();
            }
        }
    }
    ctx.restore();
}
