import type { entity_manager_definition } from "../02_engine/entity_manager";
import { draw_pager, draw_panel_heading, draw_resource_list, draw_tier_select, type resource_list_row_type } from "./draw_resource_list";
import type { rts2_dock_component_type } from "../01_types/components/rts2_dock_component";
import type { rts2_skill_id_type } from "../01_types/rts2/rts2_skill";
import type { dock_rect_type } from "../03_helpers/rts2/rts2_dock_layout";
import { get_rts2_resource } from "../07_data/resources/resource_catalog";
import { get_rts2_skill } from "../07_data/skills/skill_catalog";
import {
    rts2_global_cells_rect,
    rts2_global_cells_title_y,
    rts2_first_panel_rect,
    rts2_global_goods_columns,
    rts2_global_list_layout,
    rts2_resource_list_pager,
    rts2_global_tab_rects,
    rts2_global_heatmap_button_rect,
} from "../03_helpers/rts2/rts2_dock_layout";
import {
    world_listed_goods,
    list_filter_of,
    world_listed_ids,
    world_listed_skill_ids,
    world_picked_id,
    world_skill_rows,
    world_worker_resource_rows,
    world_worker_skill_rows,
    type world_plan_verdict_type,
    type world_worker_resource_row_type,
    type world_worker_skill_row_type,
    craft_ability,
    type craft_ability_type,
    world_trade_counts,
} from "../03_helpers/rts2/rts2_world_board";

// The Global panel: the worker detail panel's place and size, listing the whole world.
// And the numbers each worker row shows for the good or recipe picked there.

const heading_color = "#e8dcc8";
const title_color = "#6a5a48";
const text_color = "#e8dcc8";
const dim_color = "#9a8a78";
const picked_fill = "rgba(74, 62, 44, 0.9)";
const picked_stroke = "#e6c21a";

const verdict_colors: Record<world_plan_verdict_type, string> = {
    brewing: "#7ab0e0",
    "would start": "#8ac878",
    "held back": "#e0b050",
    missing: "#e07a6a",
    busy: dim_color,
    "no crafter": dim_color,
    "not wanted": dim_color,
};

function resource_name(resource_id: string): string {
    return get_rts2_resource(resource_id)?.name ?? resource_id;
}

function skill_name(skill_id: string): string {
    return get_rts2_skill(skill_id)?.label ?? skill_id;
}

function text(ctx: CanvasRenderingContext2D, value: string, x: number, y: number, color: string, align: "left" | "right" | "center" = "left", font = "11px sans-serif"): void {
    ctx.fillStyle = color;
    ctx.font = font;
    ctx.textAlign = align;
    ctx.textBaseline = "middle";
    ctx.fillText(value, x, y);
}

function box(ctx: CanvasRenderingContext2D, rect: dock_rect_type, fill: string, stroke: string): void {
    ctx.fillStyle = fill;
    ctx.fillRect(rect.x, rect.y, rect.w, rect.h);
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 1;
    ctx.strokeRect(rect.x + 0.5, rect.y + 0.5, rect.w - 1, rect.h - 1);
}

function worth_label(value: number): string {
    if (value <= 0) return "·";
    return value >= 100 ? value.toFixed(0) : value.toFixed(1);
}

export function global_tab_of(dock: rts2_dock_component_type): "goods" | "crafting" {
    return dock.global_tab === "crafting" ? "crafting" : "goods";
}


// ---------- the panel ----------

// The first panel's place and size, with the same heading and resource list as her wishlist.
export function draw_global_panel(ctx: CanvasRenderingContext2D, manager: entity_manager_definition, dock_state: rts2_dock_component_type, dock: dock_rect_type): void {
    const panel = rts2_first_panel_rect(dock);
    box(ctx, panel, "rgba(12, 10, 9, 0.92)", "#6a5a48");
    const x = panel.x + 12;
    draw_panel_heading(ctx, "Global", x, panel.y + 16, panel.w - 24);
    const tab = global_tab_of(dock_state);
    for (const chip of rts2_global_tab_rects(dock)) {
        const on = chip.id === tab;
        box(ctx, chip.rect, on ? "#3a3228" : "#1c1814", on ? "#c8b090" : "#4a4034");
        text(ctx, chip.label, chip.rect.x + chip.rect.w / 2, chip.rect.y + chip.rect.h / 2, on ? "#f0e6d4" : "#8a7a68", "center");
    }
    const heatmap = rts2_global_heatmap_button_rect(dock);
    const heat_on = dock_state.global_heatmap === true;
    box(ctx, heatmap, heat_on ? "#7a4a1a" : "#1c1814", heat_on ? "#f0a040" : "#4a4034");
    text(ctx, "heatmap", heatmap.x + heatmap.w / 2, heatmap.y + heatmap.h / 2, heat_on ? "#ffe0b0" : "#8a7a68", "center");
    const dot = (value: number) => (value > 0 ? String(value) : "·");
    // Spawners: found by a living worker / standing on the map.
    const found = (known: number, all: number) => (all > 0 ? `${known}/${all}` : "·");
    if (tab === "goods") {
        const listed = world_listed_goods(manager, dock_state.global_resource_id, list_filter_of(dock_state));
        const picked = world_picked_id(
            listed.map((row) => row.resource_id),
            dock_state.global_resource_id,
        );
        const traded = world_trade_counts(manager);
        const rows: resource_list_row_type[] = listed.map((row) => ({
            resource_id: row.resource_id,
            cells: [
                String(row.total),
                dot(row.workers),
                dot(row.spawners),
                found(row.spawner_known, row.spawner_count),
                dot(row.crafters),
                dot(row.bases + row.stations),
                dot(traded.get(row.resource_id)?.in ?? 0),
                dot(traded.get(row.resource_id)?.out ?? 0),
            ],
            color: row.resource_id === picked ? "#f0e6d4" : "#d4c4b0",
            picked: row.resource_id === picked,
        }));
        const pager = rts2_resource_list_pager(dock, rows.length, dock_state.resource_page);
        const page_rows = rows.slice(pager.start, pager.start + pager.size);
        const layout = rts2_global_list_layout(dock, page_rows.length);
        draw_resource_list(
            ctx,
            layout,
            x,
            "world",
            ["resource", "total", "workers", "in spawn", "spawners", "crafters", "other", "trade in", "out"],
            page_rows,
            rts2_global_goods_columns,
        );
        draw_pager(ctx, pager);
        draw_tier_select(ctx, dock, list_filter_of(dock_state), dock_state.tier_menu_open === true);
        return;
    }
    const listed_skills = world_listed_skill_ids(list_filter_of(dock_state));
    const picked = world_picked_id(listed_skills, dock_state.global_skill_id);
    // A recipe shows the icon of what it makes.
    const skill_rows = world_skill_rows(manager).filter((row) => listed_skills.includes(row.skill_id));
    const rows: resource_list_row_type[] = skill_rows.flatMap((row) => {
        const output = get_rts2_skill(row.skill_id)?.recipe.output.resource_id;
        if (output === undefined) return [];
        return [
            {
                resource_id: output,
                cells: [String(row.know), dot(row.brewing), dot(row.attempts), dot(row.successes)],
                color: row.skill_id === picked ? "#f0e6d4" : row.know > 0 ? "#d4c4b0" : title_color,
                picked: row.skill_id === picked,
            },
        ];
    });
    const pager = rts2_resource_list_pager(dock, rows.length, dock_state.resource_page);
    const page_rows = rows.slice(pager.start, pager.start + pager.size);
    const layout = rts2_global_list_layout(dock, page_rows.length);
    draw_resource_list(ctx, layout, x, "recipes", ["makes", "know", "brewing", "tries", "wins"], page_rows);
    draw_pager(ctx, pager);
    draw_tier_select(ctx, dock, list_filter_of(dock_state), dock_state.tier_menu_open === true);
}

// ---------- the numbers on each worker row ----------

// Her plan is worked out for every crafter, so the rows are kept for a moment instead of rebuilt every frame.
const crafter_rows_ttl_ms = 250;
let crafter_rows_cache: { skill_id: rts2_skill_id_type; at: number; rows: Map<number, world_worker_skill_row_type> } | null = null;

function crafter_rows_by_id(manager: entity_manager_definition, skill_id: rts2_skill_id_type): Map<number, world_worker_skill_row_type> {
    const now = Date.now();
    const fresh = crafter_rows_cache !== null && crafter_rows_cache.skill_id === skill_id && now - crafter_rows_cache.at < crafter_rows_ttl_ms;
    if (!fresh) {
        const rows = world_worker_skill_rows(manager, skill_id);
        crafter_rows_cache = { skill_id, at: now, rows: new Map(rows.map((row) => [row.unit_id, row])) };
    }
    return crafter_rows_cache!.rows;
}

// Everything the worker rows need for one frame: her numbers for the picked good, or for the picked recipe.
// One worker's numbers for the picked good: her stock and want, and how well she makes it.
export type global_goods_values_type = { row: world_worker_resource_row_type; ability: craft_ability_type };

export type global_row_values_type =
    | { tab: "goods"; label: string; by_id: Map<number, global_goods_values_type> }
    | { tab: "crafting"; label: string; by_id: Map<number, world_worker_skill_row_type> };

export function global_row_values(manager: entity_manager_definition, dock_state: rts2_dock_component_type): global_row_values_type | null {
    if (global_tab_of(dock_state) === "crafting") {
        const skill_id = world_picked_id(world_listed_skill_ids(list_filter_of(dock_state)), dock_state.global_skill_id);
        if (skill_id === null) return null;
        return { tab: "crafting", label: skill_name(skill_id), by_id: crafter_rows_by_id(manager, skill_id) };
    }
    const listed = world_listed_ids(manager, "goods", dock_state.global_resource_id, list_filter_of(dock_state));
    const resource_id = world_picked_id(listed, dock_state.global_resource_id);
    if (resource_id === null) return null;
    const by_id = new Map<number, global_goods_values_type>();
    for (const row of world_worker_resource_rows(manager, resource_id)) {
        const worker = manager.get(row.unit_id);
        if (worker === undefined) continue;
        by_id.set(row.unit_id, { row, ability: craft_ability(worker, resource_id) });
    }
    return { tab: "goods", label: resource_name(resource_id), by_id };
}

type cell_row_type = { unit_id: number; hp_rect: dock_rect_type; job_rect: dock_rect_type; goal_rect: dock_rect_type };

// The column titles over the worker rows' numbers, in the gap right of the Global button.
export function draw_global_cells_titles(ctx: CanvasRenderingContext2D, dock: dock_rect_type, values: global_row_values_type, sample_row: cell_row_type): void {
    const cells = rts2_global_cells_rect(sample_row);
    const y = rts2_global_cells_title_y(dock);
    const titles = values.tab === "goods" ? ["held", "min", "max", "next", "lvl", "%"] : ["lvl", "chance", "plan"];
    const xs = values.tab === "goods" ? goods_cell_xs(cells) : crafting_cell_xs(cells);
    titles.forEach((title, index) => text(ctx, title, xs[index]!.x, y, title_color, xs[index]!.align, "9px sans-serif"));
}

// Six right-aligned columns across her row: held, min, max, next, then her crafting level and success.
function goods_cell_xs(cells: dock_rect_type): { x: number; align: "left" | "right" }[] {
    const step = cells.w / 6;
    return [1, 2, 3, 4, 5, 6].map((index) => ({ x: cells.x + step * index - 6, align: "right" as const }));
}

function crafting_cell_xs(cells: dock_rect_type): { x: number; align: "left" | "right" }[] {
    return [
        { x: cells.x + 30, align: "right" },
        { x: cells.x + 76, align: "right" },
        { x: cells.x + 88, align: "left" },
    ];
}

// A missing input is named; with the room of the hidden bars, every missing input fits.
function verdict_label(row: world_worker_skill_row_type): string {
    if (row.verdict === "missing" && row.missing.length > 0) {
        return `no ${row.missing.map(resource_name).join(", ")}`;
    }
    return row.verdict;
}

// One worker row's numbers, drawn over her health, storage and activity.
export function draw_global_row_cells(ctx: CanvasRenderingContext2D, values: global_row_values_type, row_layout: cell_row_type): void {
    const cells = rts2_global_cells_rect(row_layout);
    const y = cells.y + cells.h / 2;
    if (values.tab === "goods") {
        const entry = values.by_id.get(row_layout.unit_id);
        if (entry === undefined) return;
        const { row, ability } = entry;
        const xs = goods_cell_xs(cells);
        const numbers = [String(row.held), String(row.too_little), String(row.enough), worth_label(row.next_worth)];
        numbers.forEach((value, index) => text(ctx, value, xs[index]!.x, y, index === 0 ? text_color : "#d4c4b0", "right"));
        // Her crafting level and success for it: a dot for a basic good, a dash when she knows no recipe for it.
        if (ability.kind === "known") {
            text(ctx, String(ability.level), xs[4]!.x, y, text_color, "right");
            text(ctx, `${Math.round(ability.chance * 100)}`, xs[5]!.x, y, ability.chance >= 0.5 ? "#8ac878" : "#e0b050", "right");
        } else {
            const mark = ability.kind === "basic" ? "·" : "–";
            text(ctx, mark, xs[4]!.x, y, title_color, "right");
            text(ctx, mark, xs[5]!.x, y, title_color, "right");
        }
        return;
    }
    const row = values.by_id.get(row_layout.unit_id);
    const xs = crafting_cell_xs(cells);
    if (row === undefined) {
        text(ctx, "does not know it", xs[2]!.x, y, title_color, "left", "10px sans-serif");
        return;
    }
    text(ctx, String(row.level), xs[0]!.x, y, text_color, "right");
    text(ctx, `${Math.round(row.chance * 100)}%`, xs[1]!.x, y, "#d4c4b0", "right");
    text(ctx, verdict_label(row), xs[2]!.x, y, verdict_colors[row.verdict], "left", "10px sans-serif");
}
