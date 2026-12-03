import type { system_type } from "../02_engine/tick_engine";
import { board_game_mana_colors } from "../03_helpers/boardgame/mana_colors";
import { enqueue_command, get_command_queue } from "../03_helpers/dispatch/queue_helpers";
import { rts2_unit_rows } from "../03_helpers/rts2/rts2_unit_rows";
import { rts2_base_rows } from "../03_helpers/rts2/rts2_base_rows";
import {
    point_in_rect,
    rts2_base_table_layout,
    rts2_dock_rect,
    rts2_dock_tabs,
    rts2_global_button_rect,
    rts2_first_panel_rect,
    rts2_global_list_layout,
    rts2_panel_heading_h,
    rts2_resource_list_layout,
    rts2_resource_list_pager,
    type rts2_pager_type,
    rts2_tier_option_rects,
    rts2_tier_select_rect,
    rts2_global_tab_rects,
    rts2_global_needs_rect,
    rts2_global_heatmap_button_rect,
    rts2_worker_detail_rect,
    rts2_family_layout,
    rts2_settings_layout,
    rts2_worker_statistics_rect,
    rts2_worker_tab_of,
    rts2_worker_tab_rects,
    rts2_worker_tabs,
    rts2_worker_trades_rect,
    rts2_trades_copy_button_rect,
    rts2_trades_scope_button_rects,
    rts2_trust_boxes_rect,
    rts2_statistics_content_y,
    rts2_unit_table_for_selection,
    rts2_worker_heatmap_button_rect,
    rts2_worker_extension_rect,
    worker_panels_are_folded,
} from "../03_helpers/rts2/rts2_dock_layout";
import { rts2_family } from "../03_helpers/rts2/rts2_family";
import { rts2_board_layout } from "../03_helpers/rts2/rts2_board_layout";
import { list_filter_of, trade_partner_of, trades_scopes, tier_filter_options, wishlist_resource_ids, world_listed_ids } from "../03_helpers/rts2/rts2_world_board";
import { get_rts2_skill } from "../07_data/skills/skill_catalog";
import { rts2_ledger_layout } from "../03_helpers/rts2/rts2_ledger_layout";
import { rts2_main_view_of } from "../03_helpers/rts2/rts2_view_switch_layout";
import { rts2_save_name_input_value } from "../03_helpers/rts2/sync_rts2_save_name_input";
import { rts2_advance_input_cycles } from "../03_helpers/rts2/sync_rts2_advance_input";
import { current_fast_forward_chunk, start_fast_forward_cycles } from "../03_helpers/sim/fast_forward";
import { copy_trade_history } from "../03_helpers/rts2/copy_trade_history";
import { list_scene_state_ids, sanitize_state_id } from "../16_scenes/scene_state_io";
import { jobs_for } from "../07_data/identities/identity_catalog";
import { local_player_team_id } from "../03_helpers/rts2/rts2_house";
import { sim_config } from "../../sim_config";
import { first_person_is_on } from "../03_helpers/first_person/first_person";

const option_h = 22;

// A click on a pager's back or forward button turns the page, when there is a page that way. True when it was on one.
function click_pager(pager: rts2_pager_type, mx: number, my: number, set_page: (page: number) => void): boolean {
    if (pager.pages <= 1) return false;
    if (point_in_rect(mx, my, pager.prev)) {
        set_page(Math.max(0, pager.page - 1));
        return true;
    }
    if (point_in_rect(mx, my, pager.next)) {
        set_page(Math.min(pager.pages - 1, pager.page + 1));
        return true;
    }
    return false;
}

// Turns the list filter to one good and its parts; a second click on the same good shows every good again.
export function toggle_filter_item(
    dock_state: { tier_filter?: number | null; filter_item_id?: string | null; resource_page?: number },
    resource_id: string | null,
): void {
    const already = resource_id !== null && dock_state.filter_item_id === resource_id;
    dock_state.filter_item_id = already ? null : resource_id;
    if (already) dock_state.tier_filter = null;
    // A new filter shows a new list, so it starts on its first page.
    dock_state.resource_page = 0;
}

export function create_rts2_dock_input_system(canvas: HTMLCanvasElement): system_type {
    // While "advance cycles" runs, the dock answers once per chunk of ticks: the mouse can't move in between,
    // and rebuilding the worker table on every tick cost about a twentieth of the fast-forward.
    let last_chunk: number | null = null;
    return {
        update(manager) {
            const chunk = current_fast_forward_chunk();
            if (chunk !== null && chunk === last_chunk) return;
            last_chunk = chunk;
            const dock_ent = manager.query(["rts2_dock"])[0];
            const inputs = manager.query(["keyboard_input", "player_selection"]);
            if (!dock_ent || inputs.length === 0) return;
            const dock_state = dock_ent.components.rts2_dock!;
            const input = inputs[0].components.keyboard_input!;
            const selection = inputs[0].components.player_selection!;
            const dock = rts2_dock_rect(canvas.width, canvas.height);
            const main_view = rts2_main_view_of(dock_state.main_view);
            // Global: the worker detail panel lists the whole world instead of one worker.
            const global_on = dock_state.tab === "units" && dock_state.global_view === true;
            const rows = rts2_unit_rows(manager);
            const selected_ids = selection.selected_entities ?? [];
            if (main_view === "notebook" || main_view === "board") {
                selection.hud_panel_rect = { x: 0, y: 0, w: canvas.width, h: canvas.height };
            } else {
                // A click on the worker detail or genetic panel stays in the panels and never reaches the map.
                // While Global is on, its panel (the worker detail's place) catches clicks the same way.
                const extension = rts2_worker_extension_rect(dock, dock_state.tab, rows, selected_ids);
                // With a worker picked, her panels reach out to the second panel; Global only uses the first.
                // A folded page (first person) still shows her needs panel, and its clicks belong to it too.
                const folded_page_open =
                    worker_panels_are_folded() && dock_state.tab === "units" && selected_ids.length === 1 && rows.some((row) => row.unit_id === selected_ids[0]);
                const left_edge = global_on ? rts2_global_needs_rect(dock).x : extension || folded_page_open ? rts2_worker_detail_rect(dock).x : dock.x;
                selection.hud_panel_rect = { ...dock, x: left_edge, w: dock.x + dock.w - left_edge };
                const statistics = rts2_worker_statistics_rect(dock, dock_state.tab, rows, selected_ids);
                const trades = rts2_worker_trades_rect(dock, dock_state.tab, rows, selected_ids, rts2_worker_tab_of(dock_state.unit_tab));
                selection.hud_extra_rects = trades && !global_on ? (statistics ? [statistics, trades] : [trades]) : undefined;
            }

            const layout = rts2_unit_table_for_selection(dock, rows, selected_ids, dock_state.unit_page);
            const mx = input.mouse.x;
            const my = input.mouse.y;

            // With one worker selected, Q and E step to the previous and next worker in the list.
            // In first person, E is the hero's action key and Q rests, so neither steps the list.
            const step = first_person_is_on(manager) ? 0 : input.pressed.has("KeyQ") ? -1 : input.pressed.has("KeyE") ? 1 : 0;
            if (step !== 0 && selected_ids.length === 1 && rows.length > 1) {
                const index = rows.findIndex((r) => r.unit_id === selected_ids[0]);
                const commands = get_command_queue(manager);
                if (index >= 0 && commands) {
                    const next = rows[(index + step + rows.length) % rows.length]!;
                    enqueue_command(commands, { action: "select_unit", payload: { ids: [next.unit_id] } });
                    dock_state.menu = null;
                    const cam = manager.query(["camera"])[0]?.components.camera;
                    if (cam) cam.follow_id = next.unit_id;
                    dock_state.ledger_operator_filter = next.unit_id;
                    dock_state.ledger_station_filter = "any";
                    input.pressed.delete("KeyQ");
                    input.pressed.delete("KeyE");
                }
            }

            if (!input.pressed.has("Mouse0")) return;

            if (main_view === "board") {
                const board_layout = rts2_board_layout(canvas.width, canvas.height);
                for (const chip of board_layout.tab_chips) {
                    if (point_in_rect(mx, my, chip.rect)) {
                        dock_state.board_tab = chip.id;
                        input.pressed.delete("Mouse0");
                        return;
                    }
                }
            }
            if (main_view === "notebook") {
                const holder = manager.query(["market_ledger"])[0];
                const resource_ids: string[] = [];
                if (holder?.components.market_ledger) {
                    for (const line of holder.components.market_ledger.operations_ledger) {
                        if (!resource_ids.includes(line.resource_id)) {
                            resource_ids.push(line.resource_id);
                        }
                    }
                }
                const ledger_layout = rts2_ledger_layout(canvas.width, canvas.height, resource_ids);
                for (const chip of ledger_layout.side_chips) {
                    if (point_in_rect(mx, my, chip.rect)) {
                        dock_state.ledger_side_filter = chip.id as "any" | "buy" | "sell";
                        input.pressed.delete("Mouse0");
                        return;
                    }
                }
                for (const chip of ledger_layout.resource_chips) {
                    if (point_in_rect(mx, my, chip.rect)) {
                        dock_state.ledger_resource_filter = chip.id;
                        input.pressed.delete("Mouse0");
                        return;
                    }
                }
            }

            const commands = get_command_queue(manager);
            if (!commands) return;

            if (dock_state.menu) {
                const row_layout = layout.rows.find((r) => r.unit_id === dock_state.menu!.unit_id);
                const unit_team = manager.get(dock_state.menu.unit_id)?.components.team?.id ?? local_player_team_id(manager);
                const base_options = rts2_base_rows(manager, unit_team);
                const menu_unit = rows.find((r) => r.unit_id === dock_state.menu!.unit_id);
                const job_kinds = jobs_for(menu_unit?.identity ?? "soldier");
                const follow_options = rows.filter((r) => r.unit_id !== dock_state.menu!.unit_id);
                let anchor = row_layout?.region_rect;
                let count = base_options.length;
                if (dock_state.menu.kind === "preferred_mana") {
                    anchor = row_layout?.job_rect;
                    count = board_game_mana_colors.length;
                } else if (dock_state.menu.kind === "unit_job") {
                    anchor = row_layout?.job_rect;
                    count = job_kinds.length;
                } else if (dock_state.menu.kind === "followTarget") {
                    anchor = row_layout?.region_rect;
                    count = follow_options.length;
                }
                if (anchor) {
                    const menu_rect = {
                        x: anchor.x,
                        y: anchor.y + anchor.h,
                        w: anchor.w,
                        h: count * option_h + 4,
                    };
                    if (point_in_rect(mx, my, menu_rect)) {
                        const index = Math.floor((my - menu_rect.y - 2) / option_h);
                        if (index >= 0 && index < count) {
                            if (dock_state.menu.kind === "preferred_mana") {
                                enqueue_command(commands, {
                                    action: "set_unit_preferred_mana",
                                    payload: {
                                        unit_id: dock_state.menu.unit_id,
                                        color: board_game_mana_colors[index],
                                    },
                                });
                            } else if (dock_state.menu.kind === "unit_job") {
                                const kind = job_kinds[index];
                                if (kind) {
                                    enqueue_command(commands, {
                                        action: "set_unit_job",
                                        payload: {
                                            unit_id: dock_state.menu.unit_id,
                                            kind,
                                        },
                                    });
                                }
                            } else if (dock_state.menu.kind === "followTarget") {
                                const target = follow_options[index];
                                if (target) {
                                    enqueue_command(commands, {
                                        action: "set_unit_job",
                                        payload: {
                                            unit_id: dock_state.menu.unit_id,
                                            kind: "follow_unit",
                                            target_unit_id: target.unit_id,
                                        },
                                    });
                                }
                            } else {
                                const chosen = base_options[index];
                                if (chosen) {
                                    enqueue_command(commands, {
                                        action: "set_unit_assigned_base",
                                        payload: {
                                            unit_id: dock_state.menu.unit_id,
                                            base_id: chosen.base_id,
                                        },
                                    });
                                }
                            }
                        }
                        dock_state.menu = null;
                        return;
                    }
                }
                dock_state.menu = null;
                if (!point_in_rect(mx, my, dock)) return;
            }

            // The scope buttons on the trades panel: all goods, the picked item, or the item and its parts.
            const scope_trades = rts2_worker_trades_rect(dock, dock_state.tab, rows, selected_ids, rts2_worker_tab_of(dock_state.unit_tab));
            if (scope_trades && selected_ids.length === 1 && main_view === "map" && !global_on) {
                const picked = rts2_trades_scope_button_rects(scope_trades).findIndex((r) => point_in_rect(mx, my, r));
                if (picked >= 0) {
                    dock_state.trades_scope = trades_scopes[picked]!.id;
                    input.pressed.delete("Mouse0");
                    return;
                }
            }

            // The "copy" button on the trades panel: her trade history to the clipboard, every good (the resource filter is
            // ignored, so the balance column always adds up), narrowed to the picked partner like the panel.
            const copy_unit_id = selected_ids.length === 1 ? selected_ids[0] : undefined;
            const copy_trades = rts2_worker_trades_rect(dock, dock_state.tab, rows, selected_ids, rts2_worker_tab_of(dock_state.unit_tab));
            const copy_unit = copy_unit_id === undefined ? undefined : manager.get(copy_unit_id);
            if (copy_trades && copy_unit && main_view === "map" && !global_on && point_in_rect(mx, my, rts2_trades_copy_button_rect(copy_trades))) {
                copy_trade_history(copy_unit, trade_partner_of(dock_state, copy_unit.id));
                input.pressed.delete("Mouse0");
                return;
            }

            // The heatmap toggle on the worker panel, which sits left of the dock.
            const heatmap_unit_id = selected_ids.length === 1 ? selected_ids[0] : undefined;
            const heatmap_row = rows.find((r) => r.unit_id === heatmap_unit_id);
            if (heatmap_row && main_view === "map" && !global_on && point_in_rect(mx, my, rts2_worker_heatmap_button_rect(dock))) {
                dock_state.room_heatmap = dock_state.room_heatmap !== true;
                input.pressed.delete("Mouse0");
                return;
            }

            // The needs, skills and trades tabs under the worker panel's title.
            if (heatmap_row && !global_on) {
                const picked = rts2_worker_tab_rects(dock).findIndex((r) => point_in_rect(mx, my, r));
                if (picked >= 0) {
                    dock_state.unit_tab = rts2_worker_tabs[picked]!.id;
                    input.pressed.delete("Mouse0");
                    return;
                }
            }

            // The tier dropdown over the resource list, on the first panel: with a worker picked or with Global on.
            // While it is open, a click on a choice picks that tier; any other click only closes it.
            const first_panel_open = global_on || (main_view === "map" && rts2_worker_extension_rect(dock, dock_state.tab, rows, selected_ids) !== null);
            if (dock_state.tier_menu_open === true) {
                dock_state.tier_menu_open = false;
                if (first_panel_open) {
                    const options = rts2_tier_option_rects(dock, tier_filter_options.length);
                    const index = options.findIndex((rect) => point_in_rect(mx, my, rect));
                    // A tier from the dropdown shows only that tier, so it clears any picked item.
                    if (index >= 0) {
                        dock_state.tier_filter = tier_filter_options[index]!;
                        dock_state.filter_item_id = null;
                        dock_state.resource_page = 0;
                    }
                }
                input.pressed.delete("Mouse0");
                return;
            }
            if (first_panel_open && point_in_rect(mx, my, rts2_tier_select_rect(dock))) {
                dock_state.tier_menu_open = true;
                input.pressed.delete("Mouse0");
                return;
            }

            // On the Global panel: the goods / crafting switch, and a click on a row picks that good or recipe.
            if (global_on) {
                if (point_in_rect(mx, my, rts2_global_heatmap_button_rect(dock))) {
                    dock_state.global_heatmap = dock_state.global_heatmap !== true;
                    input.pressed.delete("Mouse0");
                    return;
                }
                for (const chip of rts2_global_tab_rects(dock)) {
                    if (!point_in_rect(mx, my, chip.rect)) continue;
                    if (dock_state.global_tab !== chip.id) dock_state.resource_page = 0;
                    dock_state.global_tab = chip.id;
                    input.pressed.delete("Mouse0");
                    return;
                }
                const tab = dock_state.global_tab === "crafting" ? "crafting" : "goods";
                const all_listed = world_listed_ids(manager, tab, dock_state.global_resource_id, list_filter_of(dock_state));
                const pager = rts2_resource_list_pager(dock, all_listed.length, dock_state.resource_page);
                if (click_pager(pager, mx, my, (page) => (dock_state.resource_page = page))) {
                    input.pressed.delete("Mouse0");
                    return;
                }
                const listed = all_listed.slice(pager.start, pager.start + pager.size);
                const list_rows = rts2_global_list_layout(dock, listed.length).rows;
                for (let index = 0; index < list_rows.length; index++) {
                    if (!point_in_rect(mx, my, list_rows[index]!)) continue;
                    // Picking a good (or a recipe, by what it makes) also turns the filter to it and its parts;
                    // picking the one already filtered turns the filter off again.
                    if (tab === "crafting") {
                        dock_state.global_skill_id = listed[index]!;
                        toggle_filter_item(dock_state, get_rts2_skill(listed[index]!)?.recipe.output.resource_id ?? null);
                    } else {
                        dock_state.global_resource_id = listed[index]!;
                        toggle_filter_item(dock_state, listed[index]!);
                    }
                    input.pressed.delete("Mouse0");
                    return;
                }
            }

            // On her wishlist: a click on a row turns the filter to that good and its parts, or off again if it already was.
            const wishlist_panel = !global_on && main_view === "map" ? rts2_worker_extension_rect(dock, dock_state.tab, rows, selected_ids) : null;
            const wishlist_unit = wishlist_panel ? manager.get(selected_ids[0]!) : undefined;
            if (wishlist_panel && wishlist_unit) {
                const all_ids = wishlist_resource_ids(wishlist_unit, list_filter_of(dock_state));
                const pager = rts2_resource_list_pager(dock, all_ids.length, dock_state.resource_page);
                if (click_pager(pager, mx, my, (page) => (dock_state.resource_page = page))) {
                    input.pressed.delete("Mouse0");
                    return;
                }
                const ids = all_ids.slice(pager.start, pager.start + pager.size);
                const x = wishlist_panel.x + 12;
                const list = rts2_resource_list_layout(x, wishlist_panel.y + 16 + rts2_panel_heading_h, wishlist_panel.w - 24, ids.length);
                const index = list.rows.findIndex((rect) => point_in_rect(mx, my, rect));
                if (index >= 0) {
                    toggle_filter_item(dock_state, ids[index]!);
                    input.pressed.delete("Mouse0");
                    return;
                }
            }

            if (!point_in_rect(mx, my, dock)) return;

            // Global swaps the worker detail panel for the whole world, and back.
            if (dock_state.tab === "units" && point_in_rect(mx, my, rts2_global_button_rect(dock))) {
                dock_state.global_view = !global_on;
                input.pressed.delete("Mouse0");
                return;
            }

            // The workers list's pager, in the last row's place when there are more workers than rows.
            if (dock_state.tab === "units" && layout.pager !== null) {
                if (click_pager(layout.pager, mx, my, (page) => (dock_state.unit_page = page))) {
                    input.pressed.delete("Mouse0");
                    return;
                }
            }

            for (const tab_btn of rts2_dock_tabs(dock)) {
                if (point_in_rect(mx, my, tab_btn.rect)) {
                    dock_state.tab = tab_btn.id;
                    dock_state.menu = null;
                    return;
                }
            }

            if (dock_state.tab === "bases") {
                const bases = rts2_base_rows(manager);
                const base_layout = rts2_base_table_layout(dock, bases);
                for (const row of base_layout.rows) {
                    if (!point_in_rect(mx, my, row.rect)) continue;
                    dock_state.selected_base_id = row.base_id;
                    let station_filter: number | "any" = row.base_id;
                    const already_this_station = dock_state.ledger_station_filter === row.base_id;
                    if (already_this_station) {
                        station_filter = "any";
                    }
                    dock_state.ledger_operator_filter = "any";
                    dock_state.ledger_station_filter = station_filter;
                    return;
                }
                return;
            }

            if (dock_state.tab === "settings") {
                const scene_id = window.sn1?.mode?.() ?? "rts2";
                const layout = rts2_settings_layout(dock, list_scene_state_ids(scene_id), sim_config.sim_speed_steps);
                if (point_in_rect(mx, my, layout.pause_button)) {
                    let simulation_is_paused = true;
                    if (sim_config.sim_paused) {
                        simulation_is_paused = false;
                    }
                    sim_config.sim_paused = simulation_is_paused;
                    return;
                }
                for (const btn of layout.speed_buttons) {
                    if (!point_in_rect(mx, my, btn.rect)) continue;
                    sim_config.sim_speed = btn.speed;
                    sim_config.sim_paused = false;
                    return;
                }
                for (const row of layout.tempo_rows) {
                    for (const btn of row.buttons) {
                        if (!point_in_rect(mx, my, btn.rect)) continue;
                        sim_config.rts2[row.id] = btn.value;
                        return;
                    }
                }
                if (point_in_rect(mx, my, layout.advance_button)) {
                    start_fast_forward_cycles(rts2_advance_input_cycles());
                    return;
                }
                if (point_in_rect(mx, my, layout.save_button)) {
                    const name = sanitize_state_id(rts2_save_name_input_value());
                    if (name) window.sn1?.save_scene_state(name);
                    return;
                }
                for (const btn of layout.loads) {
                    if (!point_in_rect(mx, my, btn.rect)) continue;
                    void window.sn1?.reload_scene(btn.state_id);
                    return;
                }
                return;
            }

            if (dock_state.tab === "actions") return;

            // With one worker selected, the trust boxes on another worker's row narrow the trades panel to the two of them.
            // A second click on the same boxes shows every partner again.
            const trade_worker_id = selected_ids.length === 1 && !global_on ? selected_ids[0] : undefined;
            if (trade_worker_id != null) {
                for (const row of layout.rows) {
                    const is_other = row.unit_id !== trade_worker_id;
                    if (!is_other || !point_in_rect(mx, my, rts2_trust_boxes_rect(row.job_rect))) continue;
                    const current = dock_state.trade_partner;
                    const same_pair = current?.worker_id === trade_worker_id && current?.partner_id === row.unit_id;
                    dock_state.trade_partner = same_pair ? null : { worker_id: trade_worker_id, partner_id: row.unit_id };
                    dock_state.menu = null;
                    return;
                }
            }

            for (const row of layout.rows) {
                if (point_in_rect(mx, my, row.name_rect) || point_in_rect(mx, my, row.type_rect)) {
                    // With Global on, a click on a worker closes it and opens her detail, even if she was already picked.
                    const already = selected_ids.length === 1 && selected_ids[0] === row.unit_id && !global_on;
                    dock_state.global_view = false;
                    enqueue_command(commands, {
                        action: "select_unit",
                        payload: { ids: already ? [] : [row.unit_id] },
                    });
                    dock_state.menu = null;
                    const cam = manager.query(["camera"])[0]?.components.camera;
                    if (cam) {
                        cam.follow_id = already ? null : row.unit_id;
                    }
                    let operator_filter: number | "any" = row.unit_id;
                    if (already) {
                        operator_filter = "any";
                    }
                    dock_state.ledger_operator_filter = operator_filter;
                    dock_state.ledger_station_filter = "any";
                    return;
                }
            }

            const selected_id = selected_ids.length === 1 ? selected_ids[0] : undefined;
            if (selected_id != null) {
                const selected_row = rows.find((r) => r.unit_id === selected_id);
                if (selected_row) {
                    // A living parent or child on the statistics panel: select her and follow her, like a click on her row.
                    const selected_unit = manager.get(selected_id);
                    const statistics = rts2_worker_statistics_rect(dock, dock_state.tab, rows, selected_ids);
                    if (selected_unit && statistics) {
                        const family = rts2_family_layout(
                            statistics.x + 12,
                            rts2_statistics_content_y(statistics) + 8,
                            statistics.w - 24,
                            rts2_family(manager, selected_unit),
                        );
                        for (const chip of [...family.lineage, ...family.offspring]) {
                            if (!chip.alive || !point_in_rect(mx, my, chip.rect)) continue;
                            enqueue_command(commands, { action: "select_unit", payload: { ids: [chip.unit_id] } });
                            dock_state.menu = null;
                            const cam = manager.query(["camera"])[0]?.components.camera;
                            if (cam) cam.follow_id = chip.unit_id;
                            dock_state.ledger_operator_filter = chip.unit_id;
                            dock_state.ledger_station_filter = "any";
                            return;
                        }
                    }
                }
            }
        },
    };
}
