import { clamp } from "../math/clamp";

export type number_type = "integer" | "two_decimal" | "any";
export class numeric_range_definition<Min extends number, Max extends number, Kind extends number_type> {
    #value: number;
    readonly #min: Min;
    readonly #max: Max;
    readonly #number_type: number_type;

    constructor(value: number, min: Min, max: Max, number_type: number_type) {
        this.#min = min;
        this.#max = max;
        this.#number_type = number_type;
        this.#value = this.apply_constrains(value);
    }

    get value() {
        return this.#value;
    }

    set(new_value: number) {
        this.#value = this.apply_constrains(new_value);
    }

    private apply_constrains(val: number): number {
        const clamped = clamp(val, this.#min, this.#max);
        if (this.#number_type == "integer") {
            return Math.floor(clamped);
        }
        if (this.#number_type == "two_decimal") {
            return Math.round(clamped * 100) / 100;
        }
        return clamped;
    }
}
