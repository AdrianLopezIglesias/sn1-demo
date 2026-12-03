import type { rts2_upkeep_definition_type } from "../01_types/rts2/rts2_upkeep";
import { unit_is_dead } from "../03_helpers/hp/unit_is_dead";
import type { system_type } from "../02_engine/tick_engine";
import { curiosity_gain_progress, explore_cost_for, explore_outlook, explorer_cost, has_sight } from "../03_helpers/rts2/rts2_sight";
import { curiosity_gain, curiosity_gain_hours, explore_cost_resource_id } from "../07_data/identities/sight";
import { draw_pager, draw_panel_heading, draw_resource_list, draw_tier_select, type resource_list_row_type } from "./draw_resource_list";
import { craft_ability, list_filter_is_on, list_filter_label, list_filter_of, type list_filter_type, trade_partner_of, trades_scope_of, trades_scope_view, trades_scopes, type trades_scope_type, wishlist_resource_ids } from "../03_helpers/rts2/rts2_world_board";
import { draw_global_cells_titles, draw_global_panel, draw_global_row_cells, global_row_values } from "./draw_rts2_world_board";
import type { entity_manager_definition } from "../02_engine/entity_manager";
import type { rng_definition } from "../02_engine/rng";
import { board_game_mana_colors, board_game_mana_hex, empty_board_game_mana } from "../03_helpers/boardgame/mana_colors";
import type { rts2_dock_component_type, rts2_unit_tab_type } from "../01_types/components/rts2_dock_component";
import type { rts2_unit_row_type } from "../01_types/rts2/rts2_unit_row";
import { rts2_unit_rows } from "../03_helpers/rts2/rts2_unit_rows";
import { rts2_base_rows } from "../03_helpers/rts2/rts2_base_rows";
import { rts2_trades_scope_button_rects, rts2_trades_copy_button_rect,
    rts2_action_layout,
    rts2_assigned_units_layout,
    rts2_base_table_layout,
    rts2_dock_rect,
    rts2_global_button_rect,
    rts2_resource_list_layout,
    rts2_resource_list_pager,
    rts2_settings_layout,
    rts2_unit_table_for_selection,
    rts2_worker_extension_rect,
    rts2_worker_detail_rect,
    rts2_worker_heatmap_button_rect,
    rts2_worker_statistics_rect,
    rts2_worker_tab_of,
    rts2_worker_tab_rects,
    rts2_worker_tabs,
    rts2_worker_trades_rect,
    rts2_trust_box_w,
    rts2_trust_box_gap,
    rts2_statistics_content_y,
    type dock_rect_type,
    rts2_global_needs_rect,
    rts2_family_layout,
    type rts2_family_chip_type,
    type rts2_family_layout_type,
    type unit_table_layout_type,
} from "../03_helpers/rts2/rts2_dock_layout";
import { rts2_family } from "../03_helpers/rts2/rts2_family";
import { rts2_main_view_of } from "../03_helpers/rts2/rts2_view_switch_layout";
import { draw_rts2_trade_ledger } from "./draw_rts2_trade_ledger";
import { trade_counts_by_resource } from "../03_helpers/rts2/rts2_trade_ledger";
import type { entity_type } from "../01_types/entity";
import type { mana_component_type } from "../01_types/components/mana_component";
import type { rts2_resource_id_type } from "../01_types/rts2/rts2_resource_id";
import type { rts2_skill_id_type } from "../01_types/rts2/rts2_skill";
import type { rts2_craft_thread_type } from "../01_types/components/rts2_crafter_component";
import { get_rts2_resource } from "../07_data/resources/resource_catalog";
import { format_rts2_hours, rts2_cycles_lived, rts2_ticks_per_hour, rts2_upkeep_progress } from "../03_helpers/rts2/rts2_clock";
import { modifier_until_tick } from "../03_helpers/rts2/rts2_modifiers";
import { get_asset_image } from "../12_assets/asset_registry";
import { banking, distance_weight } from "../03_helpers/rts2/rts2_banking";
import { bottom_line_with, request_price, share_generosity, share_gratitude, share_naiveness, trust_in } from "../03_helpers/rts2/rts2_share";

import { unit_identity } from "../03_helpers/rts2/rts2_duty";
import { held_resource_amount } from "../03_helpers/rts2/rts2_desire";

import { sim_config } from "../../sim_config";
import { hide_rts2_save_name_input, sync_rts2_save_name_input } from "../03_helpers/rts2/sync_rts2_save_name_input";
import { hide_rts2_advance_input, sync_rts2_advance_input } from "../03_helpers/rts2/sync_rts2_advance_input";
import { recently_copied_trades } from "../03_helpers/rts2/copy_trade_history";
import { list_scene_state_ids, scene_save_status } from "../16_scenes/scene_state_io";
import { rts2_manual_spawn_recipes } from "../07_data/recipes/unit_recipes";
import { rts2_job_label, jobs_for } from "../07_data/identities/identity_catalog";
import { by_rts2_display_order, by_skill_output_sort, get_rts2_skill, craft_duration_hours } from "../07_data/skills/skill_catalog";
import { get_rts2_upkeep, upkeeps_for } from "../07_data/upkeeps/upkeep_catalog";
import { base_home_section_id, can_pay_room_mana } from "../03_helpers/rts2/rts2_room_mana";
import { socket_recipes } from "../07_data/sockets/socket_catalog";
import { local_player_team_id } from "../03_helpers/rts2/rts2_house";
import { crafter_reserved_held, crafter_skill_ids, crafter_used_slots } from "../03_helpers/rts2/rts2_crafter";
import { craft_speed, craft_success_chance, skill_mastery } from "../03_helpers/rts2/rts2_mastery";
import { live_spawn_rate_hours, rts2_tempo } from "../03_helpers/rts2/rts2_tempo";

// A whole number with its sign: "+3", "-12", "0".
function signed_whole(value: number): string {
    const whole = Math.round(value);
    return whole > 0 ? `+${whole}` : String(whole);
}

function path_diamond(ctx: CanvasRenderingContext2D, x: number, y: number, r: number): void {
    ctx.beginPath();
    ctx.moveTo(x, y - r);
    ctx.lineTo(x + r, y);
    ctx.lineTo(x, y + r);
    ctx.lineTo(x - r, y);
    ctx.closePath();
}

function path_circle(ctx: CanvasRenderingContext2D, x: number, y: number, r: number): void {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.closePath();
}

// Returns true when the focus just moved to a newly picked worker.
function apply_dock_focus(dock: rts2_dock_component_type, manager: entity_manager_definition, selected_ids: number[]): boolean {
    if (dock.main_view === "board") {
        return false;
    }
    if (selected_ids.length !== 1) {
        dock.focus_id = null;
        return false;
    }
    const id = selected_ids[0]!;
    if (dock.focus_id === id) return false;
    dock.focus_id = id;
    // Picking a worker (on the map or on her row) closes Global, so her own detail shows.
    dock.global_view = false;
    const ent = manager.get(id);
    if (!ent) return false;
    if (ent.components.controllable) {
        dock.selected_base_id = id;
        return false;
    }
    dock.tab = "units";
    return true;
}


function draw_box(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, fill: string, stroke: string): void {
    ctx.fillStyle = fill;
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 1;
    ctx.strokeRect(x, y, w, h);
}

// One need's row: the need, what is held of its good, the hp one miss costs, whether it can be paid now,
// an extra note after its period (the colony's "ready" count), and the sat / miss / -hp counts.
type need_row_type = {
    need: rts2_upkeep_definition_type;
    held: number;
    hp_cost: number;
    can_pay: boolean;
    note: string;
    sat: number;
    miss: number;
    hp: number;
};

// What one miss of a need costs in hp, for a worker with hp_max.
function need_hp_cost(need: rts2_upkeep_definition_type, hp_max: number): number {
    const frac_hit = need.fail_max_frac ? Math.round(hp_max * need.fail_max_frac) : 0;
    return Math.max(need.fail_hp, frac_hit);
}

export class draw_rts2_dock_system_definition implements system_type {
    constructor(private ctx: CanvasRenderingContext2D) {}

    update(manager: entity_manager_definition, _rng: rng_definition, tick: number): void {
        const dock_ent = manager.query(["rts2_dock"])[0];
        if (!dock_ent) {
            hide_rts2_save_name_input();
            hide_rts2_advance_input();
            return;
        }
        const dock_state = dock_ent.components.rts2_dock!;
        const menu = dock_state.menu;
        const selected_ids = manager.query(["player_selection"])[0]?.components.player_selection?.selected_entities ?? [];
        const focus_moved = apply_dock_focus(dock_state, manager, selected_ids);
        const tab = dock_state.tab;
        const selected = new Set(selected_ids);
        const canvas = this.ctx.canvas;
        const dock = rts2_dock_rect(canvas.width, canvas.height);
        const rows = rts2_unit_rows(manager);
        let layout = rts2_unit_table_for_selection(dock, rows, selected_ids, dock_state.unit_page);
        // A worker just picked (on the map, on her row, or with Q/E) brings the workers list to her page.
        if (focus_moved && layout.pager !== null && !layout.rows.some((row) => row.unit_id === selected_ids[0])) {
            const index = rows.findIndex((row) => row.unit_id === selected_ids[0]);
            if (index >= 0) {
                dock_state.unit_page = Math.floor(index / layout.pager.size);
                layout = rts2_unit_table_for_selection(dock, rows, selected_ids, dock_state.unit_page);
            }
        }
        const row_by_id = new Map(rows.map((r) => [r.unit_id, r]));

        this.ctx.save();
        draw_box(this.ctx, dock.x, dock.y, dock.w, dock.h, "rgba(12, 10, 9, 0.92)", "#6a5a48");

        this.ctx.fillStyle = "#e8dcc8";
        this.ctx.font = "700 13px sans-serif";
        this.ctx.textAlign = "left";
        this.ctx.textBaseline = "middle";
        this.ctx.fillText("DASHBOARDS", dock.x + 12, dock.y + 16);

        for (const tab_btn of layout.tabs) {
            const on = tab_btn.id === tab;
            draw_box(
                this.ctx,
                tab_btn.rect.x,
                tab_btn.rect.y,
                tab_btn.rect.w,
                tab_btn.rect.h,
                on ? "#3a3228" : "#1c1814",
                on ? "#c8b090" : "#4a4034",
            );
            this.ctx.fillStyle = on ? "#f0e6d4" : "#8a7a68";
            this.ctx.font = "12px sans-serif";
            this.ctx.textAlign = "center";
            this.ctx.fillText(tab_btn.label, tab_btn.rect.x + tab_btn.rect.w / 2, tab_btn.rect.y + tab_btn.rect.h / 2);
        }

        // Global: the worker detail panel lists the whole world, and each worker row shows her numbers for the pick.
        const global_on = tab === "units" && dock_state.global_view === true;
        const global_values = global_on ? global_row_values(manager, dock_state) : null;
        if (tab === "units") {
            // Lit while the Global panel is open.
            const global_rect = rts2_global_button_rect(dock);
            draw_box(
                this.ctx,
                global_rect.x,
                global_rect.y,
                global_rect.w,
                global_rect.h,
                global_on ? "#3a3228" : "#1c1814",
                global_on ? "#c8b090" : "#4a4034",
            );
            this.ctx.fillStyle = global_on ? "#f0e6d4" : "#8a7a68";
            this.ctx.font = "12px sans-serif";
            this.ctx.textAlign = "center";
            this.ctx.fillText("Global", global_rect.x + global_rect.w / 2, global_rect.y + global_rect.h / 2);
        }

        if (tab !== "settings") {
            hide_rts2_save_name_input();
            hide_rts2_advance_input();
        }

        if (tab === "units" && selected_ids.length === 1 && !global_on) {
            const focused = manager.get(selected_ids[0]!);
            const gen = focused?.components.rts2_mana_generator;
            if (gen && focused) {
                const def = get_rts2_resource(gen.resource_id);
                this.ctx.fillStyle = "#f0e6d4";
                this.ctx.font = "700 12px sans-serif";
                this.ctx.textAlign = "left";
                this.ctx.fillText(`Spawner · ${def?.name ?? gen.resource_id}`, layout.title.x, layout.title.y + 8);
                this.ctx.fillStyle = "#c8b090";
                this.ctx.font = "10px sans-serif";
                const full = gen.stored >= gen.max_storage;
                const progress = full ? 1 : Math.max(0, Math.min(1, gen.spawn_progress));
                this.ctx.fillText(`${gen.kind}  stored ${gen.stored}/${gen.max_storage}`, layout.title.x, layout.title.y + 24);
                this.ctx.fillText(
                    `every ${format_rts2_hours(live_spawn_rate_hours(gen.spawn_rate_hours))}  spawns ${gen.spawn_quantity}`,
                    layout.title.x,
                    layout.title.y + 38,
                );
                this.ctx.fillText(full ? "progress full" : `progress ${Math.round(progress * 100)}%`, layout.title.x, layout.title.y + 52);
                const bar_x = layout.title.x;
                const bar_y = layout.title.y + 64;
                const bar_w = Math.min(220, layout.title.w);
                const bar_h = 8;
                this.ctx.fillStyle = "#1c1814";
                this.ctx.fillRect(bar_x, bar_y, bar_w, bar_h);
                this.ctx.fillStyle = def?.fill_color ?? "#c8b090";
                this.ctx.fillRect(bar_x, bar_y, bar_w * progress, bar_h);
                this.ctx.strokeStyle = "#6a5a48";
                this.ctx.lineWidth = 1;
                this.ctx.strokeRect(bar_x, bar_y, bar_w, bar_h);
                const bag = {
                    ...empty_board_game_mana(),
                    [gen.resource_id]: gen.stored,
                    maximum: Math.max(gen.max_storage, 1),
                };
                this.draw_pack_grid(
                    { ...layout.detail, inv_rect: { ...layout.detail.inv_rect, y: bar_y + bar_h + 12 } },
                    bag,
                    bag.maximum,
                );
                this.ctx.restore();
                return;
            }
            const crafter = focused?.components.rts2_crafter;
            const is_worker = focused != null && row_by_id.has(focused.id);
            if (crafter && focused && !is_worker) {
                const next_y = this.draw_crafter_process(focused, layout.title.x, layout.title.y, layout.title.w);
                this.draw_pack_grid(
                    {
                        ...layout.detail,
                        inv_rect: {
                            ...layout.detail.inv_rect,
                            y: next_y + 8,
                        },
                    },
                    focused.components.mana,
                    crafter.slot_cap,
                );
                this.ctx.restore();
                return;
            }
        }

        if (tab === "bases") {
            this.draw_bases(manager, dock, dock_state.selected_base_id);
            this.ctx.restore();
            return;
        }

        if (tab === "actions") {
            this.ctx.fillStyle = "#9a8a78";
            this.ctx.font = "12px sans-serif";
            this.ctx.textAlign = "left";
            this.ctx.fillText("Spawn is a base action. Open Bases.", dock.x + 12, dock.y + 80);
            this.ctx.restore();
            return;
        }

        if (tab === "settings") {
            this.draw_settings(dock);
            this.ctx.restore();
            return;
        }


        for (const row_layout of layout.rows) {
            const row = row_by_id.get(row_layout.unit_id);
            if (!row) continue;
            const row_on = selected.has(row.unit_id);
            draw_box(
                this.ctx,
                row_layout.rect.x,
                row_layout.rect.y,
                row_layout.rect.w,
                row_layout.rect.h,
                row_on ? "rgba(74, 62, 44, 0.9)" : "rgba(28, 24, 20, 0.6)",
                row_on ? "#e6c21a" : "#2a2420",
            );
            this.ctx.fillStyle = "#e8dcc8";
            this.ctx.font = "11px sans-serif";
            this.ctx.textAlign = "left";
            this.ctx.textBaseline = "middle";
            // Her usual line is the top of the row; the line under it holds her skills.
            const mid_y = row_layout.name_rect.y + row_layout.name_rect.h / 2;
            const row_unit = manager.get(row.unit_id);
            if (row_unit) this.draw_skill_squares(row_unit, row_layout.skills_rect, row.dead);
            const type_on = selected.has(row.unit_id);
            this.ctx.fillStyle = row.dead ? "#6a5a48" : "#e8dcc8";
            this.ctx.font = "11px sans-serif";
            this.ctx.textAlign = "left";
            this.ctx.textBaseline = "middle";
            this.ctx.fillText(`worker ${row.unit_id}`, row_layout.name_rect.x + 2, mid_y);
            const born_tick = manager.get(row.unit_id)?.components.rts2_lineage?.born_tick ?? 0;
            const age_cycles = rts2_cycles_lived(born_tick, tick);
            const circle_x = row_layout.type_rect.x + row_layout.type_rect.w / 2;
            const circle_y = mid_y;
            const circle_r = Math.min(row_layout.type_rect.w, row_layout.type_rect.h) / 2 - 1;
            path_circle(this.ctx, circle_x, circle_y, circle_r);
            this.ctx.fillStyle = type_on ? "#4a3e2c" : "#241e18";
            this.ctx.fill();
            this.ctx.strokeStyle = type_on ? "#e6c21a" : "#c8b090";
            this.ctx.lineWidth = 1;
            this.ctx.stroke();
            this.ctx.fillStyle = row.dead ? "#6a5a48" : "#f0e6d4";
            this.ctx.font = "700 11px sans-serif";
            this.ctx.textAlign = "center";
            this.ctx.fillText(String(age_cycles), circle_x, circle_y);

            // With Global on, every row shows her numbers for the good or recipe picked on the Global panel,
            // over the space her health and storage bars usually take.
            if (global_values) {
                draw_global_row_cells(this.ctx, global_values, row_layout);
                continue;
            }
            this.draw_fill_bar(row_layout.hp_rect, row.hp_current, row.hp_max, "#e04545");
            this.draw_fill_bar(row_layout.carry_rect, row.carry_held, row.carry_max, "#c8b090");
            // With one worker picked, every other row shows her books with that worker, right after storage:
            // blue is her bottom line with him (got - gave, in worth; below 0 he owes her),
            // green is her trust in him (how far below 0 she lets that bottom line go).
            const picked = selected_ids.length === 1 ? manager.get(selected_ids[0]!) : undefined;
            const other = picked && picked.id !== row.unit_id ? manager.get(row.unit_id) : undefined;
            if (picked && other) {
                this.draw_trust_boxes(
                    row_layout.job_rect.x,
                    row_layout.job_rect.y,
                    row_layout.job_rect.h,
                    bottom_line_with(picked, row.unit_id),
                    trust_in(picked, row.unit_id),
                    trade_partner_of(dock_state, picked.id) === row.unit_id,
                );
                continue;
            }
            // Her activity also starts right after storage; a dead worker reads "dead" there.
            this.ctx.fillStyle = row.dead ? "#6a5a48" : "#d4c4b0";
            this.ctx.font = "11px sans-serif";
            this.ctx.textAlign = "left";
            this.ctx.textBaseline = "middle";
            this.ctx.fillText(row.dead ? "dead" : row.goal, row_layout.job_rect.x + 2, mid_y);
        }

        if (layout.pager !== null) {
            draw_pager(this.ctx, layout.pager);
        }

        if (global_on) {
            if (global_values && layout.rows[0]) {
                draw_global_cells_titles(this.ctx, dock, global_values, layout.rows[0]);
            }
            draw_global_panel(this.ctx, manager, dock_state, dock);
            if (rts2_main_view_of(dock_state.main_view) === "map") {
                this.draw_colony_needs(manager, dock_state, rts2_global_needs_rect(dock), tick);
            }
            this.ctx.restore();
            return;
        }

        const selected_id = selected_ids.length === 1 ? selected_ids[0] : undefined;
        const selected_row = selected_id != null ? row_by_id.get(selected_id) : undefined;
        if (selected_row) {
            const selected_unit = manager.get(selected_row.unit_id);
            if (selected_unit) {
                const detail_panel = rts2_worker_detail_rect(dock);
                draw_box(this.ctx, detail_panel.x, detail_panel.y, detail_panel.w, detail_panel.h, "rgba(12, 10, 9, 0.92)", "#6a5a48");
                this.ctx.fillStyle = "#e8dcc8";
                this.ctx.font = "700 13px sans-serif";
                this.ctx.textAlign = "left";
                this.ctx.textBaseline = "middle";
                this.ctx.fillText(`WORKER ${selected_row.unit_id}`, detail_panel.x + 12, detail_panel.y + 16);
                this.draw_heatmap_button(rts2_worker_heatmap_button_rect(dock), dock_state.room_heatmap === true);
                const unit_tab = rts2_worker_tab_of(dock_state.unit_tab);
                this.draw_worker_tabs(dock, unit_tab);
                this.draw_worker_page(manager, selected_unit, selected_row, layout, tick, unit_tab);
                const extension = rts2_worker_extension_rect(dock, tab, rows, selected_ids);
                if (extension && rts2_main_view_of(dock_state.main_view) === "map") {
                    this.draw_worker_extension(selected_unit, selected_row, extension, tick, dock, list_filter_of(dock_state), dock_state.tier_menu_open === true, dock_state.resource_page);
                }
                const statistics = rts2_worker_statistics_rect(dock, tab, rows, selected_ids);
                if (statistics && rts2_main_view_of(dock_state.main_view) === "map") {
                    this.draw_statistics_panel(manager, selected_unit, statistics);
                }
                const trades = rts2_worker_trades_rect(dock, tab, rows, selected_ids, unit_tab);
                if (trades && rts2_main_view_of(dock_state.main_view) === "map") {
                    this.draw_trades_panel(manager, selected_unit, trades, trade_partner_of(dock_state, selected_unit.id), list_filter_of(dock_state), trades_scope_of(dock_state));
                }
            }
        }

        if (menu) {
            const row_layout = layout.rows.find((r) => r.unit_id === menu.unit_id);
            if (menu.kind === "preferred_mana" && row_layout) {
                this.draw_menu(
                    row_layout.job_rect,
                    board_game_mana_colors.map((c) => ({
                        label: c,
                        fill: board_game_mana_hex[c],
                    })),
                );
            } else if (menu.kind === "unit_job" && row_layout) {
                const identity = rows.find((r) => r.unit_id === menu.unit_id)?.identity ?? "soldier";
                this.draw_menu(
                    row_layout.job_rect,
                    jobs_for(identity).map((kind) => ({
                        label: rts2_job_label[kind],
                    })),
                );
            } else if (menu.kind === "followTarget" && row_layout) {
                const team_id = manager.get(menu.unit_id)?.components.team?.id ?? local_player_team_id(manager);
                this.draw_menu(
                    row_layout.region_rect,
                    rts2_unit_rows(manager, team_id)
                        .filter((r) => r.unit_id !== menu.unit_id)
                        .map((r) => ({
                            label: `#${r.unit_id} ${r.identity}`,
                        })),
                );
            } else if (row_layout) {
                this.draw_menu(
                    row_layout.region_rect,
                    rts2_base_rows(manager, manager.get(menu.unit_id)?.components.team?.id ?? local_player_team_id(manager)).map((b) => ({
                        label: b.name,
                    })),
                );
            }
        }

        this.ctx.restore();
    }

    // Two number boxes side by side: her bottom line in blue (signed), her trust in green.
    // They are a button: the pair whose trades the trades panel shows gets a gold frame around both.
    private draw_trust_boxes(x: number, y: number, h: number, bottom_line: number, trust: number, picked: boolean): void {
        const w = rts2_trust_box_w;
        const gap = rts2_trust_box_gap;
        const boxes = [
            { text: signed_whole(bottom_line), fill: "#1c2e48", stroke: "#4a8ad4" },
            { text: String(Math.round(trust)), fill: "#1c3a26", stroke: "#4ac46a" },
        ];
        this.ctx.font = "11px sans-serif";
        this.ctx.textAlign = "center";
        this.ctx.textBaseline = "middle";
        boxes.forEach((box, i) => {
            const bx = x + i * (w + gap);
            draw_box(this.ctx, bx, y, w, h, box.fill, box.stroke);
            this.ctx.fillStyle = "#e8dcc8";
            this.ctx.fillText(box.text, bx + w / 2, y + h / 2);
        });
        if (picked) {
            this.ctx.strokeStyle = "#ffd27a";
            this.ctx.lineWidth = 2;
            this.ctx.strokeRect(x - 2, y - 2, w * 2 + gap + 4, h + 4);
        }
    }

    // One small square per skill she has, on the second line of her worker row, showing the good that skill makes.
    // In display order (highest tier first); dimmed for a dead worker.
    private draw_skill_squares(unit: entity_type, rect: dock_rect_type, dead: boolean): void {
        const size = rect.h;
        const gap = 2;
        const skill_ids = [...crafter_skill_ids(unit)].sort(by_skill_output_sort);
        this.ctx.save();
        this.ctx.globalAlpha = dead ? 0.35 : 1;
        for (let i = 0; i < skill_ids.length; i++) {
            const x = rect.x + i * (size + gap);
            if (x + size > rect.x + rect.w) break;
            const output = get_rts2_skill(skill_ids[i]!)?.recipe.output.resource_id;
            if (output === undefined) continue;
            const def = get_rts2_resource(output);
            this.ctx.fillStyle = def?.fill_color ?? "#c8b090";
            this.ctx.fillRect(x, rect.y, size, size);
            const img = def?.icon ? get_asset_image(def.icon) : undefined;
            if (img) this.ctx.drawImage(img, x + 1, rect.y + 1, size - 2, size - 2);
            this.ctx.strokeStyle = "#000000";
            this.ctx.lineWidth = 1;
            this.ctx.strokeRect(x + 0.5, rect.y + 0.5, size - 1, size - 1);
        }
        this.ctx.restore();
    }

    // The heatmap toggle: lit while the map shows her room heatmap.
    private draw_heatmap_button(rect: dock_rect_type, on: boolean): void {
        draw_box(this.ctx, rect.x, rect.y, rect.w, rect.h, on ? "#7a4a1a" : "#1c1814", on ? "#f0a040" : "#6a5a48");
        this.ctx.fillStyle = on ? "#ffe0b0" : "#c8b89c";
        this.ctx.font = "700 11px sans-serif";
        this.ctx.textAlign = "center";
        this.ctx.textBaseline = "middle";
        this.ctx.fillText("heatmap", rect.x + rect.w / 2, rect.y + rect.h / 2);
        this.ctx.textAlign = "left";
    }

    private draw_worker_tabs(dock: dock_rect_type, open: rts2_unit_tab_type): void {
        const rects = rts2_worker_tab_rects(dock);
        rts2_worker_tabs.forEach((t, i) => {
            const rect = rects[i]!;
            const on = t.id === open;
            draw_box(this.ctx, rect.x, rect.y, rect.w, rect.h, on ? "#7a4a1a" : "#1c1814", on ? "#f0a040" : "#6a5a48");
            this.ctx.fillStyle = on ? "#ffe0b0" : "#c8b89c";
            this.ctx.font = "700 11px sans-serif";
            this.ctx.textAlign = "center";
            this.ctx.textBaseline = "middle";
            this.ctx.fillText(t.label, rect.x + rect.w / 2, rect.y + rect.h / 2);
        });
        this.ctx.textAlign = "left";
    }

    // The worker detail panel under its tab buttons: her needs, or her crafts. Her trades draw in the same place.
    private draw_worker_page(manager: entity_manager_definition, unit: entity_type, row: rts2_unit_row_type, layout: unit_table_layout_type, tick: number, unit_tab: rts2_unit_tab_type): void {
        const x = layout.detail.inv_rect.x;
        const y = layout.detail.content_y;
        this.ctx.textAlign = "left";
        this.ctx.textBaseline = "middle";
        if (unit_tab === "needs") {
            const next_y = this.draw_needs(unit, x, y, layout.detail.inv_rect.w, tick);
            this.draw_curiosity(manager, unit, x, next_y + 6, tick);
        } else if (unit_tab === "skills") {
            this.draw_skill_crafts(unit, row, x, y, layout.detail.inv_rect.w);
        }
    }

    // Her curiosity, drawn like a need: how much she holds, how it grows (with a bar to her next gain),
    // and what it means for exploring right now.
    private draw_curiosity(manager: entity_manager_definition, unit: entity_type, x: number, y: number, tick: number): void {
        if (!has_sight(unit)) return;
        const cell = 26;
        this.ctx.textAlign = "left";
        this.ctx.textBaseline = "middle";
        this.ctx.fillStyle = "#f0e6d4";
        this.ctx.font = "700 11px sans-serif";
        this.ctx.fillText("curiosity", x, y + 8);
        const row_y = y + 26;
        const held = held_resource_amount(unit, explore_cost_resource_id);
        this.draw_need_stock(explore_cost_resource_id as rts2_resource_id_type, held, x, row_y, cell);
        const text_x = x + cell + 30;
        this.ctx.font = "10px sans-serif";
        this.ctx.fillStyle = "#9a8a78";
        // Her own price on top of each room's: it doubles every few rooms she knows.
        this.ctx.fillText(`explore +${explorer_cost(unit)}`, text_x, row_y - 4);
        this.ctx.fillText(`+${curiosity_gain} every ${format_rts2_hours(curiosity_gain_hours)}`, text_x + 70, row_y - 4);
        // The bar fills toward her next gain.
        const bar_x = text_x + 70;
        const bar_y = row_y + 3;
        const bar_w = 150;
        const bar_h = 6;
        this.ctx.fillStyle = "#1c1814";
        this.ctx.fillRect(bar_x, bar_y, bar_w, bar_h);
        this.ctx.fillStyle = "#5a9ad0";
        this.ctx.fillRect(bar_x, bar_y, bar_w * curiosity_gain_progress(tick), bar_h);
        this.ctx.strokeStyle = "#6a5a48";
        this.ctx.lineWidth = 1;
        this.ctx.strokeRect(bar_x, bar_y, bar_w, bar_h);
        // What it means right now: exploring, ready to explore, saving up, or nothing left.
        const outlook = explore_outlook(manager, unit);
        let line = "nothing left to explore";
        let color = "#9a8a78";
        if (outlook.exploring !== null) {
            line = `exploring now · costs ${explore_cost_for(manager, unit, outlook.exploring).amount} when she walks in`;
            color = "#e0b050";
        } else if (outlook.next !== null) {
            line = `can explore · next room costs ${explore_cost_for(manager, unit, outlook.next).amount}`;
            color = "#8ac878";
        } else if (outlook.cheapest !== null) {
            line = `waiting · cheapest room costs ${outlook.cheapest.amount}`;
            color = "#e07a6a";
        }
        this.ctx.fillStyle = color;
        this.ctx.fillText(line, text_x, row_y + 18);
    }

    // The statistics panel: left of the genetic panel, on the bottom half of the screen.
    private draw_statistics_panel(manager: entity_manager_definition, unit: entity_type, rect: dock_rect_type): void {
        draw_box(this.ctx, rect.x, rect.y, rect.w, rect.h, "rgba(12, 10, 9, 0.92)", "#6a5a48");
        const x = rect.x + 12;
        const w = rect.w - 24;
        this.draw_extension_heading("Statistics", x, rect.y + 16, w);
        this.ctx.textAlign = "left";
        this.ctx.textBaseline = "middle";
        this.draw_statistics(manager, unit, x, rts2_statistics_content_y(rect), w);
    }

    // The trades panel: above the statistics panel, her trade ledger with each partner.
    // With a partner picked on the unit rows, only the trades between the two of them.
    // With a filter on her resource list, only the handovers of the goods that list shows, in and out.
    private draw_trades_panel(manager: entity_manager_definition, unit: entity_type, rect: dock_rect_type, partner_id: number | null, filter: list_filter_type, scope: trades_scope_type): void {
        draw_box(this.ctx, rect.x, rect.y, rect.w, rect.h, "rgba(12, 10, 9, 0.92)", "#6a5a48");
        const x = rect.x + 12;
        const w = rect.w - 24;
        const view = trades_scope_view(scope, filter);
        const heading = `Trades${partner_id === null ? "" : ` with #${partner_id}`}`;
        const y = this.draw_extension_heading(heading, x, rect.y + 16, w);
        const copy = rts2_trades_copy_button_rect(rect);
        const copied = recently_copied_trades();
        draw_box(this.ctx, copy.x, copy.y, copy.w, copy.h, copied ? "#2a4a2a" : "#1c1814", copied ? "#8ac47a" : "#6a5a48");
        this.ctx.fillStyle = copied ? "#c8f0b8" : "#c8b89c";
        this.ctx.font = "700 10px sans-serif";
        this.ctx.textAlign = "center";
        this.ctx.textBaseline = "middle";
        this.ctx.fillText(copied ? "copied" : "copy", copy.x + copy.w / 2, copy.y + copy.h / 2);
        this.ctx.textAlign = "left";
        // all · item · +parts: which goods, against the resource list's filter. Greyed while no filter is on.
        const scope_rects = rts2_trades_scope_button_rects(rect);
        const filter_on = list_filter_is_on(filter);
        trades_scopes.forEach((choice, i) => {
            const r = scope_rects[i]!;
            const picked = choice.id === scope;
            draw_box(this.ctx, r.x, r.y, r.w, r.h, picked ? "#3a3228" : "#1c1814", picked ? "#c8b090" : "#4a3e32");
            this.ctx.fillStyle = !filter_on && choice.id !== "all" ? "#5a4e42" : picked ? "#f0e6d4" : "#9a8a78";
            this.ctx.font = "700 10px sans-serif";
            this.ctx.textAlign = "center";
            this.ctx.textBaseline = "middle";
            this.ctx.fillText(choice.label, r.x + r.w / 2, r.y + r.h / 2);
        });
        this.ctx.textAlign = "left";
        draw_rts2_trade_ledger(this.ctx, manager, unit, x, y, w, rect.y + rect.h - 6, partner_id, view);
    }

    // The worker's life in numbers: her parents and children, each need she could not pay, then remedies and trades.
    private draw_statistics(manager: entity_manager_definition, unit: entity_type, x: number, y: number, w: number): void {
        const stats = unit.components.rts2_stats;
        const line_h = 16;
        const value_x = x + 180;
        const family = rts2_family_layout(x, y + 8, w, rts2_family(manager, unit));
        this.draw_family(family);
        let row_y = family.next_y;
        const heading = (label: string) => {
            this.ctx.fillStyle = "#f0e6d4";
            this.ctx.font = "700 11px sans-serif";
            this.ctx.fillText(label, x, row_y);
            row_y += line_h + 2;
        };
        const line = (label: string, value: number) => {
            this.ctx.font = "10px sans-serif";
            this.ctx.fillStyle = "#9a8a78";
            this.ctx.fillText(label, x + 8, row_y);
            this.ctx.fillStyle = value > 0 ? "#f0e6d4" : "#6a5a48";
            this.ctx.fillText(String(value), value_x, row_y);
            row_y += line_h;
        };
        this.ctx.textAlign = "left";
        this.ctx.textBaseline = "middle";
        heading("generation");
        line("number", unit.components.rts2_lineage?.generation ?? 0);
        row_y += 6;
        heading("remedies");
        line("taken", stats?.remedies_taken ?? 0);
        row_y += 6;
        heading("trades  (units · priority sum · avg)");
        // Each side: how many units moved, then the sum and the average of their priority to her at the moment they moved.
        const trade_line = (label: string, count: number, weight: number) => {
            line(label, count);
            const average = count > 0 ? weight / count : 0;
            this.ctx.fillStyle = count > 0 ? "#c8b89c" : "#6a5a48";
            this.ctx.fillText(`sum ${weight.toFixed(1)}  ·  avg ${average.toFixed(1)}`, value_x + 36, row_y - line_h);
        };
        trade_line("in", stats?.trades_in ?? 0, stats?.trades_in_weight ?? 0);
        trade_line("out", stats?.trades_out ?? 0, stats?.trades_out_weight ?? 0);
    }

    // Lineage and offspring: one chip per relative. A living one is a button that selects her; a dead one is grey text.
    private draw_family(family: rts2_family_layout_type): void {
        const family_x = family.x;
        const section = (label: string, heading_y: number, chips: rts2_family_chip_type[]) => {
            this.ctx.textAlign = "left";
            this.ctx.textBaseline = "middle";
            this.ctx.fillStyle = "#f0e6d4";
            this.ctx.font = "700 11px sans-serif";
            this.ctx.fillText(`${label}  (${chips.length})`, family_x, heading_y);
            if (chips.length === 0) {
                this.ctx.font = "10px sans-serif";
                this.ctx.fillStyle = "#6a5a48";
                this.ctx.fillText(label === "lineage" ? "founder" : "none", family_x + 8, heading_y + 18);
                return;
            }
            for (const chip of chips) {
                const r = chip.rect;
                if (chip.alive) draw_box(this.ctx, r.x, r.y, r.w, r.h, "#3a3228", "#c8b090");
                this.ctx.font = "10px sans-serif";
                this.ctx.textAlign = "center";
                this.ctx.fillStyle = chip.alive ? "#f0e6d4" : "#6a5a48";
                this.ctx.fillText(chip.alive ? `#${chip.unit_id} ›` : `#${chip.unit_id} †`, r.x + r.w / 2, r.y + r.h / 2);
            }
            this.ctx.textAlign = "left";
        };
        section("lineage", family.lineage_heading_y, family.lineage);
        section("offspring", family.offspring_heading_y, family.offspring);
    }

    // The panel left of the dock: the worker's genetic.
    private draw_worker_extension(
        unit: entity_type,
        row: rts2_unit_row_type,
        rect: dock_rect_type,
        tick: number,
        dock: dock_rect_type,
        filter: list_filter_type,
        tier_menu_open: boolean,
        resource_page: number | undefined,
    ): void {
        draw_box(this.ctx, rect.x, rect.y, rect.w, rect.h, "rgba(12, 10, 9, 0.92)", "#6a5a48");
        const x = rect.x + 12;
        const w = rect.w - 24;
        const y = this.draw_extension_heading("Genetic", x, rect.y + 16, w);
        // With a good picked on a list, her crafting ability for it sits on the heading line.
        if (filter.item !== null) {
            this.draw_craft_ability(unit, filter.item, x + w, rect.y + 24);
        }
        const next_y = this.draw_wishlist_knobs(unit, x, y, w, filter, dock, resource_page);
        this.draw_gene_numbers(unit, x, next_y);
        this.draw_modifiers(row, x, next_y + 54, tick);
        // Last, so its open choices sit on top of the rows.
        draw_tier_select(this.ctx, dock, filter, tier_menu_open);
    }

    // Her crafting ability for one good, right-aligned at (right, mid_y):
    // her best recipe for it with her level and success chance, or that she cannot make it, or that it is basic.
    private draw_craft_ability(unit: entity_type, resource_id: string, right: number, mid_y: number): void {
        const name = get_rts2_resource(resource_id)?.name ?? resource_id;
        const ability = craft_ability(unit, resource_id);
        let label = `${name}: basic, not crafted`;
        let color = "#9a8a78";
        if (ability.kind === "unknown") {
            label = `${name}: cannot make it`;
            color = "#e07a6a";
        } else if (ability.kind === "known") {
            const recipe = get_rts2_skill(ability.skill_id)?.label ?? ability.skill_id;
            label = `${recipe}  ·  lv ${ability.level}  ·  ${Math.round(ability.chance * 100)}%`;
            color = ability.chance >= 0.5 ? "#8ac878" : "#e0b050";
        }
        this.ctx.font = "10px sans-serif";
        this.ctx.textAlign = "right";
        this.ctx.textBaseline = "middle";
        this.ctx.fillStyle = color;
        this.ctx.fillText(label, right, mid_y);
        this.ctx.textAlign = "left";
    }

    // A section title with a rule under it. Returns where the section's content starts.
    private draw_extension_heading(label: string, x: number, y: number, w: number): number {
        return draw_panel_heading(this.ctx, label, x, y, w);
    }

    // Her needs, one row each: what it eats and how much she holds, how often it comes due, what missing it costs, and a bar to its next charge.
    // On the right, three narrow columns from her life so far: times she paid it (sat), times she missed it (miss), and the hp those misses cost her (-hp).
    private draw_needs(unit: entity_type, x: number, y: number, w: number, tick: number): number {
        const stats = unit.components.rts2_stats;
        const hp_max = unit.components.hp?.max ?? 0;
        const held = (need: rts2_upkeep_definition_type) => unit.components.mana?.[need.resource_id] ?? 0;
        const rows: need_row_type[] = upkeeps_for(unit_identity(unit) ?? "civilian")
            .map((id) => get_rts2_upkeep(id))
            .filter((need) => need != null)
            .map((need) => ({
                need: need!,
                held: held(need!),
                hp_cost: need_hp_cost(need!, hp_max),
                can_pay: held(need!) >= need!.amount,
                note: "",
                sat: stats?.needs_satisfied?.[need!.id] ?? 0,
                miss: stats?.needs_missed[need!.id] ?? 0,
                hp: stats?.needs_missed_hp?.[need!.id] ?? 0,
            }));
        return this.draw_need_rows("needs", rows, x, y, w, tick);
    }

    // The whole colony's needs, in the same rows as a worker's.
    // Every need any living worker has. The icon counts what all of those workers hold of its good,
    // the line under the period says how many of them hold enough to pay it now, and the bar is green only when all of them do.
    // The columns count the whole game, workers who have died included; a need nobody has any more still shows while it has counts.
    private draw_colony_needs(manager: entity_manager_definition, dock_state: rts2_dock_component_type, panel: dock_rect_type, tick: number): void {
        draw_box(this.ctx, panel.x, panel.y, panel.w, panel.h, "rgba(12, 10, 9, 0.92)", "#6a5a48");
        this.ctx.fillStyle = "#e8dcc8";
        this.ctx.font = "700 13px sans-serif";
        this.ctx.textAlign = "left";
        this.ctx.textBaseline = "middle";
        this.ctx.fillText("COLONY", panel.x + 12, panel.y + 16);
        const living = manager.query(["team", "mana", "hp"]).filter((unit) => !unit.components.controllable && !unit_is_dead(unit));
        const tallies = dock_state.colony_needs ?? {};
        const ids = new Set<string>(Object.keys(tallies));
        for (const unit of living) for (const id of upkeeps_for(unit_identity(unit) ?? "civilian")) ids.add(id);
        const hp_max = living.length > 0 ? living.reduce((sum, unit) => sum + (unit.components.hp?.max ?? 0), 0) / living.length : 0;
        const rows: need_row_type[] = [];
        for (const id of ids) {
            const need = get_rts2_upkeep(id);
            if (need === undefined) continue;
            const owners = living.filter((unit) => upkeeps_for(unit_identity(unit) ?? "civilian").includes(need.id));
            const ready = owners.filter((unit) => (unit.components.mana?.[need.resource_id] ?? 0) >= need.amount).length;
            const tally = tallies[need.id];
            rows.push({
                need,
                held: owners.reduce((sum, unit) => sum + (unit.components.mana?.[need.resource_id] ?? 0), 0),
                hp_cost: need_hp_cost(need, hp_max),
                can_pay: ready === owners.length,
                note: `${ready}/${owners.length} ready`,
                sat: tally?.satisfied ?? 0,
                miss: tally?.missed ?? 0,
                hp: tally?.missed_hp ?? 0,
            });
        }
        this.draw_need_rows("needs", rows, panel.x + 10, panel.y + 36, panel.w - 20, tick);
    }

    // The need rows, shared by a worker's page and the colony panel. The most frequent need first.
    private draw_need_rows(title: string, unsorted: need_row_type[], x: number, y: number, w: number, tick: number): number {
        const row_h = 34;
        const cell = 26;
        const column_w = 30;
        const columns = [
            { label: "sat", right: x + w - column_w * 2, value: (row: need_row_type) => row.sat, color: "#8ac878" },
            { label: "miss", right: x + w - column_w, value: (row: need_row_type) => row.miss, color: "#e0b050" },
            { label: "-hp", right: x + w, value: (row: need_row_type) => row.hp, color: "#e04545" },
        ];
        this.ctx.textAlign = "left";
        this.ctx.textBaseline = "middle";
        this.ctx.fillStyle = "#f0e6d4";
        this.ctx.font = "700 11px sans-serif";
        this.ctx.fillText(title, x, y + 8);
        this.ctx.font = "10px sans-serif";
        this.ctx.fillStyle = "#9a8a78";
        this.ctx.textAlign = "right";
        for (const column of columns) this.ctx.fillText(column.label, column.right, y + 8);
        this.ctx.textAlign = "left";
        // The most frequent first: the shortest wait between payments ("1 every 2 hours") on top; equal waits keep the display order.
        const rows = [...unsorted].sort(
            (left, right) => left.need.period_hours - right.need.period_hours || by_rts2_display_order(left.need.resource_id, right.need.resource_id),
        );
        if (rows.length === 0) {
            this.ctx.fillStyle = "#9a8a78";
            this.ctx.fillText("none", x, y + 22);
        }
        for (let i = 0; i < rows.length; i++) {
            const row = rows[i]!;
            const need = row.need;
            const row_y = y + 26 + i * row_h;
            this.draw_need_stock(need.resource_id, row.held, x, row_y, cell);
            this.ctx.font = "10px sans-serif";
            this.ctx.textAlign = "left";
            this.ctx.textBaseline = "middle";
            // The bar takes the room left between the stock and the three columns, minus its hp cost on the bar's line.
            const bar_x = x + cell + 30;
            const bar_w = Math.max(40, columns[0]!.right - 24 - 40 - bar_x);
            this.ctx.fillStyle = "#9a8a78";
            const period = `${need.amount} every ${format_rts2_hours(need.period_hours)}`;
            this.ctx.fillText(row.note === "" ? period : `${period} · ${row.note}`, bar_x, row_y - 4);
            this.ctx.fillStyle = "#e04545";
            this.ctx.fillText(`-${row.hp_cost} hp`, bar_x + bar_w + 6, row_y + 6);
            this.ctx.textAlign = "right";
            for (const column of columns) {
                const value = column.value(row);
                this.ctx.fillStyle = value > 0 ? column.color : "#6a5a48";
                this.ctx.fillText(String(value), column.right, row_y + 2);
            }
            this.ctx.textAlign = "left";
            // Bar fills toward the next charge; green if it can be paid, red if not.
            const progress = rts2_upkeep_progress(tick, need.period_hours);
            const bar_y = row_y + 3;
            const bar_h = 6;
            this.ctx.fillStyle = "#1c1814";
            this.ctx.fillRect(bar_x, bar_y, bar_w, bar_h);
            this.ctx.fillStyle = row.can_pay ? "#6ab04c" : "#e04545";
            this.ctx.fillRect(bar_x, bar_y, bar_w * progress, bar_h);
            this.ctx.strokeStyle = "#6a5a48";
            this.ctx.lineWidth = 1;
            this.ctx.strokeRect(bar_x, bar_y, bar_w, bar_h);
        }
        return y + 18 + Math.max(1, rows.length) * row_h + 8;
    }

    // The resource a need eats, as an icon, with how much of it the worker holds.
    // Dimmed when she holds none.
    private draw_need_stock(resource_id: rts2_resource_id_type, held: number, x: number, mid_y: number, cell: number): void {
        const def = get_rts2_resource(resource_id);
        const y = mid_y - cell / 2;
        const lit = held > 0;
        this.ctx.save();
        this.ctx.globalAlpha = lit ? 1 : 0.35;
        this.ctx.fillStyle = "#000000";
        this.ctx.fillRect(x, y, cell, cell);
        this.ctx.fillStyle = def?.fill_color ?? "#c8b090";
        this.ctx.fillRect(x, y, cell, cell);
        const img = def?.icon ? get_asset_image(def.icon) : undefined;
        if (img) {
            this.ctx.drawImage(img, x + 2, y + 2, cell - 4, cell - 4);
        }
        this.ctx.restore();
        this.ctx.strokeStyle = lit ? "#ffffff" : "#4a4034";
        this.ctx.lineWidth = 1;
        this.ctx.strokeRect(x + 0.5, y + 0.5, cell - 1, cell - 1);
        this.ctx.font = "700 10px sans-serif";
        this.ctx.textAlign = "left";
        this.ctx.textBaseline = "middle";
        this.ctx.fillStyle = lit ? "#f0e6d4" : "#8a7a68";
        this.ctx.fillText(`${held}`, x + cell + 4, y + cell / 2);
        this.ctx.font = "10px sans-serif";
    }

    private draw_modifiers(row: rts2_unit_row_type, x: number, y: number, tick: number): void {
        const row_h = 14;
        this.ctx.textAlign = "left";
        this.ctx.textBaseline = "middle";
        this.ctx.fillStyle = "#f0e6d4";
        this.ctx.font = "700 11px sans-serif";
        this.ctx.fillText("modifiers", x, y + 8);
        this.ctx.fillStyle = "#9a8a78";
        this.ctx.font = "10px sans-serif";
        if (row.modifiers.length === 0) {
            this.ctx.fillText("none", x, y + 22);
        }
        for (let i = 0; i < row.modifiers.length; i++) {
            const modifier = row.modifiers[i]!;
            const left_ticks = Math.max(0, modifier_until_tick(modifier) - tick);
            const left_hours = left_ticks / rts2_ticks_per_hour();
            this.ctx.fillText(`${modifier.type} ${modifier.description}  ${format_rts2_hours(left_hours)} left`, x, y + 22 + i * row_h);
        }
    }

    private draw_gene_numbers(unit: entity_type, x: number, y: number): void {
        this.ctx.textAlign = "left";
        this.ctx.textBaseline = "middle";
        this.ctx.fillStyle = "#f0e6d4";
        this.ctx.font = "700 11px sans-serif";
        this.ctx.fillText("banking", x, y + 8);
        this.ctx.fillStyle = "#c8b090";
        this.ctx.font = "10px sans-serif";
        this.ctx.fillText(banking(unit).toFixed(2), x + 70, y + 8);
        this.ctx.fillStyle = "#f0e6d4";
        this.ctx.font = "700 11px sans-serif";
        this.ctx.fillText("distance", x, y + 22);
        this.ctx.fillStyle = "#c8b090";
        this.ctx.font = "10px sans-serif";
        this.ctx.fillText(distance_weight(unit).toFixed(2), x + 70, y + 22);
        this.ctx.fillStyle = "#f0e6d4";
        this.ctx.font = "700 11px sans-serif";
        this.ctx.fillText("generosity", x, y + 36);
        this.ctx.fillStyle = "#c8b090";
        this.ctx.font = "10px sans-serif";
        this.ctx.fillText(share_generosity(unit).toFixed(2), x + 70, y + 36);
        // Her trust genes: naiveness (trust in a stranger, in worth) and gratitude (the extra she writes in "got" on what she receives).
        const right_x = x + 160;
        this.ctx.fillStyle = "#f0e6d4";
        this.ctx.font = "700 11px sans-serif";
        this.ctx.fillText("naiveness", right_x, y + 8);
        this.ctx.fillText("gratitude", right_x, y + 22);
        this.ctx.fillStyle = "#c8b090";
        this.ctx.font = "10px sans-serif";
        this.ctx.fillText(share_naiveness(unit).toFixed(1), right_x + 70, y + 8);
        this.ctx.fillText(`${Math.round(share_gratitude(unit) * 100)}%`, right_x + 70, y + 22);
    }

    // One wishlist row's resource icon, centred on (x, mid_y).
    // The resource she is walking to pick up gets a gold frame and an arrow on its left.
    private draw_wishlist_knobs(
        unit: entity_type,
        x: number,
        y: number,
        w: number,
        filter: list_filter_type,
        dock: dock_rect_type,
        resource_page: number | undefined,
    ): number {
        // Only the goods the filter shows: the picked tier, or the picked item and everything needed to make it.
        // The same list (and order) the clicks use, with curiosity included.
        const ids = wishlist_resource_ids(unit, filter);
        const knobs = unit.components.desire_knobs?.knobs ?? [];
        const headers = ["resource", "held", "priority", "importance", "too little", "enough", "trade in", "out"];
        if (ids.length === 0) {
            const empty = rts2_resource_list_layout(x, y, w, 0);
            draw_resource_list(this.ctx, empty, x, "wishlist", headers, []);
            this.ctx.fillStyle = "#9a8a78";
            this.ctx.font = "10px sans-serif";
            this.ctx.fillText("none", x, empty.header_y + 14);
            return y + 18 + 28;
        }
        const wished = new Set((unit.components.share_state?.wishes ?? []).map((wish) => wish.resource_id));
        const goal = unit.components.goal;
        const pickup_id = goal?.type === "pickMana" ? (goal.resource_id ?? goal.cargo[0]?.resource_id) : undefined;
        // In the display order (higher tiers first, then the catalog's sort value), so every worker's list has the same layout.
        // A good with no need knob (curiosity) shows only what she holds.
        const traded = trade_counts_by_resource(unit);
        const rows: resource_list_row_type[] = ids.map((resource_id) => {
            const held = held_resource_amount(unit, resource_id);
            const picking = resource_id === pickup_id;
            const knob = knobs.find((entry) => entry.resource_id === resource_id);
            const count = traded.get(resource_id);
            const trades = [count?.in ? String(count.in) : "·", count?.out ? String(count.out) : "·"];
            const cells =
                knob === undefined
                    ? [String(held), "·", "·", "·", "·", ...trades]
                    : [String(held), request_price(unit, resource_id, held).toFixed(2), knob.importance.toFixed(2), String(knob.too_little), String(knob.enough), ...trades];
            return {
                resource_id,
                cells,
                color: picking ? "#ffd27a" : wished.has(resource_id) || knob === undefined ? "#f0e6d4" : "#9a8a78",
                picking,
                picked: resource_id === filter.item,
            };
        });
        // One page at a time; the pager sits on the list's title line.
        const pager = rts2_resource_list_pager(dock, rows.length, resource_page);
        const page_rows = rows.slice(pager.start, pager.start + pager.size);
        const bottom = draw_resource_list(this.ctx, rts2_resource_list_layout(x, y, w, page_rows.length), x, "wishlist", headers, page_rows);
        draw_pager(this.ctx, pager);
        return bottom;
    }

    private draw_pack_grid(
        detail: {
            inv_n: number;
            inv_gap: number;
            inv_cell: number;
            inv_rect: { x: number; y: number; w: number; h: number };
        },
        bag: mana_component_type | undefined,
        carry_max: number,
    ): void {
        const n = detail.inv_n;
        const gap = detail.inv_gap;
        const cell = detail.inv_cell;
        const fills: ({ fill: string; icon?: string } | null)[] = Array(n * n).fill(null);
        let slot = 0;
        const open = Math.max(0, Math.min(carry_max, n * n));
        const paint = (amt: number, fill: string, icon?: string) => {
            let left = Math.max(0, Math.floor(amt));
            while (left > 0 && slot < open) {
                fills[slot] = { fill, icon };
                slot += 1;
                left -= 1;
            }
        };
        if (bag) {
            for (const id of sim_config.rts2.inventory.boxes) {
                const amt = bag[id] ?? 0;
                if (amt <= 0) continue;
                const def = get_rts2_resource(id);
                paint(amt, def?.fill_color ?? "#c8b090", def?.icon);
            }
            for (const color of board_game_mana_colors) {
                paint(bag[color] ?? 0, board_game_mana_hex[color]);
            }
        }
        for (let i = 0; i < n * n; i++) {
            const col = i % n;
            const row = Math.floor(i / n);
            const x = detail.inv_rect.x + col * (cell + gap);
            const y = detail.inv_rect.y + row * (cell + gap);
            const cell_fill = fills[i];
            this.ctx.fillStyle = cell_fill?.fill ?? "#000000";
            this.ctx.fillRect(x, y, cell, cell);
            if (cell_fill?.icon) {
                const img = get_asset_image(cell_fill.icon);
                if (img) {
                    const pad = Math.max(1, Math.round(cell * 0.12));
                    this.ctx.drawImage(img, x + pad, y + pad, cell - pad * 2, cell - pad * 2);
                }
            }
            if (i < open) {
                this.ctx.strokeStyle = "#ffffff";
                this.ctx.lineWidth = 1;
                this.ctx.strokeRect(x + 0.5, y + 0.5, cell - 1, cell - 1);
            }
        }
    }

    private draw_bases(
        manager: entity_manager_definition,
        dock: { x: number; y: number; w: number; h: number },
        selected_base_id: number | null,
    ): void {
        const rows = rts2_base_rows(manager);
        const layout = rts2_base_table_layout(dock, rows);
        this.ctx.fillStyle = "#f0e6d4";
        this.ctx.font = "700 12px sans-serif";
        this.ctx.textAlign = "left";
        this.ctx.textBaseline = "middle";
        this.ctx.fillText(`Bases · ${local_player_team_id(manager)}`, layout.title.x, layout.title.y + 12);
        this.ctx.fillStyle = "#9a8a78";
        this.ctx.font = "10px sans-serif";
        this.ctx.fillText("Name", layout.columns.x, layout.columns.y + 10);

        const row_by_id = new Map(rows.map((r) => [r.base_id, r]));
        for (const row_layout of layout.rows) {
            const row = row_by_id.get(row_layout.base_id);
            if (!row) continue;
            const on = row.base_id === selected_base_id;
            draw_box(
                this.ctx,
                row_layout.rect.x,
                row_layout.rect.y,
                row_layout.rect.w,
                row_layout.rect.h,
                "rgba(28, 24, 20, 0.6)",
                "#2a2420",
            );
            draw_box(
                this.ctx,
                row_layout.name_rect.x,
                row_layout.name_rect.y,
                row_layout.name_rect.w,
                row_layout.name_rect.h,
                on ? "#4a3e2c" : "#241e18",
                on ? "#e6c21a" : "#6a5a48",
            );
            this.ctx.fillStyle = "#e8dcc8";
            this.ctx.font = "11px sans-serif";
            this.ctx.textAlign = "center";
            this.ctx.fillText(row.name, row_layout.name_rect.x + row_layout.name_rect.w / 2, row_layout.rect.y + row_layout.rect.h / 2);
            this.ctx.fillStyle = "#c8b090";
            this.ctx.textAlign = "left";
            this.ctx.fillText(`Home`, row_layout.rect.x + 96, row_layout.rect.y + row_layout.rect.h / 2);
        }

        if (selected_base_id == null) {
            this.ctx.fillStyle = "#9a8a78";
            this.ctx.font = "12px sans-serif";
            this.ctx.textAlign = "left";
            this.ctx.fillText("Select a base.", dock.x + 12, layout.detail_y + 8);
            return;
        }

        const selected_base = manager.get(selected_base_id);
        let pack_y = layout.inv_rect.y;
        if (selected_base?.components.rts2_crafter) {
            pack_y = this.draw_crafter_process(selected_base, layout.offer_rect.x, layout.detail_y, layout.offer_rect.w) + 8;
        }
        this.draw_pack_grid(
            {
                ...layout,
                inv_rect: {
                    ...layout.inv_rect,
                    y: pack_y,
                },
            },
            selected_base?.components.mana,
            sim_config.rts2.carry.base,
        );
    }

    // A skill's recipe as slots: inputs, an arrow, the output.
    // With a running thread, inputs show have/need and the output fills with progress.
    private draw_recipe_row(
        skill_id: rts2_skill_id_type,
        thread: rts2_craft_thread_type | undefined,
        x: number,
        y: number,
        w: number,
        cell: number,
        held?: Partial<Record<rts2_resource_id_type, number>>,
    ): void {
        const skill = get_rts2_skill(skill_id);
        if (!skill) return;
        const running = thread != null;
        const progress = thread ? Math.max(0, Math.min(1, thread.progress)) : 0;
        const inputs = Object.entries(skill.recipe.inputs).filter(([, n]) => (n ?? 0) > 0) as [rts2_resource_id_type, number][];
        const col_w = Math.min(64, Math.floor(w / (inputs.length + 1.5)));
        const out = skill.recipe.output;
        // With a held bag, the row reads "result < ingredients",
        // and an ingredient is lit when the worker has enough of it.
        if (held) {
            let cx = x;
            this.draw_resource_slot(out.resource_id, cx, y, cell, col_w, `${out.amount}`, running, running ? progress : undefined);
            cx += col_w;
            this.ctx.fillStyle = running ? "#d4783c" : "#6a5a48";
            this.ctx.font = "700 14px sans-serif";
            this.ctx.textAlign = "center";
            this.ctx.textBaseline = "middle";
            this.ctx.fillText("<", cx + col_w * 0.25, y + cell / 2);
            cx += Math.floor(col_w * 0.5);
            for (const [resource_id, need] of inputs) {
                const have = thread ? (thread.bag[resource_id] ?? 0) : (held[resource_id] ?? 0);
                this.draw_resource_slot(resource_id, cx, y, cell, col_w, `${have}/${need}`, have >= need);
                cx += col_w;
            }
            return;
        }
        let cx = x;
        for (const [resource_id, need] of inputs) {
            const have = thread ? (thread.bag[resource_id] ?? 0) : 0;
            this.draw_resource_slot(resource_id, cx, y, cell, col_w, running ? `${have}/${need}` : `${need}`, running);
            cx += col_w;
        }
        this.ctx.fillStyle = running ? "#d4783c" : "#4a4034";
        this.ctx.font = "700 14px sans-serif";
        this.ctx.textAlign = "center";
        this.ctx.textBaseline = "middle";
        this.ctx.fillText("→", cx + col_w * 0.25, y + cell / 2);
        cx += Math.floor(col_w * 0.5);
        this.draw_resource_slot(out.resource_id, cx, y, cell, col_w, `${out.amount}`, running, progress);
    }

    // Under the needs: every skill the worker knows, each with its recipe.
    // A stripe on the left lights up on the skill being crafted, filling as it goes.
    private draw_skill_crafts(unit: entity_type, row: rts2_unit_row_type, x: number, y: number, w: number): number {
        this.ctx.textAlign = "left";
        this.ctx.textBaseline = "middle";
        this.ctx.fillStyle = "#f0e6d4";
        this.ctx.font = "700 11px sans-serif";
        this.ctx.fillText("skills", x, y + 8);
        if (row.skill_ids.length === 0) {
            this.ctx.fillStyle = "#9a8a78";
            this.ctx.font = "10px sans-serif";
            this.ctx.fillText("none", x, y + 22);
            return y + 30;
        }
        const crafter = unit.components.rts2_crafter;
        const cell = 26;
        const stripe_w = 4;
        const inner_x = x + stripe_w + 8;
        const block_h = 16 + cell + 14;
        let block_y = y + 18;
        // In the display order of what each recipe makes, so every worker's list has the same layout.
        for (const skill_id of [...row.skill_ids].sort(by_skill_output_sort)) {
            const skill = get_rts2_skill(skill_id);
            if (!skill) continue;
            const thread = crafter?.threads.find((t) => t.skill_id === skill_id);
            const running = thread != null;
            const progress = thread ? Math.max(0, Math.min(1, thread.progress)) : 0;
            this.ctx.fillStyle = "#1c1814";
            this.ctx.fillRect(x, block_y, stripe_w, block_h - 4);
            if (running) {
                const fill_h = Math.max(2, Math.round((block_h - 4) * progress));
                this.ctx.fillStyle = "#d4783c";
                this.ctx.fillRect(x, block_y + block_h - 4 - fill_h, stripe_w, fill_h);
            }
            this.ctx.strokeStyle = running ? "#d4783c" : "#4a4034";
            this.ctx.lineWidth = 1;
            this.ctx.strokeRect(x + 0.5, block_y + 0.5, stripe_w - 1, block_h - 5);
            this.ctx.textAlign = "left";
            this.ctx.textBaseline = "middle";
            this.ctx.fillStyle = running ? "#f0e6d4" : "#9a8a78";
            this.ctx.font = "700 10px sans-serif";
            this.ctx.fillText(skill.label, inner_x, block_y + 6);
            this.ctx.font = "9px sans-serif";
            this.ctx.fillStyle = running ? "#d4783c" : "#6a5a48";
            // Her own time and success chance for this recipe, and her mastery points.
            // The dot is green when she succeeds at least half the time, red below that.
            const speed = craft_speed(unit, skill_id);
            const success = craft_success_chance(unit, skill_id);
            const mastery = skill_mastery(unit, skill_id);
            const notes = [format_rts2_hours(craft_duration_hours(skill) / speed), `${Math.round(success * 100)}%`];
            if (mastery !== null) notes.push(`lv ${mastery.score}`);
            if (skill_id === crafter?.auto_skill_id) notes.push("auto");
            if (running) notes.push(`crafting ${Math.round(progress * 100)}%`);
            this.ctx.fillText(notes.join("  ·  "), inner_x + 118, block_y + 6);
            if (success < 1) {
                path_circle(this.ctx, inner_x + 111, block_y + 6, 3);
                this.ctx.fillStyle = success >= 0.5 ? "#5ec46a" : "#d8504a";
                this.ctx.fill();
            }
            this.draw_recipe_row(skill_id, thread, inner_x, block_y + 16, w - stripe_w - 8, cell, unit.components.mana ?? {});
            block_y += block_h;
        }
        return block_y;
    }

    // One square slot: the resource's colour and icon, the amount in the corner, its name underneath.
    // fill_frac, when given, fills the slot from the bottom up (an output being made).
    private draw_resource_slot(
        resource_id: rts2_resource_id_type,
        x: number,
        y: number,
        cell: number,
        col_w: number,
        amount: string,
        lit: boolean,
        fill_frac?: number,
    ): void {
        const def = get_rts2_resource(resource_id);
        const color = def?.fill_color ?? "#c8b090";
        this.ctx.save();
        this.ctx.fillStyle = "#000000";
        this.ctx.fillRect(x, y, cell, cell);
        this.ctx.globalAlpha = lit ? 1 : 0.35;
        if (fill_frac == null) {
            this.ctx.fillStyle = color;
            this.ctx.fillRect(x, y, cell, cell);
        } else {
            const h = Math.round(cell * fill_frac);
            this.ctx.fillStyle = color;
            this.ctx.fillRect(x, y + cell - h, cell, h);
        }
        const img = def?.icon ? get_asset_image(def.icon) : undefined;
        if (img) {
            const pad = 3;
            this.ctx.drawImage(img, x + pad, y + pad, cell - pad * 2, cell - pad * 2);
        }
        this.ctx.restore();
        this.ctx.strokeStyle = lit ? "#ffffff" : "#4a4034";
        this.ctx.lineWidth = 1;
        this.ctx.strokeRect(x + 0.5, y + 0.5, cell - 1, cell - 1);
        this.ctx.font = "700 9px sans-serif";
        this.ctx.textAlign = "left";
        this.ctx.textBaseline = "middle";
        this.ctx.fillStyle = lit ? "#f0e6d4" : "#8a7a68";
        this.ctx.fillText(amount, x + cell + 3, y + cell / 2);
        this.ctx.font = "9px sans-serif";
        this.ctx.fillStyle = lit ? "#c8b090" : "#6a5a48";
        const name = def?.name ?? resource_id;
        const max_chars = Math.max(3, Math.floor(col_w / 5));
        this.ctx.fillText(name.length > max_chars ? `${name.slice(0, max_chars - 1)}…` : name, x, y + cell + 7);
    }

    private draw_crafter_process(entity: entity_type, x: number, y: number, w: number): number {
        const crafter = entity.components.rts2_crafter;
        if (!crafter) {
            return y;
        }
        const skill = get_rts2_skill(crafter.auto_skill_id);
        this.ctx.fillStyle = "#f0e6d4";
        this.ctx.font = "700 12px sans-serif";
        this.ctx.textAlign = "left";
        this.ctx.textBaseline = "alphabetic";
        this.ctx.fillText(`Crafter · ${skill?.label ?? crafter.auto_skill_id}`, x, y + 8);
        this.ctx.fillStyle = "#c8b090";
        this.ctx.font = "10px sans-serif";
        const used = crafter_used_slots(entity);
        const reserved = crafter_reserved_held(entity);
        this.ctx.fillText(`slots ${used}/${crafter.slot_cap}  reserved ${reserved}`, x, y + 24);
        this.ctx.fillText(`threads ${crafter.thread_count}`, x, y + 38);
        let thread_y = y + 54;
        for (let i = 0; i < crafter.threads.length; i++) {
            const thread = crafter.threads[i];
            if (!thread) {
                continue;
            }
            const thread_skill_id = thread.skill_id;
            const running = thread_skill_id != null;
            const progress = running ? Math.max(0, Math.min(1, thread.progress)) : 0;
            const thread_skill = thread_skill_id == null ? undefined : get_rts2_skill(thread_skill_id);
            this.ctx.fillStyle = "#c8b090";
            this.ctx.fillText(
                running
                    ? `thread ${i + 1} ${thread_skill?.label ?? thread.skill_id} ${Math.round(progress * 100)}%`
                    : `thread ${i + 1} idle`,
                x,
                thread_y,
            );
            const bar_w = Math.min(220, w);
            const bar_h = 8;
            const bar_y = thread_y + 8;
            this.ctx.fillStyle = "#1c1814";
            this.ctx.fillRect(x, bar_y, bar_w, bar_h);
            this.ctx.fillStyle = "#d4783c";
            this.ctx.fillRect(x, bar_y, bar_w * progress, bar_h);
            this.ctx.strokeStyle = "#6a5a48";
            this.ctx.lineWidth = 1;
            this.ctx.strokeRect(x, bar_y, bar_w, bar_h);
            thread_y = bar_y + bar_h + 12;
            const using_parts: string[] = [];
            for (const resource_id of Object.keys(thread.bag) as rts2_resource_id_type[]) {
                const amount = thread.bag[resource_id] ?? 0;
                if (amount <= 0) {
                    continue;
                }
                const def = get_rts2_resource(resource_id);
                using_parts.push(`${def?.name ?? resource_id} ${amount}`);
            }
            if (using_parts.length > 0) {
                this.ctx.fillStyle = "#e8dcc8";
                this.ctx.fillText(`using ${using_parts.join("   ")}`, x, thread_y);
                thread_y += 14;
            }
        }
        return thread_y;
    }

    private draw_fill_bar(rect: { x: number; y: number; w: number; h: number }, current: number, max: number, fill: string): void {
        const cap = Math.max(1, max);
        const ratio = Math.max(0, Math.min(1, current / cap));
        this.ctx.fillStyle = "#1c1814";
        this.ctx.fillRect(rect.x, rect.y, rect.w, rect.h);
        this.ctx.fillStyle = fill;
        this.ctx.fillRect(rect.x, rect.y, rect.w * ratio, rect.h);
        this.ctx.strokeStyle = "#6a5a48";
        this.ctx.lineWidth = 1;
        this.ctx.strokeRect(rect.x, rect.y, rect.w, rect.h);
        this.ctx.fillStyle = "#f0e6d4";
        this.ctx.font = "10px sans-serif";
        this.ctx.textAlign = "center";
        this.ctx.textBaseline = "middle";
        this.ctx.fillText(`${Math.round(current)}/${Math.round(max)}`, rect.x + rect.w / 2, rect.y + rect.h / 2);
    }

    private draw_dropdown(rect: { x: number; y: number; w: number; h: number }, label: string, swatch?: string): void {
        draw_box(this.ctx, rect.x, rect.y, rect.w, rect.h, "#241e18", "#6a5a48");
        let text_x = rect.x + 6;
        if (swatch) {
            path_diamond(this.ctx, rect.x + 10, rect.y + rect.h / 2, 5);
            this.ctx.fillStyle = swatch;
            this.ctx.fill();
            this.ctx.strokeStyle = "#1a1410";
            this.ctx.stroke();
            text_x = rect.x + 20;
        }
        this.ctx.fillStyle = "#e8dcc8";
        this.ctx.font = "11px sans-serif";
        this.ctx.textAlign = "left";
        this.ctx.textBaseline = "middle";
        this.ctx.fillText(label, text_x, rect.y + rect.h / 2);
        this.ctx.fillStyle = "#8a7a68";
        this.ctx.textAlign = "right";
        this.ctx.fillText("▾", rect.x + rect.w - 6, rect.y + rect.h / 2);
    }

    private draw_menu(anchor: { x: number; y: number; w: number; h: number }, options: { label: string; fill?: string }[]): void {
        const h = options.length * 22 + 4;
        const y = anchor.y + anchor.h;
        draw_box(this.ctx, anchor.x, y, anchor.w, h, "#1a1612", "#c8b090");
        this.ctx.font = "11px sans-serif";
        this.ctx.textBaseline = "middle";
        for (let i = 0; i < options.length; i++) {
            const oy = y + 2 + i * 22;
            let text_x = anchor.x + 8;
            if (options[i].fill) {
                path_diamond(this.ctx, anchor.x + 10, oy + 11, 5);
                this.ctx.fillStyle = options[i].fill!;
                this.ctx.fill();
                this.ctx.strokeStyle = "#1a1410";
                this.ctx.stroke();
                text_x = anchor.x + 20;
            }
            this.ctx.fillStyle = "#f0e6d4";
            this.ctx.textAlign = "left";
            this.ctx.fillText(options[i].label, text_x, oy + 11);
        }
    }

    private draw_settings(dock: { x: number; y: number; w: number; h: number }): void {
        const scene_id = window.sn1?.mode?.() ?? "rts2";
        const names = list_scene_state_ids(scene_id);
        const layout = rts2_settings_layout(dock, names, sim_config.sim_speed_steps);
        const pause_is_on = sim_config.sim_paused;
        const pause_fill = pause_is_on ? "#5a4a38" : "#3a3228";
        draw_box(this.ctx, layout.pause_button.x, layout.pause_button.y, layout.pause_button.w, layout.pause_button.h, pause_fill, "#c8b090");
        this.ctx.fillStyle = "#f0e6d4";
        this.ctx.font = "700 12px sans-serif";
        this.ctx.textAlign = "center";
        this.ctx.textBaseline = "middle";
        let pause_label = "Pause";
        if (pause_is_on) {
            pause_label = "Resume";
        }
        this.ctx.fillText(pause_label, layout.pause_button.x + layout.pause_button.w / 2, layout.pause_button.y + layout.pause_button.h / 2);
        this.ctx.fillStyle = "#f0e6d4";
        this.ctx.font = "700 12px sans-serif";
        this.ctx.textAlign = "left";
        this.ctx.textBaseline = "middle";
        this.ctx.fillText("Speed", layout.speed_label.x, layout.speed_label.y + layout.speed_label.h / 2);
        for (const btn of layout.speed_buttons) {
            const selected = btn.speed === sim_config.sim_speed;
            const fill = selected ? "#5a4a38" : "#3a3228";
            draw_box(this.ctx, btn.rect.x, btn.rect.y, btn.rect.w, btn.rect.h, fill, "#c8b090");
            this.ctx.fillStyle = "#f0e6d4";
            this.ctx.font = "12px sans-serif";
            this.ctx.textAlign = "center";
            this.ctx.fillText(String(btn.speed), btn.rect.x + btn.rect.w / 2, btn.rect.y + btn.rect.h / 2);
        }
        for (const row of layout.tempo_rows) {
            this.ctx.fillStyle = "#f0e6d4";
            this.ctx.font = "700 12px sans-serif";
            this.ctx.textAlign = "left";
            this.ctx.textBaseline = "middle";
            this.ctx.fillText(`${row.label} ×${rts2_tempo(row.id)}`, row.label_rect.x, row.label_rect.y + row.label_rect.h / 2);
            for (const btn of row.buttons) {
                const selected = btn.value === sim_config.rts2[row.id];
                const fill = selected ? "#5a4a38" : "#3a3228";
                draw_box(this.ctx, btn.rect.x, btn.rect.y, btn.rect.w, btn.rect.h, fill, "#c8b090");
                this.ctx.fillStyle = "#f0e6d4";
                this.ctx.font = "12px sans-serif";
                this.ctx.textAlign = "center";
                this.ctx.fillText(`×${btn.value}`, btn.rect.x + btn.rect.w / 2, btn.rect.y + btn.rect.h / 2);
            }
        }
        this.ctx.fillStyle = "#f0e6d4";
        this.ctx.font = "700 12px sans-serif";
        this.ctx.textAlign = "left";
        this.ctx.fillText("Advance cycles (no drawing)", layout.advance_label.x, layout.advance_label.y + layout.advance_label.h / 2);
        draw_box(this.ctx, layout.advance_button.x, layout.advance_button.y, layout.advance_button.w, layout.advance_button.h, "#3a3228", "#c8b090");
        this.ctx.fillStyle = "#f0e6d4";
        this.ctx.font = "12px sans-serif";
        this.ctx.textAlign = "center";
        this.ctx.fillText("Advance", layout.advance_button.x + layout.advance_button.w / 2, layout.advance_button.y + layout.advance_button.h / 2);
        this.ctx.fillStyle = "#f0e6d4";
        this.ctx.font = "700 12px sans-serif";
        this.ctx.textAlign = "left";
        this.ctx.fillText("Save", layout.save_label.x, layout.save_label.y + layout.save_label.h / 2);
        // What the last save did: "saved work v3 (12.2 MB)", or why it failed.
        const save_status = scene_save_status();
        if (save_status) {
            this.ctx.font = "11px sans-serif";
            this.ctx.fillStyle = save_status.startsWith("save failed") ? "#e08070" : "#9ac48a";
            this.ctx.textAlign = "right";
            this.ctx.fillText(save_status, layout.save_label.x + layout.save_label.w, layout.save_label.y + layout.save_label.h / 2);
            this.ctx.textAlign = "left";
        }
        draw_box(this.ctx, layout.save_button.x, layout.save_button.y, layout.save_button.w, layout.save_button.h, "#3a3228", "#c8b090");
        this.ctx.fillStyle = "#f0e6d4";
        this.ctx.font = "12px sans-serif";
        this.ctx.textAlign = "center";
        this.ctx.fillText("Save", layout.save_button.x + layout.save_button.w / 2, layout.save_button.y + layout.save_button.h / 2);
        this.ctx.fillStyle = "#f0e6d4";
        this.ctx.font = "700 12px sans-serif";
        this.ctx.textAlign = "left";
        this.ctx.fillText("Load", layout.load_label.x, layout.load_label.y + layout.load_label.h / 2);
        if (layout.loads.length === 0) {
            this.ctx.fillStyle = "#9a8a78";
            this.ctx.font = "12px sans-serif";
            this.ctx.fillText("No saves yet.", layout.load_label.x, layout.load_label.y + layout.load_label.h + 16);
        }
        for (const btn of layout.loads) {
            draw_box(this.ctx, btn.rect.x, btn.rect.y, btn.rect.w, btn.rect.h, "#3a3228", "#c8b090");
            this.ctx.fillStyle = "#f0e6d4";
            this.ctx.font = "12px sans-serif";
            this.ctx.textAlign = "left";
            this.ctx.fillText(btn.state_id, btn.rect.x + 10, btn.rect.y + btn.rect.h / 2);
        }
        sync_rts2_save_name_input(this.ctx.canvas, layout.save_field, true);
        sync_rts2_advance_input(this.ctx.canvas, layout.advance_field, true);
    }
}
