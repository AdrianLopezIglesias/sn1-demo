import { is } from "./is";
import { not } from "./not";

export const integer_scale_min = 1;
export const integer_scale_max = 256;

export type integer_scale_type = {
    min: number;
    max: number;
    value: number;
};

function value_fits_the_scale(value: number): boolean {
    const value_is_below_min = is(value, "lower_than", integer_scale_min);
    if (value_is_below_min) {
        return false;
    }
    const value_is_above_max = is(value, "larger_than", integer_scale_max);
    if (value_is_above_max) {
        return false;
    }
    const value_is_integer = is(value % 1, "equal_to", 0);
    if (not(value_is_integer)) {
        return false;
    }
    return true;
}

function read(value: number): integer_scale_type | "none" {
    const value_does_not_fit = not(value_fits_the_scale(value));
    if (value_does_not_fit) {
        return "none";
    }
    return {
        min: integer_scale_min,
        max: integer_scale_max,
        value,
    };
}

function run(scale: integer_scale_type, next_value: number): integer_scale_type | "none" {
    const next_scale = read(next_value);
    if (next_scale === "none") {
        return "none";
    }
    scale.value = next_scale.value;
    return scale;
}

export const integer_scale = {
    min: integer_scale_min,
    max: integer_scale_max,
    read,
    run,
};
