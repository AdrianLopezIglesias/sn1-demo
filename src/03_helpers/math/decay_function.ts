export function decay_function(x: number, y_min: number, y_max: number, x_at90_percent: number): number {
    const k = Math.log(10) / x_at90_percent;
    const remaining_gap = y_max - y_min;
    const decay_factor = Math.exp(-k * x);

    return y_min + remaining_gap * decay_factor;
}
