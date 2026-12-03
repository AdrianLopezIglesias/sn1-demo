import type { system_type } from "../02_engine/tick_engine";
import type { entity_manager_definition } from "../02_engine/entity_manager";
import type { rts2_season_effects_type, rts2_season_spell_type } from "../01_types/rts2/rts2_season";
import { rts2_clock } from "../03_helpers/rts2/rts2_clock";
import { find_rts2_seasons, is_spell_active } from "../03_helpers/rts2/rts2_seasons";
import { rts2_season_card_rect } from "../03_helpers/rts2/rts2_season_cards_layout";
import { rts2_main_view_of } from "../03_helpers/rts2/rts2_view_switch_layout";
import { rts2_season_list } from "../07_data/seasons/season_catalog";
import { is_missing } from "../03_helpers/sn1/is";
import { gathering_hours_left, gathering_is_on } from "../03_helpers/rts2/rts2_gathering";
import { gathering_every_hours } from "../07_data/identities/gathering";

function effect_part(label: string, mul: number | undefined): string | undefined {
    if (mul === undefined || mul === 1) return undefined;
    if (mul === 0) return `no ${label}`;
    return `${label} ${Math.round(mul * 100)}%`;
}

// "walk 85% · no heat, fun, herb": resources sharing one multiplier are grouped.
function effects_text(effects: rts2_season_effects_type): string {
    const parts = [effect_part("walk", effects.speed_mul), effect_part("refill", effects.spawn_mul)];
    const by_mul = new Map<number, string[]>();
    for (const [resource_id, mul] of Object.entries(effects.spawn_mul_by_resource ?? {})) {
        if (mul === undefined) continue;
        by_mul.set(mul, [...(by_mul.get(mul) ?? []), resource_id]);
    }
    for (const [mul, ids] of by_mul) {
        parts.push(effect_part(ids.join(", "), mul));
    }
    const shown = parts.filter((p): p is string => p !== undefined);
    return shown.length > 0 ? shown.join(" · ") : "no effect";
}

function status_text(spell: rts2_season_spell_type | undefined, cycle: number): string {
    if (!spell) return "—";
    if (is_spell_active(spell, cycle)) {
        const left = spell.ends_cycle - cycle;
        return left === 1 ? "1 day left" : `${left} days left`;
    }
    const until = spell.starts_cycle - cycle;
    return until === 1 ? "in 1 day" : `in ${until} days`;
}

function capitalize(s: string): string {
    return s.charAt(0).toUpperCase() + s.slice(1);
}

// A column of cards on the top-left of the map: one per season, lit while it is active.
export class draw_rts2_season_cards_system_definition implements system_type {
    constructor(private ctx: CanvasRenderingContext2D) {}

    update(manager: entity_manager_definition, _rng: unknown, tick: number): void {
        const dock = manager.query(["rts2_dock"])[0]?.components.rts2_dock;
        if (is_missing(dock)) return;
        if (rts2_main_view_of(dock.main_view) !== "map") return;

        const cycle = rts2_clock(tick).cycle;
        const spells = find_rts2_seasons(manager)?.spells ?? [];
        const ctx = this.ctx;

        ctx.save();
        rts2_season_list.forEach((def, index) => {
            const spell = spells.find((s) => s.id === def.id);
            const active = spell !== undefined && is_spell_active(spell, cycle);
            const { x, y, w, h } = rts2_season_card_rect(index);

            ctx.fillStyle = active ? "rgba(40, 30, 18, 0.95)" : "rgba(12, 10, 9, 0.92)";
            ctx.fillRect(x, y, w, h);
            ctx.strokeStyle = active ? "#c8b090" : "#4a3e32";
            ctx.lineWidth = 1;
            ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);

            ctx.textBaseline = "middle";
            ctx.textAlign = "left";
            ctx.fillStyle = active ? "#f0e6d4" : "#b8a894";
            ctx.font = "700 13px sans-serif";
            ctx.fillText(capitalize(def.id), x + 8, y + 14);

            ctx.textAlign = "right";
            ctx.fillStyle = active ? "#e8c890" : "#9a8a78";
            ctx.font = "10px sans-serif";
            ctx.fillText(active ? "now" : "off", x + w - 8, y + 14);

            ctx.textAlign = "left";
            ctx.fillStyle = "#9a8a78";
            ctx.fillText(status_text(spell, cycle), x + 8, y + 30);

            ctx.fillStyle = active ? "#f0e6d4" : "#7a6c5c";
            ctx.font = "11px sans-serif";
            ctx.fillText(active ? effects_text(def.effects) : `when on: ${effects_text(def.effects)}`, x + 8, y + 44);
        });
        this.draw_gathering_card(rts2_season_card_rect(rts2_season_list.length), tick);
        ctx.restore();
    }

    // The gathering's card, under the seasons: when the next one starts, or how long the one on now lasts.
    // Lit while it is on (walking there included), the only time workers trade.
    private draw_gathering_card(rect: { x: number; y: number; w: number; h: number }, tick: number): void {
        const ctx = this.ctx;
        const { x, y, w, h } = rect;
        const active = gathering_is_on(tick);
        ctx.fillStyle = active ? "rgba(40, 30, 18, 0.95)" : "rgba(12, 10, 9, 0.92)";
        ctx.fillRect(x, y, w, h);
        ctx.strokeStyle = active ? "#c8b090" : "#4a3e32";
        ctx.lineWidth = 1;
        ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
        ctx.textBaseline = "middle";
        ctx.textAlign = "left";
        ctx.fillStyle = active ? "#f0e6d4" : "#b8a894";
        ctx.font = "700 13px sans-serif";
        ctx.fillText("Gathering", x + 8, y + 14);
        ctx.textAlign = "right";
        ctx.fillStyle = active ? "#e8c890" : "#9a8a78";
        ctx.font = "10px sans-serif";
        ctx.fillText(active ? "now" : "off", x + w - 8, y + 14);
        ctx.textAlign = "left";
        ctx.fillStyle = "#9a8a78";
        const left = hours_and_minutes(gathering_hours_left(tick));
        ctx.fillText(active ? `${left} left` : `in ${left}`, x + 8, y + 30);
        ctx.fillStyle = active ? "#f0e6d4" : "#7a6c5c";
        ctx.font = "11px sans-serif";
        ctx.fillText(`every ${gathering_every_hours} hours · the only time workers trade`, x + 8, y + 44);
    }
}

// "2h 15m", "45m": a short time on the gathering card.
function hours_and_minutes(hours: number): string {
    const minutes = Math.max(0, Math.ceil(hours * 60));
    const h = Math.floor(minutes / 60);
    const m = minutes % 60;
    return h > 0 ? `${h}h ${m}m` : `${m}m`;
}
