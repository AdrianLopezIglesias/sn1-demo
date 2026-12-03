import { rts2_tempo_knobs, rts2_tempo_steps, type rts2_tempo_knob_id_type } from "./rts2_tempo";
import type { rts2_unit_row_type } from "../../01_types/rts2/rts2_unit_row";
import type { rts2_base_row_type } from "../../01_types/rts2/rts2_base_row";
import type { rts2_dock_tab_type, rts2_global_tab_type, rts2_unit_tab_type } from "../../01_types/components/rts2_dock_component";
import { rts2_manual_spawn_recipes } from "../../07_data/recipes/unit_recipes";

export const rts2_dock_width = 380;

export type dock_rect_type = { x: number; y: number; w: number; h: number };

export function rts2_dock_rect(canvas_w: number, canvas_h: number): dock_rect_type {
    return {
        x: canvas_w - rts2_dock_width,
        y: 0,
        w: rts2_dock_width,
        h: canvas_h,
    };
}

// ---------- pages ----------
// A long list shows one page at a time, with a small pager: ‹ 2/3 ›.

export type rts2_page_type = { page: number; pages: number; start: number; size: number };

// Which page a list of `count` items shows, `size` per page: the asked page, kept inside the pages that exist.
export function rts2_page_of(count: number, size: number, asked: number | undefined): rts2_page_type {
    const per_page = Math.max(1, size);
    const pages = Math.max(1, Math.ceil(count / per_page));
    const page = Math.min(pages - 1, Math.max(0, Math.floor(asked ?? 0)));
    return { page, pages, start: page * per_page, size: per_page };
}

export type rts2_pager_type = rts2_page_type & { prev: dock_rect_type; next: dock_rect_type; label: { x: number; y: number } };

const pager_button_w = 18;
const pager_label_w = 40;

// A pager starting at (x, y), h tall: a back button, the "2/3" label, and a forward button.
export function rts2_pager_at(x: number, y: number, h: number, page: rts2_page_type): rts2_pager_type {
    return {
        ...page,
        prev: { x, y, w: pager_button_w, h },
        label: { x: x + pager_button_w + pager_label_w / 2, y: y + h / 2 },
        next: { x: x + pager_button_w + pager_label_w, y, w: pager_button_w, h },
    };
}

export type unit_table_layout_type = {
    header: dock_rect_type;
    tabs: { id: rts2_dock_tab_type; label: string; rect: dock_rect_type }[];
    title: dock_rect_type;
    columns: dock_rect_type;
    // The workers list's pager, in the last row's place, when there are more workers than rows. Null when they all fit.
    pager: rts2_pager_type | null;
    rows: {
        unit_id: number;
        rect: dock_rect_type;
        name_rect: dock_rect_type;
        type_rect: dock_rect_type;
        strictness_rect: dock_rect_type;
        hp_rect: dock_rect_type;
        carry_rect: dock_rect_type;
        job_rect: dock_rect_type;
        goal_rect: dock_rect_type;
        preferred_rect: dock_rect_type;
        region_rect: dock_rect_type;
        role_rect: dock_rect_type;
        skills_rect: dock_rect_type;
    }[];
    detail: {
        y: number;
        content_y: number;
        action_rects: dock_rect_type[];
        inv_rect: dock_rect_type;
        inv_cell: number;
        inv_gap: number;
        inv_n: number;
    };
};

export const rts2_worker_extension_width = 440;
export const rts2_worker_detail_width = 360;
export const rts2_worker_statistics_width = 360;

// The side panels, counted outward from the dock. Every panel is the same size.
// First: the resource list (her wishlist and genes, or the whole world while Global is on).
// Second: her needs and crafts. Then statistics and trades, left of the second.
export function rts2_first_panel_rect(dock: dock_rect_type): dock_rect_type {
    return { x: dock.x - rts2_worker_extension_width, y: dock.y, w: rts2_worker_extension_width, h: dock.h };
}

export function rts2_second_panel_rect(dock: dock_rect_type): dock_rect_type {
    const first = rts2_first_panel_rect(dock);
    return { x: first.x - rts2_worker_detail_width, y: dock.y, w: rts2_worker_detail_width, h: dock.h };
}

// In first person the selected worker's page folds down to her needs panel, moved up against the dock, so the
// view stays wide. The first-person toggle system sets this on every tick, so every panel user sees the same layout.
let worker_panels_folded = false;

export function set_worker_panels_folded(folded: boolean): void {
    worker_panels_folded = folded;
}

export function worker_panels_are_folded(): boolean {
    return worker_panels_folded;
}

// Her needs and crafts: the second panel out from the dock, or the first while her page is folded.
export function rts2_worker_detail_rect(dock: dock_rect_type): dock_rect_type {
    return worker_panels_folded ? rts2_first_panel_rect(dock) : rts2_second_panel_rect(dock);
}

// The "heatmap" toggle in the top right corner of the worker detail panel.
export function rts2_worker_heatmap_button_rect(dock: dock_rect_type): dock_rect_type {
    const panel = rts2_worker_detail_rect(dock);
    const w = 76;
    return { x: panel.x + panel.w - 12 - w, y: panel.y + 5, w, h: 22 };
}

// The tab buttons under the worker panel's title: needs, skills, trades.
export const rts2_worker_tabs: readonly { id: rts2_unit_tab_type; label: string }[] = [
    { id: "needs", label: "needs" },
    { id: "skills", label: "skills" },
    { id: "trades", label: "trades" },
];
export const rts2_worker_tab_row_h = 28;

export function rts2_worker_tab_rects(dock: dock_rect_type): dock_rect_type[] {
    const panel = rts2_worker_detail_rect(dock);
    const w = 72;
    const gap = 4;
    return rts2_worker_tabs.map((_, i) => ({ x: panel.x + 12 + i * (w + gap), y: panel.y + 32, w, h: 22 }));
}

// The open worker tab. Older saves, and tabs that are gone, open on needs.
export function rts2_worker_tab_of(unit_tab: string | undefined): rts2_unit_tab_type {
    return rts2_worker_tabs.some((t) => t.id === unit_tab) ? (unit_tab as rts2_unit_tab_type) : "needs";
}

// The first panel when it shows the selected worker: her wishlist and genes.
// Only there while the units tab shows exactly one worker.
export function rts2_worker_extension_rect(
    dock: dock_rect_type,
    tab: rts2_dock_tab_type,
    rows: readonly rts2_unit_row_type[],
    selected_ids: readonly number[],
): dock_rect_type | null {
    if (worker_panels_folded) return null;
    if (tab !== "units" || selected_ids.length !== 1) return null;
    if (!rows.some((row) => row.unit_id === selected_ids[0])) return null;
    return rts2_first_panel_rect(dock);
}

// Where the statistics panel's content starts, under its heading.
export function rts2_statistics_content_y(rect: dock_rect_type): number {
    return rect.y + 32;
}

// The selected worker's statistics: left of her needs and crafts (the second panel), on the bottom half of the screen.
// There whenever the genetic panel is.
export function rts2_worker_statistics_rect(
    dock: dock_rect_type,
    tab: rts2_dock_tab_type,
    rows: readonly rts2_unit_row_type[],
    selected_ids: readonly number[],
): dock_rect_type | null {
    // Hidden for now, so the trades panel gets the whole column. Set rts2_show_worker_statistics to bring it back.
    if (!rts2_show_worker_statistics) return null;
    const extension = rts2_worker_extension_rect(dock, tab, rows, selected_ids);
    if (!extension) return null;
    const detail = rts2_worker_detail_rect(dock);
    const half = Math.floor(dock.h / 2);
    return { x: detail.x - rts2_worker_statistics_width, y: dock.y + half, w: rts2_worker_statistics_width, h: dock.h - half };
}

// The statistics panel (lineage, offspring, remedies, trade sums) under the trades panel. Off: trades take its place.
export const rts2_show_worker_statistics = false;

// The two trust boxes on a unit row (blue: her trust, green: the other's trust), drawn where the row's job sits.
// With one worker selected, clicking them on another worker's row narrows the trades panel to that pair.
export const rts2_trust_box_w = 36;
export const rts2_trust_box_gap = 4;
export function rts2_trust_boxes_rect(job_rect: dock_rect_type): dock_rect_type {
    return { x: job_rect.x, y: job_rect.y, w: rts2_trust_box_w * 2 + rts2_trust_box_gap, h: job_rect.h };
}

// The trades panel: her trades tab, filling the worker panel under its tab buttons.
export function rts2_worker_trades_rect(
    dock: dock_rect_type,
    tab: rts2_dock_tab_type,
    rows: readonly rts2_unit_row_type[],
    selected_ids: readonly number[],
    unit_tab: rts2_unit_tab_type,
): dock_rect_type | null {
    if (unit_tab !== "trades") return null;
    const extension = rts2_worker_extension_rect(dock, tab, rows, selected_ids);
    if (!extension) return null;
    const detail = rts2_worker_detail_rect(dock);
    const top = detail.y + 32 + rts2_worker_tab_row_h;
    return { x: detail.x, y: top, w: detail.w, h: detail.y + detail.h - top };
}

// The "copy" button in the trades panel's heading: copies her trade history as text.
export function rts2_trades_copy_button_rect(trades: dock_rect_type): dock_rect_type {
    const w = 52;
    return { x: trades.x + trades.w - 12 - w, y: trades.y + 5, w, h: 20 };
}

// The scope buttons in the trades panel's heading, left of "copy": all goods, the picked item, the item and its parts.
export function rts2_trades_scope_button_rects(trades: dock_rect_type): dock_rect_type[] {
    const copy = rts2_trades_copy_button_rect(trades);
    const w = 44;
    const gap = 4;
    return [2, 1, 0].map((from_right) => ({ x: copy.x - (from_right + 1) * (w + gap), y: copy.y, w, h: copy.h }));
}

// The dock always lists every worker; the selected one is highlighted, its detail opens on the left.
export function rts2_dock_unit_list(rows: readonly rts2_unit_row_type[], _selected_ids: readonly number[]): rts2_unit_row_type[] {
    return [...rows];
}

export function rts2_unit_table_for_selection(
    dock: dock_rect_type,
    rows: readonly rts2_unit_row_type[],
    selected_ids: readonly number[],
    page?: number,
): unit_table_layout_type {
    const list = rts2_dock_unit_list(rows, selected_ids);
    const picked = selected_ids.length === 1 ? list.find((row) => row.unit_id === selected_ids[0]) : undefined;
    return rts2_unit_table_layout(
        dock,
        list,
        picked
            ? {
                  action_count: picked.skill_ids.length,
              }
            : null,
        page,
    );
}

const pad = 10;
const header_h = 32;
const tab_h = 28;
const title_h = 22;
const col_h = 20;
const row_h = 34;
// A worker row in the workers list: her usual line, and a second, thinner line under it
// with a small square for every good her skills make (skills_rect).
const unit_skills_line_h = 14;
const unit_row_h = row_h + unit_skills_line_h;

export const rts2_skill_button_h = 34;

export const rts2_role_options = ["civilian", "soldier"] as const;

export const rts2_dock_clock_w = 92;

// The clock sits at the right end of the tab row.
export function rts2_dock_clock_rect(dock: dock_rect_type): dock_rect_type {
    return { x: dock.x + dock.w - pad - rts2_dock_clock_w, y: dock.y + 4, w: rts2_dock_clock_w, h: tab_h };
}

export function rts2_dock_tabs(dock: dock_rect_type): unit_table_layout_type["tabs"] {
    const inner_x = dock.x + pad;
    const inner_w = dock.w - pad * 2 - rts2_dock_clock_w - 6;
    const tab_defs: { id: rts2_dock_tab_type; label: string }[] = [
        { id: "units", label: "Units" },
        { id: "settings", label: "Settings" },
    ];
    const tab_w = Math.floor(inner_w / tab_defs.length);
    return tab_defs.map((t, i) => ({
        id: t.id,
        label: t.label,
        rect: { x: inner_x + tab_w * i, y: dock.y + 4, w: tab_w, h: tab_h },
    }));
}

// ---------- resource list ----------
// One row per resource: its icon, then a few numbers in fixed columns.
// Her wishlist on the first panel uses it, and so does the Global panel, so both read the same.

export const rts2_resource_list_cell = 26;
export const rts2_resource_list_item_h = rts2_resource_list_cell + 4;
// Where each column starts, from the list's left edge. The first column is the icon, the second its tier.
export const rts2_resource_list_columns: readonly number[] = [0, 44, 72, 125, 185, 245, 300, 355, 395];
// The Global goods list has one more number (how many spawners), so its columns sit a little closer.
export const rts2_global_goods_columns: readonly number[] = [0, 44, 72, 118, 166, 216, 264, 310, 360, 400];
const resource_list_title_gap = 8;
const resource_list_header_gap = 14;

export type rts2_resource_list_layout_type = {
    title_y: number;
    header_y: number;
    // One rect per row, the full width of the list: the icon's middle is at rect.y + rect.h / 2.
    rows: dock_rect_type[];
    // Where the next section can start.
    bottom: number;
};

export function rts2_resource_list_layout(x: number, y: number, w: number, count: number): rts2_resource_list_layout_type {
    const title_y = y + resource_list_title_gap;
    const header_y = title_y + resource_list_header_gap;
    const first_y = header_y + resource_list_header_gap / 2 + 4;
    const rows = Array.from({ length: count }, (_, index) => ({
        x: x - 4,
        y: first_y + index * rts2_resource_list_item_h,
        w: w + 8,
        h: rts2_resource_list_item_h,
    }));
    return { title_y, header_y, rows, bottom: first_y + count * rts2_resource_list_item_h + 4 };
}

// A section title with a rule under it, on a side panel: its content starts this far below.
export const rts2_panel_heading_h = 24;

// The resource lists (her wishlist and the Global list) show this many rows a page.
export const rts2_resource_list_page_size = 40;

// The resource list's pager: on its title line in the first panel, right after the title ("wishlist", "world").
// Both lists start right under the panel heading, so it sits in the same place for both.
export function rts2_resource_list_pager(dock: dock_rect_type, count: number, page: number | undefined): rts2_pager_type {
    const panel = rts2_first_panel_rect(dock);
    const list_top = panel.y + 16 + rts2_panel_heading_h;
    const title_y = rts2_resource_list_layout(panel.x + 12, list_top, panel.w - 24, 0).title_y;
    return rts2_pager_at(panel.x + 12 + 64, title_y - 8, 16, rts2_page_of(count, rts2_resource_list_page_size, page));
}

// The tier dropdown: on the resource list's title line, right-aligned in the first panel.
// Her wishlist and the Global list both start right under the panel heading, so it sits in the same place for both.
const tier_select_w = 110;
const tier_option_h = 22;

export function rts2_tier_select_rect(dock: dock_rect_type): dock_rect_type {
    const panel = rts2_first_panel_rect(dock);
    const list_top = panel.y + 16 + rts2_panel_heading_h;
    const title_y = rts2_resource_list_layout(panel.x + 12, list_top, panel.w - 24, 0).title_y;
    return { x: panel.x + panel.w - 12 - tier_select_w, y: title_y - 9, w: tier_select_w, h: 18 };
}

// The open dropdown's choices, one under another, right below it.
export function rts2_tier_option_rects(dock: dock_rect_type, count: number): dock_rect_type[] {
    const select = rts2_tier_select_rect(dock);
    return Array.from({ length: count }, (_, index) => ({
        x: select.x,
        y: select.y + select.h + 2 + index * tier_option_h,
        w: select.w,
        h: tier_option_h,
    }));
}

// ---------- Global ----------
// The Global button sits in the gap between the tab row and the workers list on the units tab.
// While it is on, the first panel (same place, same size) lists the whole world in the resource list,
// and each worker row shows her numbers for the good or recipe picked there, where her trust or activity sits.

export function rts2_global_button_rect(dock: dock_rect_type): dock_rect_type {
    return { x: dock.x + pad, y: dock.y + header_h + 3, w: 90, h: 22 };
}

const global_tab_w = 72;

// The goods / crafting switch, in the first panel's top right corner.
export function rts2_global_tab_rects(dock: dock_rect_type): { id: rts2_global_tab_type; label: string; rect: dock_rect_type }[] {
    const panel = rts2_first_panel_rect(dock);
    const tabs: { id: rts2_global_tab_type; label: string }[] = [
        { id: "goods", label: "goods" },
        { id: "crafting", label: "crafting" },
    ];
    const right = panel.x + panel.w - 12;
    return tabs.map((tab, index) => ({
        ...tab,
        rect: { x: right - (tabs.length - index) * (global_tab_w + 4) + 4, y: panel.y + 5, w: global_tab_w, h: 22 },
    }));
}

// The global heatmap toggle, left of the goods / crafting switch.
export function rts2_global_heatmap_button_rect(dock: dock_rect_type): dock_rect_type {
    const first_tab = rts2_global_tab_rects(dock)[0]!.rect;
    const w = 76;
    return { x: first_tab.x - 8 - w, y: first_tab.y, w, h: first_tab.h };
}

// The Global panel's list: under its heading, as many rows as fit in the panel.
export function rts2_global_list_layout(dock: dock_rect_type, count: number): rts2_resource_list_layout_type {
    const panel = rts2_first_panel_rect(dock);
    const x = panel.x + 12;
    const top = panel.y + 16 + rts2_panel_heading_h;
    const probe = rts2_resource_list_layout(x, top, panel.w - 24, 0);
    const fits = Math.max(0, Math.floor((panel.y + panel.h - pad - probe.bottom) / rts2_resource_list_item_h));
    return rts2_resource_list_layout(x, top, panel.w - 24, Math.min(count, fits));
}

// The colony's needs panel: the second panel out from the dock, beside the Global list, laid out like a worker's needs.
export function rts2_global_needs_rect(dock: dock_rect_type): dock_rect_type {
    return rts2_second_panel_rect(dock);
}

// The part of a worker row that shows her numbers while Global is on: from her health bar to the row's end.
// With Global on, her health and storage bars are hidden, so her numbers start where her health bar sits.
export function rts2_global_cells_rect(row: { hp_rect: dock_rect_type; job_rect: dock_rect_type; goal_rect: dock_rect_type }): dock_rect_type {
    const x = row.hp_rect.x;
    return { x, y: row.job_rect.y, w: row.goal_rect.x + row.goal_rect.w - x, h: row.job_rect.h };
}

// Where the column titles for the worker rows' numbers sit: in the gap right of the Global button.
export function rts2_global_cells_title_y(dock: dock_rect_type): number {
    const button = rts2_global_button_rect(dock);
    return button.y + button.h / 2;
}

export type action_button_layout_type = {
    recipe_id: string;
    rect: dock_rect_type;
};

export function rts2_action_layout(dock: dock_rect_type, start_y?: number, recipe_ids?: readonly string[]): action_button_layout_type[] {
    const inner_x = dock.x + pad;
    const inner_w = dock.w - pad * 2;
    const y0 = start_y ?? dock.y + header_h + tab_h + title_h + 8;
    const gap = 6;
    const btn_h = 36;
    const recipes = recipe_ids ? rts2_manual_spawn_recipes.filter((r) => recipe_ids.includes(r.id)) : [...rts2_manual_spawn_recipes];
    return recipes.map((recipe, i) => ({
        recipe_id: recipe.id,
        rect: {
            x: inner_x,
            y: y0 + i * (btn_h + gap),
            w: inner_w,
            h: btn_h,
        },
    }));
}

export type base_table_layout_type = {
    title: dock_rect_type;
    columns: dock_rect_type;
    rows: { base_id: number; rect: dock_rect_type; name_rect: dock_rect_type }[];
    detail_y: number;
    offer_rect: dock_rect_type;
    inv_rect: dock_rect_type;
    inv_cell: number;
    inv_gap: number;
    inv_n: number;
};

export function rts2_base_table_layout(dock: dock_rect_type, rows: readonly rts2_base_row_type[]): base_table_layout_type {
    const inner_x = dock.x + pad;
    const inner_w = dock.w - pad * 2;
    const title_y = dock.y + header_h + tab_h;
    const col_y = title_y + title_h;
    const body_y = col_y + col_h;
    const max_rows = Math.max(1, Math.min(rows.length, 6));
    const shown = rows.slice(0, max_rows);
    const name_w = 88;
    const detail_y = body_y + shown.length * row_h + 12;
    const inv_n = 10;
    const inv_gap = 2;
    const inv_cell = Math.max(1, Math.floor((inner_w - inv_gap * (inv_n - 1)) / inv_n));
    const inv_h = inv_cell * inv_n + inv_gap * (inv_n - 1);
    return {
        title: { x: inner_x, y: title_y, w: inner_w, h: title_h },
        columns: { x: inner_x, y: col_y, w: inner_w, h: col_h },
        rows: shown.map((row, i) => {
            const y = body_y + i * row_h;
            return {
                base_id: row.base_id,
                rect: { x: inner_x, y, w: inner_w, h: row_h },
                name_rect: {
                    x: inner_x + 2,
                    y: y + 4,
                    w: name_w - 6,
                    h: row_h - 8,
                },
            };
        }),
        detail_y,
        offer_rect: {
            x: inner_x,
            y: detail_y,
            w: inner_w,
            h: 28,
        },
        inv_rect: {
            x: inner_x,
            y: detail_y + 36,
            w: inv_cell * inv_n + inv_gap * (inv_n - 1),
            h: inv_h,
        },
        inv_cell,
        inv_gap,
        inv_n,
    };
}

export function rts2_unit_table_layout(
    dock: dock_rect_type,
    rows: readonly rts2_unit_row_type[],
    detail_opts?: {
        action_count?: number;
    } | null,
    page?: number,
): unit_table_layout_type {
    const inner_x = dock.x + pad;
    const inner_w = dock.w - pad * 2;
    const tabs = rts2_dock_tabs(dock);
    const title_y = dock.y + header_h + tab_h;
    const col_y = title_y;
    const name_w = 72;
    const type_w = 26;
    const strictness_w = 0;
    const hp_w = 62;
    const carry_w = 50;
    const job_w = 48;
    const goal_w = inner_w - name_w - type_w - strictness_w - hp_w - carry_w - job_w;
    const hp_x = inner_x + name_w + type_w + strictness_w;
    const carry_x = hp_x + hp_w;
    const job_x = carry_x + carry_w;
    const goal_x = job_x + job_w;
    const body_y = col_y + 4;
    const inv_n = 10;
    const inv_gap = 2;
    // A picked worker's detail lives in its own panel left of the dock.
    const show_detail = detail_opts != null;
    const panel = show_detail ? rts2_worker_detail_rect(dock) : null;
    const detail_x = panel ? panel.x + pad : inner_x;
    const detail_w = panel ? panel.w - pad * 2 : inner_w;
    const inv_cell = Math.max(1, Math.floor((detail_w - inv_gap * (inv_n - 1)) / inv_n));
    const inv_h = inv_cell * inv_n + inv_gap * (inv_n - 1);
    const action_count = Math.max(0, detail_opts?.action_count ?? 0);
    const action_gap = 4;
    const max_rows = Math.max(0, Math.floor((dock.y + dock.h - body_y - pad) / unit_row_h));
    // With more workers than rows, the last row becomes the pager.
    const paged = rows.length > max_rows && max_rows > 1;
    const worker_page = rts2_page_of(rows.length, paged ? max_rows - 1 : Math.max(1, max_rows), page);
    const shown = rows.slice(worker_page.start, worker_page.start + worker_page.size);
    const pager = paged ? rts2_pager_at(inner_x + inner_w / 2 - 38, body_y + shown.length * unit_row_h + 6, row_h - 12, worker_page) : null;
    const detail_y = panel ? panel.y + header_h + rts2_worker_tab_row_h : body_y + shown.length * unit_row_h + 10;
    const content_y = detail_y + 4;

    return {
        header: { x: dock.x, y: dock.y, w: dock.w, h: header_h },
        tabs,
        title: { x: inner_x, y: title_y, w: inner_w, h: title_h },
        columns: { x: inner_x, y: col_y, w: inner_w, h: col_h },
        pager,
        rows: shown.map((row, i) => {
            const y = body_y + i * unit_row_h;
            return {
                unit_id: row.unit_id,
                rect: { x: inner_x, y, w: inner_w, h: unit_row_h },
                skills_rect: { x: inner_x + 4, y: y + row_h - 4, w: inner_w - 8, h: unit_skills_line_h - 2 },
                name_rect: {
                    x: inner_x + 2,
                    y: y + 4,
                    w: name_w - 6,
                    h: row_h - 8,
                },
                type_rect: {
                    x: inner_x + name_w,
                    y: y + 4,
                    w: type_w - 2,
                    h: row_h - 8,
                },
                strictness_rect: {
                    x: inner_x + name_w + type_w,
                    y: y + 4,
                    w: strictness_w - 2,
                    h: row_h - 8,
                },
                hp_rect: {
                    x: hp_x + 2,
                    y: y + 6,
                    w: hp_w - 6,
                    h: row_h - 12,
                },
                carry_rect: {
                    x: carry_x + 2,
                    y: y + 6,
                    w: carry_w - 6,
                    h: row_h - 12,
                },
                job_rect: {
                    x: job_x + 2,
                    y: y + 4,
                    w: job_w - 6,
                    h: row_h - 8,
                },
                goal_rect: {
                    x: goal_x + 2,
                    y: y + 4,
                    w: goal_w - 6,
                    h: row_h - 8,
                },
                preferred_rect: {
                    x: job_x + 2,
                    y: y + 4,
                    w: job_w - 6,
                    h: row_h - 8,
                },
                role_rect: {
                    x: inner_x + 2,
                    y: y + 4,
                    w: type_w - 6,
                    h: row_h - 8,
                },
                region_rect: {
                    x: goal_x + 2,
                    y: y + 4,
                    w: goal_w - 6,
                    h: row_h - 8,
                },
            };
        }),
        detail: {
            y: detail_y,
            content_y,
            action_rects: Array.from({ length: action_count }, (_, i) => ({
                x: detail_x,
                y: content_y + i * (rts2_skill_button_h + action_gap),
                w: detail_w,
                h: rts2_skill_button_h,
            })),
            inv_rect: {
                x: detail_x,
                y: content_y,
                w: inv_cell * inv_n + inv_gap * (inv_n - 1),
                h: inv_h,
            },
            inv_cell,
            inv_gap,
            inv_n,
        },
    };
}

export type settings_layout_type = {
    pause_button: dock_rect_type;
    speed_label: dock_rect_type;
    speed_buttons: { speed: number; rect: dock_rect_type }[];
    // One row per tempo knob (rts2_tempo.ts): its label and one button per step.
    tempo_rows: { id: rts2_tempo_knob_id_type; label: string; label_rect: dock_rect_type; buttons: { value: number; rect: dock_rect_type }[] }[];
    advance_label: dock_rect_type;
    advance_field: dock_rect_type;
    advance_button: dock_rect_type;
    save_label: dock_rect_type;
    save_field: dock_rect_type;
    save_button: dock_rect_type;
    load_label: dock_rect_type;
    loads: { state_id: string; rect: dock_rect_type }[];
};

export function rts2_settings_layout(
    dock: dock_rect_type,
    save_names: readonly string[],
    speed_steps: readonly number[],
): settings_layout_type {
    const inner_x = dock.x + pad;
    const inner_w = dock.w - pad * 2;
    const title_y = dock.y + header_h + tab_h;
    const pause_h = 28;
    const pause_button: dock_rect_type = {
        x: inner_x,
        y: title_y,
        w: inner_w,
        h: pause_h,
    };
    const speed_label_y = title_y + pause_h + 10;
    const speed_btn_h = 28;
    const speed_row_y = speed_label_y + title_h;
    const speed_gap = 6;
    const speed_count = speed_steps.length;
    let speed_btn_w = inner_w;
    if (speed_count > 0) {
        speed_btn_w = Math.floor((inner_w - speed_gap * (speed_count - 1)) / speed_count);
    }
    const field_h = 28;
    const btn_w = 64;
    // The tempo knobs sit under the speed row, each a label over a row of step buttons, laid out like the speed row.
    const tempo_btn_h = 24;
    const tempo_row_h = title_h + tempo_btn_h + 8;
    const tempo_top = speed_row_y + speed_btn_h + 10;
    const tempo_count = rts2_tempo_steps.length;
    const tempo_btn_w = Math.floor((inner_w - speed_gap * (tempo_count - 1)) / Math.max(1, tempo_count));
    const tempo_rows = rts2_tempo_knobs.map((knob, row) => {
        const label_y = tempo_top + row * tempo_row_h;
        const buttons_y = label_y + title_h;
        return {
            id: knob.id,
            label: knob.label,
            label_rect: { x: inner_x, y: label_y, w: inner_w, h: title_h },
            buttons: rts2_tempo_steps.map((value, i) => ({
                value,
                rect: { x: inner_x + i * (tempo_btn_w + speed_gap), y: buttons_y, w: tempo_btn_w, h: tempo_btn_h },
            })),
        };
    });
    const tempo_bottom = tempo_top + rts2_tempo_knobs.length * tempo_row_h;
    const advance_y = tempo_bottom + 10 + title_h;
    const field_y = advance_y + field_h + 18 + title_h;
    const load_y = field_y + field_h + 18;
    const btn_h = 28;
    const gap = 6;
    const max_loads = Math.max(0, Math.floor((dock.y + dock.h - load_y - pad) / (btn_h + gap)));
    const speed_buttons = speed_steps.map((speed, i) => ({
        speed,
        rect: {
            x: inner_x + i * (speed_btn_w + speed_gap),
            y: speed_row_y,
            w: speed_btn_w,
            h: speed_btn_h,
        },
    }));
    return {
        pause_button,
        speed_label: { x: inner_x, y: speed_label_y, w: inner_w, h: title_h },
        speed_buttons,
        tempo_rows,
        advance_label: { x: inner_x, y: advance_y - title_h, w: inner_w, h: title_h },
        advance_field: {
            x: inner_x,
            y: advance_y,
            w: inner_w - btn_w - 8,
            h: field_h,
        },
        advance_button: {
            x: inner_x + inner_w - btn_w,
            y: advance_y,
            w: btn_w,
            h: field_h,
        },
        save_label: { x: inner_x, y: field_y - title_h, w: inner_w, h: title_h },
        save_field: {
            x: inner_x,
            y: field_y,
            w: inner_w - btn_w - 8,
            h: field_h,
        },
        save_button: {
            x: inner_x + inner_w - btn_w,
            y: field_y,
            w: btn_w,
            h: field_h,
        },
        load_label: { x: inner_x, y: load_y, w: inner_w, h: title_h },
        loads: save_names.slice(0, max_loads).map((state_id, i) => ({
            state_id,
            rect: {
                x: inner_x,
                y: load_y + title_h + i * (btn_h + gap),
                w: inner_w,
                h: btn_h,
            },
        })),
    };
}

export type assigned_units_layout_type = {
    title: dock_rect_type;
    rows: { unit_id: number; rect: dock_rect_type }[];
    next_y: number;
};

export function rts2_assigned_units_layout(
    dock: dock_rect_type,
    start_y: number,
    units: readonly { unit_id: number }[],
): assigned_units_layout_type {
    const inner_x = dock.x + pad;
    const inner_w = dock.w - pad * 2;
    const row_h = 18;
    const shown = units.slice(0, 8);
    return {
        title: { x: inner_x, y: start_y, w: inner_w, h: title_h },
        rows: shown.map((unit, i) => ({
            unit_id: unit.unit_id,
            rect: {
                x: inner_x,
                y: start_y + title_h + i * row_h,
                w: inner_w,
                h: row_h,
            },
        })),
        next_y: start_y + title_h + Math.max(1, shown.length) * row_h + 10,
    };
}

export function point_in_rect(px: number, py: number, r: dock_rect_type): boolean {
    return px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h;
}

export type rts2_family_chip_type = { unit_id: number; alive: boolean; rect: dock_rect_type };

export type rts2_family_layout_type = {
    x: number;
    lineage_heading_y: number;
    lineage: rts2_family_chip_type[];
    offspring_heading_y: number;
    offspring: rts2_family_chip_type[];
    // Where the next section of the statistics page starts (a text middle line).
    next_y: number;
};

const family_heading_h = 18;
const family_chip_w = 52;
const family_chip_h = 16;
const family_chip_gap = 4;

// The top of the statistics page: a lineage heading with one chip per parent, then an offspring
// heading with one chip per child, wrapping into rows. y is the middle of the first heading.
export function rts2_family_layout(
    x: number,
    y: number,
    w: number,
    family: { lineage: { unit_id: number; alive: boolean }[]; offspring: { unit_id: number; alive: boolean }[] },
): rts2_family_layout_type {
    const per_row = Math.max(1, Math.floor((w - 8 + family_chip_gap) / (family_chip_w + family_chip_gap)));
    let row_y = y;
    const chips = (list: { unit_id: number; alive: boolean }[]): rts2_family_chip_type[] => {
        const top = row_y + family_heading_h - family_chip_h / 2;
        const out = list.map((rel, i) => ({
            unit_id: rel.unit_id,
            alive: rel.alive,
            rect: {
                x: x + 8 + (i % per_row) * (family_chip_w + family_chip_gap),
                y: top + Math.floor(i / per_row) * (family_chip_h + family_chip_gap),
                w: family_chip_w,
                h: family_chip_h,
            },
        }));
        const chip_rows = Math.max(1, Math.ceil(list.length / per_row));
        row_y += family_heading_h + chip_rows * (family_chip_h + family_chip_gap) + 4;
        return out;
    };
    const lineage_heading_y = row_y;
    const lineage = chips(family.lineage);
    const offspring_heading_y = row_y;
    const offspring = chips(family.offspring);
    return { x, lineage_heading_y, lineage, offspring_heading_y, offspring, next_y: row_y + 4 };
}
