import { type system_type } from "../02_engine/tick_engine";

const max_selection_limit = 50;

export const selection_input_system: system_type = {
    update(manager) {
        const inputs = manager.query(["keyboard_input", "player_selection", "player"]);
        const queues = manager.query(["command_queue"]);
        if (!inputs.length || !queues.length) return;

        const input = inputs[0].components.keyboard_input!;
        const selection = inputs[0].components.player_selection!;
        const local_team = inputs[0].components.player!.team_id;
        const queue = queues[0].components.command_queue!;

        const just_pressed = input.pressed.has("Mouse0");
        const is_held = input.held.has("Mouse0");
        const just_released = input.released.has("Mouse0");

        // 1. Start Drag or Handle HUD Click
        if (just_pressed) {
            let clicked_hud = false;

            const mx = input.mouse.x;
            const my = input.mouse.y;
            for (const r of selection.hud_extra_rects ?? []) {
                if (mx >= r.x && mx <= r.x + r.w && my >= r.y && my <= r.y + r.h) clicked_hud = true;
            }
            if (selection.hud_panel_rect) {
                const { x, y, w, h } = selection.hud_panel_rect;
                if (input.mouse.x >= x && input.mouse.x <= x + w && input.mouse.y >= y && input.mouse.y <= y + h) {
                    clicked_hud = true;

                    if (selection.hud_boxes) {
                        for (const box of selection.hud_boxes) {
                            const bx = box.rect.x,
                                by = box.rect.y,
                                bw = box.rect.w,
                                bh = box.rect.h;
                            if (input.mouse.x >= bx && input.mouse.x <= bx + bw && input.mouse.y >= by && input.mouse.y <= by + bh) {
                                const is_shift = input.held.has("ShiftLeft") || input.held.has("ShiftRight");
                                if (is_shift) {
                                    const clicked_unit = manager.query(["team"]).find((e) => e.id === box.id);
                                    if (clicked_unit) {
                                        const type_id = clicked_unit.components.team!.unit_id;
                                        const same_type_ids = selection.selected_entities.filter((sid) => {
                                            const u = manager.query(["team"]).find((e) => e.id === sid);
                                            return u && u.components.team!.unit_id === type_id;
                                        });
                                        queue.commands.push({ action: "select_unit", payload: { ids: same_type_ids } });
                                    }
                                } else {
                                    queue.commands.push({ action: "select_unit", payload: { ids: [box.id] } });
                                }
                                break;
                            }
                        }
                    }
                }
            }

            if (!clicked_hud) {
                selection.selection_box = {
                    active: true,
                    start_x: input.world_mouse.x,
                    start_y: input.world_mouse.y,
                    current_x: input.world_mouse.x,
                    current_y: input.world_mouse.y,
                };
            }
        }

        // 2. Update Drag
        if (is_held && selection.selection_box?.active) {
            selection.selection_box.current_x = input.world_mouse.x;
            selection.selection_box.current_y = input.world_mouse.y;
        }

        // 3. Resolve Selection
        if (just_released && selection.selection_box?.active) {
            selection.selection_box.active = false;

            const start_x = selection.selection_box.start_x;
            const start_y = selection.selection_box.start_y;
            const end_x = input.world_mouse.x;
            const end_y = input.world_mouse.y;

            const min_x = Math.min(start_x, end_x);
            const max_x = Math.max(start_x, end_x);
            const min_y = Math.min(start_y, end_y);
            const max_y = Math.max(start_y, end_y);

            // If the area is tiny, treat it as a single click
            const is_click = max_x - min_x < 5 && max_y - min_y < 5;

            const clickables = manager.query(["location", "selectionable"]);
            let selected_ids: number[] = [];

            if (is_click) {
                for (let i = clickables.length - 1; i >= 0; i--) {
                    const unit = clickables[i];
                    const loc = unit.components.location!;
                    const col = unit.components.collision;
                    if (!col) {
                        const dx = input.world_mouse.x - loc.x.value;
                        const dy = input.world_mouse.y - loc.y.value;
                        if (Math.sqrt(dx * dx + dy * dy) <= 40) {
                            selected_ids.push(unit.id);
                            break;
                        }
                        continue;
                    }
                    if (col.shape === "circle") {
                        const c_x = loc.x.value + col.radius;
                        const c_y = loc.y.value + col.radius;
                        const dx = input.world_mouse.x - c_x;
                        const dy = input.world_mouse.y - c_y;
                        if (Math.sqrt(dx * dx + dy * dy) <= col.radius * 3) {
                            selected_ids.push(unit.id);
                            break;
                        }
                    } else if (col.shape === "rectangle") {
                        const rect_start_x = loc.x.value - col.width;
                        const rect_start_y = loc.y.value - col.height;
                        const in_x = input.world_mouse.x >= rect_start_x && input.world_mouse.x <= rect_start_x + col.width * 3;
                        const in_y = input.world_mouse.y >= rect_start_y && input.world_mouse.y <= rect_start_y + col.height * 3;
                        if (in_x && in_y) {
                            selected_ids.push(unit.id);
                            break;
                        }
                    }
                }
            } else {
                for (const unit of clickables) {
                    if (selected_ids.length >= max_selection_limit) break;
                    if (unit.components.controllable) continue;
                    if (unit.components.rts2_mana_generator) continue;
                    if (unit.components.team?.id !== local_team) continue;

                    const loc = unit.components.location!;
                    const col = unit.components.collision;
                    let unit_x = loc.x.value;
                    let unit_y = loc.y.value;
                    if (col?.shape === "circle") {
                        unit_x += col.radius;
                        unit_y += col.radius;
                    } else if (col?.shape === "rectangle") {
                        unit_x += col.width / 2;
                        unit_y += col.height / 2;
                    }

                    if (unit_x >= min_x && unit_x <= max_x && unit_y >= min_y && unit_y <= max_y) {
                        selected_ids.push(unit.id);
                    }
                }
            }

            if (selected_ids.length > 0) {
                queue.commands.push({ action: "select_unit", payload: { ids: selected_ids } });
            } else {
                queue.commands.push({ action: "clear_selection" });
            }
        }
    },
};
