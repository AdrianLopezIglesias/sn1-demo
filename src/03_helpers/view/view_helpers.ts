import type { entity_manager_definition } from "../../02_engine/entity_manager";
import type { entity_type } from "../../01_types/entity";
import type { view_component_type } from "../../01_types/components/view_component";

export function is_view_interactable(view: view_component_type): boolean {
    return view.displaying && view.active;
}

export function find_view_by_name(manager: entity_manager_definition, name: string): entity_type | undefined {
    return manager.query(["view"]).find((e) => e.components.view!.name === name);
}

export function get_displaying_views_sorted(manager: entity_manager_definition): entity_type[] {
    return manager
        .query(["view"])
        .filter((e) => e.components.view!.displaying)
        .sort((a, b) => a.components.view!.zIndex - b.components.view!.zIndex);
}

/** Top-most displaying+active view under canvas point, or undefined. */
export function pick_interactable_view_at(manager: entity_manager_definition, canvas_x: number, canvas_y: number): entity_type | undefined {
    const views = manager
        .query(["view"])
        .filter((e) => is_view_interactable(e.components.view!))
        .sort((a, b) => b.components.view!.zIndex - a.components.view!.zIndex);

    for (const e of views) {
        const v = e.components.view!;
        if (canvas_x >= v.x && canvas_x <= v.x + v.width && canvas_y >= v.y && canvas_y <= v.y + v.height) {
            return e;
        }
    }
    return undefined;
}

export function is_entity_view_interactable(manager: entity_manager_definition, entity: entity_type): boolean {
    const membership = entity.components.view_membership;
    if (!membership) {
        // No membership: treat as main/world interactable only if main is interactable
        // or if no views exist yet.
        const views = manager.query(["view"]);
        if (views.length === 0) return true;
        const main = find_view_by_name(manager, "main");
        if (!main) return true;
        return is_view_interactable(main.components.view!);
    }

    const view_ent = manager.get(membership.view_id);
    if (!view_ent?.components.view) return false;
    return is_view_interactable(view_ent.components.view);
}

export function is_entity_view_displaying(manager: entity_manager_definition, entity: entity_type): boolean {
    const membership = entity.components.view_membership;
    if (!membership) {
        const main = find_view_by_name(manager, "main");
        if (!main) return true;
        return main.components.view!.displaying;
    }
    const view_ent = manager.get(membership.view_id);
    if (!view_ent?.components.view) return false;
    return view_ent.components.view.displaying;
}

/** Hide view and force inactive. */
export function hide_view(view: view_component_type): void {
    view.displaying = false;
    view.active = false;
}

/** Show view; active defaults true. */
export function show_view(view: view_component_type, active: boolean = true): void {
    view.displaying = true;
    view.active = active;
}
