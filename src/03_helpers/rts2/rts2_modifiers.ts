import { rts2_tempo } from "./rts2_tempo";
import type { entity_type } from "../../01_types/entity";
import type { rts2_modifier_instance_type, rts2_modifier_type_id_type } from "../../01_types/rts2/rts2_modifier";
import { get_rts2_modifier } from "../../07_data/modifiers/modifier_catalog";
import { rts2_hours_to_ticks } from "./rts2_clock";

export function modifier_until_tick(modifier: rts2_modifier_instance_type): number {
    return modifier.modified_at + rts2_hours_to_ticks(modifier.modifier_duration);
}

export function is_modifier_expired(modifier: rts2_modifier_instance_type, tick: number): boolean {
    return tick >= modifier_until_tick(modifier);
}

export function live_modifiers(unit: entity_type, tick: number): rts2_modifier_instance_type[] {
    const bag = unit.components.has_modifiers;
    if (!bag) return [];
    return bag.modifiers.filter((m) => !is_modifier_expired(m, tick));
}

export function expire_modifiers(unit: entity_type, tick: number): void {
    const bag = unit.components.has_modifiers;
    if (!bag) return;
    bag.modifiers = bag.modifiers.filter((m) => !is_modifier_expired(m, tick));
}

export function apply_modifier(unit: entity_type, type: rts2_modifier_type_id_type, tick: number): boolean {
    const def = get_rts2_modifier(type);
    if (!def) return false;
    if (!unit.components.has_modifiers) {
        unit.components.has_modifiers = { modifiers: [] };
    }
    const list = unit.components.has_modifiers.modifiers;
    const existing = list.find((m) => m.type === type);
    if (existing) {
        existing.description = def.description;
        existing.modified_at = tick;
        existing.modifier_duration = def.modifier_duration;
        return true;
    }
    list.push({
        type: def.type,
        description: def.description,
        modified_at: tick,
        modifier_duration: def.modifier_duration,
    });
    return true;
}

// Her body's speed, times her live modifiers, times the Settings tab's movement speed for rts2 workers.
export function effective_speed(unit: entity_type, tick: number): number {
    const base = unit.components.speed?.value ?? 2;
    let mul = unit.components.rts2_duty ? rts2_tempo("base_ms_multiplier") : 1;
    for (const modifier of live_modifiers(unit, tick)) {
        const speed_mul = get_rts2_modifier(modifier.type)?.effects.speed_mul;
        if (speed_mul) mul *= speed_mul;
    }
    return base * mul;
}
