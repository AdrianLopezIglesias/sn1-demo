// src/03_helpers/math/evaluate_curve.ts
export type curve_step_type = { up_to: number; value: number };

export function evaluate_curve(input: number, steps: curve_step_type[], fallback: number): number {
    for (const step of steps) {
        if (input < step.up_to) return step.value;
    }
    return fallback;
}
