export type view_component_type = {
    name: string;
    x: number;
    y: number;
    width: number;
    height: number;
    displaying: boolean;
    active: boolean;
    zIndex: number;
    /** When true, draw fill/border chrome for this view rect. */
    draw_chrome: boolean;
    background: string;
    border: string;
    /** Allow pointer drag to move the view (and its members). */
    draggable: boolean;
    /** Top strip height used as drag handle; 0 = drag from anywhere not on a button. */
    drag_bar_height: number;
    /** Runtime drag state */
    is_dragging: boolean;
    drag_grab_x: number;
    drag_grab_y: number;
};
