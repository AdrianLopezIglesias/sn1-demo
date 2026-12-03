export class value_definition<T = unknown> {
    constructor(private inner: T) {}

    known(): NonNullable<T> {
        return this.inner as NonNullable<T>;
    }

    is_undefined(): boolean {
        const inner_is_undefined = this.inner === undefined;
        return inner_is_undefined;
    }

    is_null(): boolean {
        const inner_is_null = this.inner === null;
        return inner_is_null;
    }

    is_false(): boolean {
        const inner_is_false = this.inner === false;
        return inner_is_false;
    }

    is_true(): boolean {
        const inner_is_true = this.inner === true;
        return inner_is_true;
    }

    equal_to(other: unknown): boolean {
        const inner_equals_other = this.inner === other;
        return inner_equals_other;
    }

    greater_than(other: number): boolean {
        const inner = this.inner;
        const inner_is_not_number = typeof inner !== "number";
        if (inner_is_not_number) {
            return false;
        }
        const inner_is_greater = inner > other;
        return inner_is_greater;
    }

    greater_or_equal_than(other: number): boolean {
        const inner = this.inner;
        const inner_is_not_number = typeof inner !== "number";
        if (inner_is_not_number) {
            return false;
        }
        const inner_is_greater_or_equal = inner >= other;
        return inner_is_greater_or_equal;
    }

    lower_than(other: number): boolean {
        const inner = this.inner;
        const inner_is_not_number = typeof inner !== "number";
        if (inner_is_not_number) {
            return false;
        }
        const inner_is_lower = inner < other;
        return inner_is_lower;
    }

    lower_or_equal_than(other: number): boolean {
        const inner = this.inner;
        const inner_is_not_number = typeof inner !== "number";
        if (inner_is_not_number) {
            return false;
        }
        const inner_is_lower_or_equal = inner <= other;
        return inner_is_lower_or_equal;
    }

    property(key: string): value_definition<unknown> {
        const inner = this.inner;
        const parent_is_missing = inner === undefined || inner === null;
        if (parent_is_missing) {
            return value(undefined);
        }
        const parent_is_not_object = typeof inner !== "object";
        if (parent_is_not_object) {
            return value(undefined);
        }
        const record = inner as Record<string, unknown>;
        return value(record[key]);
    }

    property_or_zero(key: string): value_definition<number | undefined> {
        const field = this.property(key);
        const parent_or_field_is_missing = field.is_undefined();
        const parent_is_missing = this.inner === undefined || this.inner === null;
        if (parent_is_missing) {
            return value(undefined);
        }
        if (parent_or_field_is_missing) {
            return value(0);
        }
        const inner = field.known();
        const inner_is_not_number = typeof inner !== "number";
        if (inner_is_not_number) {
            return value(0);
        }
        return value(inner);
    }
}

export function value<T>(inner: T): value_definition<T> {
    return new value_definition(inner);
}
