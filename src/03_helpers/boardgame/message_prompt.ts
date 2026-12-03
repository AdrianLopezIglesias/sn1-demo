import type { entity_manager_definition } from "../../02_engine/entity_manager";
import { spawn_float_text } from "../../08_spwaners/spawn_float_text";
import { cinema_stage_center } from "../dispatch/cinema_stage";
import { find_view_by_name } from "../view/view_helpers";

export const message_prompt_ms = 1000;
export const message_prompt_color = "#ffe566";
export const message_prompt_size = 44;
export const message_hit_color = "#ff6b6b";
export const message_heal_color = "#7CFFB2";

export type message_prompt_kind_type = "banner" | "hit" | "heal";

export type spawn_message_prompt_opts_type = {
    tick: number;
    text: string;
    kind?: message_prompt_kind_type;
    x?: number;
    y?: number;
    color?: string;
    duration_ms?: number;
    delay_ms?: number;
};

export function spawn_message_prompt(manager: entity_manager_definition, opts: spawn_message_prompt_opts_type) {
    const kind = opts.kind ?? "banner";
    const stage = cinema_stage_center(manager);
    const view = find_view_by_name(manager, "main")?.components.view ?? find_view_by_name(manager, "map")?.components.view;
    const duration_ms = opts.duration_ms ?? message_prompt_ms;
    const is_hit = kind === "hit";
    const is_heal = kind === "heal";
    const banner_y = view ? view.y + view.height * 0.16 : stage.y - 220;
    return spawn_float_text(manager, {
        x: opts.x ?? stage.x,
        y: opts.y ?? banner_y,
        tick: opts.tick,
        text: opts.text,
        color: opts.color ?? (is_hit ? message_hit_color : is_heal ? message_heal_color : message_prompt_color),
        font_size: is_hit || is_heal ? 36 : message_prompt_size,
        duration_ms,
        delay_ms: opts.delay_ms,
        fade_in_ms: is_hit || is_heal ? 40 : 80,
        fade_out_ms: is_hit || is_heal ? 180 : 220,
        rise_ms: duration_ms,
        rise_distance: is_hit ? 28 : 28,
        overlay: true,
    });
}
