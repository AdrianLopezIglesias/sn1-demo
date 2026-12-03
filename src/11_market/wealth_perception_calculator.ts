import { is } from "../03_helpers/sn1/is";

export const perceived_current_weight = 3;
export const perceived_peak_weight = 7;
export const perceived_weight_total = 10;

function read(current: number, historical_peak: number): number {
    let peak = historical_peak;
    const current_is_higher = is(current, "larger_than", historical_peak);
    if (current_is_higher) {
        peak = current;
    }
    const weighted = current * perceived_current_weight + peak * perceived_peak_weight;
    return weighted / perceived_weight_total;
}

export const wealth_perception_calculator = {
    read,
};
