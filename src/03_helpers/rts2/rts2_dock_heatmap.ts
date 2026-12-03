import type { rts2_dock_component_type } from "../../01_types/components/rts2_dock_component";

// The global heatmap shows while Global is open on the units tab, its toggle is on, and the map is the main view.
// It wins over a worker's own heatmap and fog.
export function global_heatmap_is_on(dock: rts2_dock_component_type): boolean {
    return dock.tab === "units" && dock.global_view === true && dock.global_heatmap === true && dock.main_view === "map";
}
