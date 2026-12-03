import type { system_type } from "../02_engine/tick_engine";
import { is_view_interactable, pick_interactable_view_at } from "../03_helpers/view/view_helpers";

function point_in_rect(px: number, py: number, x: number, y: number, w: number, h: number): boolean {
    return px >= x && px <= x + w && py >= y && py <= y + h;
}

function is_over_button(manager: Parameters<system_type["update"]>[0], view_id: number, mx: number, my: number): boolean {
    for (const btn of manager.query(["location", "size", "button", "view_membership"])) {
        if (btn.components.view_membership!.view_id !== view_id) continue;
        const loc = btn.components.location!;
        const size = btn.components.size!;
        if (point_in_rect(mx, my, loc.x.value, loc.y.value, size.width, size.height)) {
            return true;
        }
    }
    return false;
}

function move_view_and_members(manager: Parameters<system_type["update"]>[0], view_id: number, dx: number, dy: number): void {
    const view_ent = manager.get(view_id);
    if (!view_ent?.components.view) return;
    const v = view_ent.components.view;
    v.x += dx;
    v.y += dy;

    for (const e of manager.query(["view_membership"])) {
        if (e.components.view_membership!.view_id !== view_id) continue;

        const loc = e.components.location;
        if (loc) {
            loc.x.set(loc.x.value + dx);
            loc.y.set(loc.y.value + dy);
        }

        const rep = e.components.representation;
        if (rep) {
            rep.x += dx;
            rep.y += dy;
        }
    }
}

/** Drag draggable, interactable views by their title bar (or body if drag_bar_height is 0). */
export const view_drag_system: system_type = {
    update(manager) {
        const inputs = manager.query(["keyboard_input"]);
        if (inputs.length === 0) return;
        const input = inputs[0].components.keyboard_input!;
        const mx = input.mouse.x;
        const my = input.mouse.y;

        // End any drags on release.
        if (input.released.has("Mouse0") || !input.held.has("Mouse0")) {
            for (const e of manager.query(["view"])) {
                const v = e.components.view!;
                if (v.is_dragging) {
                    v.is_dragging = false;
                }
            }
        }

        // Continue active drag (highest priority grab wins if multiple somehow).
        for (const e of manager.query(["view"])) {
            const v = e.components.view!;
            if (!v.is_dragging) continue;
            if (!is_view_interactable(v)) {
                v.is_dragging = false;
                continue;
            }
            const dx = mx - v.drag_grab_x;
            const dy = my - v.drag_grab_y;
            if (dx !== 0 || dy !== 0) {
                move_view_and_members(manager, e.id, dx, dy);
                v.drag_grab_x = mx;
                v.drag_grab_y = my;
            }
            return;
        }

        if (!input.pressed.has("Mouse0")) return;

        const top = pick_interactable_view_at(manager, mx, my);
        if (!top) return;
        const v = top.components.view!;
        if (!v.draggable) return;
        if (is_over_button(manager, top.id, mx, my)) return;

        const in_bar = v.drag_bar_height <= 0 ? true : point_in_rect(mx, my, v.x, v.y, v.width, v.drag_bar_height);
        if (!in_bar) return;

        v.is_dragging = true;
        v.drag_grab_x = mx;
        v.drag_grab_y = my;
    },
};
