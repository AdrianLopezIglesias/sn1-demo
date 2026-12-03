import type { entity_type } from "../01_types/entity";

export const with_rts2_dock =
    () =>
    (e: entity_type): entity_type => {
        e.components.rts2_dock = {
            menu: null,
            tab: "units",
            unit_tab: "needs",
            selected_base_id: null,
            focus_id: null,
            researched_techs: [],
            main_view: "map",
            board_tab: "resources",
            ledger_side_filter: "any",
            ledger_resource_filter: "any",
            ledger_operator_filter: "any",
            ledger_station_filter: "any",
            room_heatmap: false,
        };
        return e;
    };
