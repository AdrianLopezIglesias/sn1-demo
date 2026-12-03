import { get_property } from "./get_property";

export type relation_type =
    | "equal_to"
    | "different_than"
    | "lower_than"
    | "not_lower_than"
    | "lower_or_equal_than"
    | "not_lower_or_equal_than"
    | "larger_than"
    | "not_larger_than"
    | "larger_or_equal_than"
    | "not_larger_or_equal_than";

export function is(left: unknown, relation: relation_type, right: unknown): boolean {
    const left_is_missing = left === undefined || left === null;
    if (left_is_missing) {
        return false;
    }
    const relation_is_equal_to = relation === "equal_to";
    if (relation_is_equal_to) {
        const left_equals_right = left === right;
        return left_equals_right;
    }
    const relation_is_different = relation === "different_than";
    if (relation_is_different) {
        const left_differs_from_right = left !== right;
        return left_differs_from_right;
    }
    if (typeof left !== "number") {
        return false;
    }
    if (typeof right !== "number") {
        return false;
    }
    const relation_is_lower_than = relation === "lower_than";
    if (relation_is_lower_than) {
        const left_is_lower = left < right;
        return left_is_lower;
    }
    const relation_is_not_lower_than = relation === "not_lower_than";
    if (relation_is_not_lower_than) {
        const left_is_not_lower = left >= right;
        return left_is_not_lower;
    }
    const relation_is_lower_or_equal_than = relation === "lower_or_equal_than";
    if (relation_is_lower_or_equal_than) {
        const left_is_lower_or_equal = left <= right;
        return left_is_lower_or_equal;
    }
    const relation_is_not_lower_or_equal_than = relation === "not_lower_or_equal_than";
    if (relation_is_not_lower_or_equal_than) {
        const left_is_not_lower_or_equal = left > right;
        return left_is_not_lower_or_equal;
    }
    const relation_is_larger_than = relation === "larger_than";
    if (relation_is_larger_than) {
        const left_is_larger = left > right;
        return left_is_larger;
    }
    const relation_is_not_larger_than = relation === "not_larger_than";
    if (relation_is_not_larger_than) {
        const left_is_not_larger = left <= right;
        return left_is_not_larger;
    }
    const relation_is_larger_or_equal_than = relation === "larger_or_equal_than";
    if (relation_is_larger_or_equal_than) {
        const left_is_larger_or_equal = left >= right;
        return left_is_larger_or_equal;
    }
    const relation_is_not_larger_or_equal_than = relation === "not_larger_or_equal_than";
    if (relation_is_not_larger_or_equal_than) {
        const left_is_not_larger_or_equal = left < right;
        return left_is_not_larger_or_equal;
    }
    return false;
}

export function is_undefined(x: unknown): x is undefined {
    const x_is_undefined = x === undefined;
    return x_is_undefined;
}

export function is_missing(val: unknown): val is null | undefined;
export function is_missing(val: unknown, path: string): boolean;
export function is_missing(val: unknown, path?: string): boolean {
    if (path === undefined) {
        const val_is_undefined = val === undefined;
        const val_is_null = val === null;
        const val_is_missing = val_is_undefined || val_is_null;
        return val_is_missing;
    }
    const found = get_property(val, path);
    const found_is_undefined = found === undefined;
    const found_is_null = found === null;
    const found_is_missing = found_is_undefined || found_is_null;
    return found_is_missing;
}

export function is_defined<T>(val: T): val is NonNullable<T>;
export function is_defined(val: unknown, path: string): boolean;
export function is_defined(val: unknown, path?: string): boolean {
    if (path === undefined) {
        const val_is_missing = is_missing(val);
        return val_is_missing === false;
    }
    const path_is_missing = is_missing(val, path);
    return path_is_missing === false;
}

export function is_null(x: unknown): x is null {
    const x_is_null = x === null;
    return x_is_null;
}

export function is_boolean(x: unknown, expected: boolean): boolean {
    const x_is_true = x === true;
    const x_is_false = x === false;
    const x_is_boolean = x_is_true || x_is_false;
    if (x_is_boolean === false) {
        return false;
    }
    const x_is_expected = x === expected;
    return x_is_expected;
}

export function is_number(x: unknown): x is number {
    const x_is_number = typeof x === "number";
    return x_is_number;
}

export function is_string(x: unknown): x is string {
    const x_is_string = typeof x === "string";
    return x_is_string;
}

export function is_array(x: unknown): x is unknown[] {
    const x_is_array = Array.isArray(x);
    return x_is_array;
}

export function is_object(x: unknown): x is Record<string, unknown> {
    const x_is_missing = x === undefined || x === null;
    if (x_is_missing) {
        return false;
    }
    const x_is_array = Array.isArray(x);
    if (x_is_array) {
        return false;
    }
    const x_is_object = typeof x === "object";
    return x_is_object;
}
