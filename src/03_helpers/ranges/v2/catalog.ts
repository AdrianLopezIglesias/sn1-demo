import { numeric_range_definition } from "./definition"


export interface range_natural_1_to_100 extends numeric_range_definition<1, 100> {}

export function range_natural_1_to_100(value: number): range_natural_1_to_100 {
  return new numeric_range_definition(value, {
    rules: { rounding: "floor:0", below: "clamp", above: "clamp" },
    min: 1,
    max: 100,
  })
}

export interface range_natural_1_to_1000 extends numeric_range_definition<1, 1000> {}

export function range_natural_1_to_1000(value: number): range_natural_1_to_1000 {
  return new numeric_range_definition(value, {
    rules: { rounding: "floor:0", below: "throw", above: "throw" },
    min: 1,
    max: 1000,
  })
}

export interface range_natural_1_to_infinity extends numeric_range_definition<1, number> {}

export function range_natural_1_to_infinity(value: number): range_natural_1_to_infinity {
  return new numeric_range_definition(value, {
    rules: { rounding: "floor:0", below: "throw", above: "overflow" },
    min: 1,
    max: Number.POSITIVE_INFINITY,
  })
}

export interface range_rational_1_to_1000 extends numeric_range_definition<1, 1000> {}

export function range_rational_1_to_1000(value: number): range_rational_1_to_1000 {
  return new numeric_range_definition(value, {
    rules: { rounding: "floor:2", below: "clamp", above: "clamp" },
    min: 1,
    max: 1000,
  })
}

export interface range_rational_0_to_1000 extends numeric_range_definition<0, 1000> {}

export function range_rational_0_to_1000(value: number): range_rational_0_to_1000 {
  return new numeric_range_definition(value, {
    rules: { rounding: "floor:2", below: "throw", above: "clamp" },
    min: 0,
    max: 1000,
  })
}