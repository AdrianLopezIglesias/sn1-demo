import type { system_type } from "../02_engine/tick_engine";
import type { entity_manager_definition } from "../02_engine/entity_manager";
import type { board_game_section_component_type } from "../01_types/components/board_game_section_component";
import { get_board_view } from "../03_helpers/boardgame/board_camera";
import { draw_chamber_dungeon, draw_chamber_highlights, draw_chamber_portal_glyphs, highlight_state } from "./draw_board_game_section_system";
import { draw_dungeon_doors } from "./draw_dungeon_doors";
import { visible_world_rect } from "./visible_world_rect";
import { make_processor_canvas } from "./processor_canvas";

// Rooms this far past the screen edge still draw, so they never pop in while the camera moves.
const offscreen_margin = 200;

// The floor layer: the dungeon's void, passages and room floors, painted once into a screen-sized picture
// that lives on the processor. The floor never changes during a game, so while the camera stands still
// each frame copies that one picture instead of painting hundreds of rooms again.
// The picture is painted again when the camera pans or zooms, the window is resized, or a new map is built.
type floor_layer_type = {
    canvas: HTMLCanvasElement;
    ctx: CanvasRenderingContext2D;
    key: string;
    sections: board_game_section_component_type[] | null;
};

export class draw_chamber_world_system_definition implements system_type {
    private floor: floor_layer_type | null = null;

    constructor(private ctx: CanvasRenderingContext2D) {}

    update(manager: entity_manager_definition, _rng: unknown, tick: number): void {
        if (!get_board_view(manager)) return;
        const sections = manager.query(["board_game_section"]).map((e) => e.components.board_game_section!);
        const { hover_cells, portal_cells } = highlight_state(manager);
        const passages = manager.query(["dungeon_passages"])[0]?.components.dungeon_passages?.passages ?? [];
        const on_screen = visible_world_rect(this.ctx, offscreen_margin);
        const view = { x: on_screen.left, y: on_screen.top, w: on_screen.right - on_screen.left, h: on_screen.bottom - on_screen.top };
        const floor = this.floor_layer();
        if (floor) {
            this.refresh_floor(floor, sections, passages, tick, view);
            this.ctx.save();
            this.ctx.setTransform(1, 0, 0, 1, 0, 0);
            this.ctx.drawImage(floor.canvas, 0, 0);
            this.ctx.restore();
            draw_chamber_portal_glyphs(this.ctx, sections, tick, view);
        } else {
            draw_chamber_dungeon(this.ctx, sections, passages, tick, view);
        }
        draw_dungeon_doors(this.ctx, manager);
        draw_chamber_highlights(this.ctx, sections, hover_cells, portal_cells);
    }

    private floor_layer(): floor_layer_type | null {
        const { width, height } = this.ctx.canvas;
        if (this.floor && this.floor.canvas.width === width && this.floor.canvas.height === height) return this.floor;
        const { canvas, ctx } = make_processor_canvas(width, height);
        if (!ctx) return null;
        this.floor = { canvas, ctx, key: "", sections: null };
        return this.floor;
    }

    private refresh_floor(
        floor: floor_layer_type,
        sections: board_game_section_component_type[],
        passages: Parameters<typeof draw_chamber_dungeon>[2],
        tick: number,
        view: Parameters<typeof draw_chamber_dungeon>[4],
    ): void {
        const m = this.ctx.getTransform();
        const key = [m.a, m.b, m.c, m.d, m.e, m.f].map((n) => n.toFixed(3)).join(",") + `|${sections.length}|${passages.length}`;
        // A new map spawns new section objects, so the first one changing means the floor must be painted again.
        const same_map = floor.sections !== null && floor.sections.length === sections.length && floor.sections[0] === sections[0];
        if (floor.key === key && same_map) return;
        floor.key = key;
        floor.sections = sections;
        floor.ctx.setTransform(1, 0, 0, 1, 0, 0);
        floor.ctx.clearRect(0, 0, floor.canvas.width, floor.canvas.height);
        floor.ctx.setTransform(m);
        draw_chamber_dungeon(floor.ctx, sections, passages, tick, view, false);
    }
}
