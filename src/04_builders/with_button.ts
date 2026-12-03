import { type entity_type } from "../01_types/entity";

export const with_button =
    (
        width: number,
        height: number,
        action: string,
        type: "toggle" | "one-time" = "one-time",
        cooldown_ticks: number = 6,
        payload?: Record<string, unknown>,
        text?: string,
        background?: string,
        icon_asset_id?: string,
    ) =>
    (e: entity_type): entity_type => {
        e.components.size = { width, height };
        e.components.button = {
            action,
            type,
            state: "default",
            cooldown_ticks,
            timer_ticks: 0,
            payload,
            text,
            background,
            icon_asset_id,
        };
        return e;
    };
