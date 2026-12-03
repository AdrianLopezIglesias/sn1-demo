export type button_component_type = {
    action: string;
    payload?: Record<string, unknown>;
    type: "toggle" | "one-time";
    state: "default" | "active" | "disabled";
    cooldown_ticks: number;
    timer_ticks: number;
    text?: string;
    background?: string;
    icon_asset_id?: string;
};
