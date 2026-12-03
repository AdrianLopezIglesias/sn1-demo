import { is } from "../../sn1/is"
import type { numeric_range_config_type, numeric_range_rules_type, numeric_range_type, rounding_rule_type } from "./types"


function round_value(value: number, rule: rounding_rule_type): number {
  const rounding_is_keep = is(rule, "equal_to", "keep")
  if (rounding_is_keep) {
    return value
  }
  const rule_parts = rule.split(":")
  const places = Number(rule_parts[1])
  const multiplier = 10 ** places
  const rounding_is_floor = is(rule_parts[0], "equal_to", "floor")
  if (rounding_is_floor) {
    return Math.floor(value * multiplier) / multiplier
  }
  return Math.ceil(value * multiplier) / multiplier
}


export class numeric_range_definition<Min extends number, Max extends number> implements numeric_range_type {
  #value: number
  readonly #min: Min
  readonly #max: Max
  readonly #rules: numeric_range_rules_type

  constructor(value: number, bucket: numeric_range_config_type) {
    this.#min = bucket.min as Min
    this.#max = bucket.max as Max
    this.#rules = bucket.rules
    this.#value = value
    const born = this.set(value)
    const birth_was_refused = is(born, "equal_to", "none")
    if (birth_was_refused) {
      throw new Error("numeric range cannot be born outside its bounds")
    }
  }

  get value(): number {
    return this.#value
  }

  get min(): Min {
    return this.#min
  }

  get max(): Max {
    return this.#max
  }

  get rules(): numeric_range_rules_type {
    return this.#rules
  }

  get(): number {
    return this.#value
  }

  set(next_value: number): this | "none" {
    const rounded = round_value(next_value, this.#rules.rounding)
    const is_below_min = is(rounded, "lower_than", this.#min)
    if (is_below_min) {
      const below_throws = is(this.#rules.below, "equal_to", "throw")
      if (below_throws) {
        throw new Error("numeric range value is below the minimum")
      }
      const below_refuses = is(this.#rules.below, "equal_to", "none")
      if (below_refuses) {
        return "none"
      }
      const below_clamps = is(this.#rules.below, "equal_to", "clamp")
      if (below_clamps) {
        this.#value = this.#min
        return this
      }
      this.#value = rounded
      return this
    }
    const is_above_max = is(rounded, "larger_than", this.#max)
    if (is_above_max) {
      const above_throws = is(this.#rules.above, "equal_to", "throw")
      if (above_throws) {
        throw new Error("numeric range value is above the maximum")
      }
      const above_refuses = is(this.#rules.above, "equal_to", "none")
      if (above_refuses) {
        return "none"
      }
      const above_clamps = is(this.#rules.above, "equal_to", "clamp")
      if (above_clamps) {
        this.#value = this.#max
        return this
      }
      this.#value = rounded
      return this
    }
    this.#value = rounded
    return this
  }
}