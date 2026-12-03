import { test } from "node:test";
import { equal, throws } from "node:assert/strict";
import { numeric_range_definition } from "../../03_helpers/ranges/v2/definition";
import {
  range_natural_1_to_100,
  range_natural_1_to_1000,
  range_natural_1_to_infinity,
  range_rational_1_to_1000,
} from "../../03_helpers/ranges/v2/catalog";

test("[ranges v2] keeps the value as stored when the rounding rule is keep", () => {
  const bucket = new numeric_range_definition(50.25, {
    rules: { rounding: "keep", below: "throw", above: "throw" },
    min: 1,
    max: 100,
  });
  equal(bucket.value, 50.25, "value is 50.25 because keep does not round");
});

test("[ranges v2] floors the value to the places of the rounding rule", () => {
  const bucket = new numeric_range_definition(1.219, {
    rules: { rounding: "floor:2", below: "throw", above: "throw" },
    min: 1,
    max: 100,
  });
  equal(bucket.value, 1.21, "value is 1.21 because floor cuts to two places");
});

test("[ranges v2] ceils the value to the places of the rounding rule", () => {
  const bucket = new numeric_range_definition(1.211, {
    rules: { rounding: "ceil:2", below: "throw", above: "throw" },
    min: 1,
    max: 100,
  });
  equal(bucket.value, 1.22, "value is 1.22 because ceil lifts to two places");
});

test("[ranges v2] throws when a set lands below a throw below rule", () => {
  const bucket = new numeric_range_definition(10, {
    rules: { rounding: "keep", below: "throw", above: "throw" },
    min: 10,
    max: 100,
  });
  throws(() => bucket.set(9), /below the minimum/, "nine is below the minimum");
});

test("[ranges v2] throws when a set lands above a throw above rule", () => {
  const bucket = new numeric_range_definition(10, {
    rules: { rounding: "keep", below: "throw", above: "throw" },
    min: 1,
    max: 10,
  });
  throws(() => bucket.set(11), /above the maximum/, "eleven is above the maximum");
});

test("[ranges v2] clamps the value to the minimum when the below rule clamps", () => {
  const bucket = new numeric_range_definition(10, {
    rules: { rounding: "keep", below: "clamp", above: "throw" },
    min: 10,
    max: 100,
  });
  bucket.set(3);
  equal(bucket.value, 10, "value is 10 because the minimum holds");
});

test("[ranges v2] clamps the value to the maximum when the above rule clamps", () => {
  const bucket = new numeric_range_definition(10, {
    rules: { rounding: "keep", below: "throw", above: "clamp" },
    min: 1,
    max: 10,
  });
  bucket.set(200);
  equal(bucket.value, 10, "value is 10 because the maximum holds");
});

test("[ranges v2] refuses a set below the bound and leaves the stored value", () => {
  const bucket = new numeric_range_definition(10, {
    rules: { rounding: "keep", below: "none", above: "throw" },
    min: 1,
    max: 100,
  });
  const outcome = bucket.set(0);
  equal(outcome, "none", "zero is not on the range");
  equal(bucket.value, 10, "value is still 10 because the refuse leaves the stored value");
});

test("[ranges v2] passes through when the above rule overflows", () => {
  const bucket = new numeric_range_definition(10, {
    rules: { rounding: "keep", below: "throw", above: "overflow" },
    min: 1,
    max: 10,
  });
  bucket.set(37.5);
  equal(bucket.value, 37.5, "value is 37.5 because the overflow passes through");
});

test("[ranges v2] refuses to be born outside its bounds when the edge rule is none", () => {
  throws(
    () =>
      new numeric_range_definition(0, {
        rules: { rounding: "keep", below: "none", above: "none" },
        min: 1,
        max: 100,
      }),
    /cannot be born outside/,
    "zero is outside the bounds"
  );
});

test("[ranges v2] returns the bucket when a set succeeds", () => {
  const bucket = new numeric_range_definition(50, {
    rules: { rounding: "keep", below: "throw", above: "throw" },
    min: 1,
    max: 100,
  });
  const written = bucket.set(60);
  equal(written, bucket, "the same bucket is returned as the outcome");
});

test("[ranges v2] reads the stored value, the bounds and the rules", () => {
  const bucket = new numeric_range_definition(50, {
    rules: { rounding: "keep", below: "throw", above: "throw" },
    min: 1,
    max: 100,
  });
  equal(bucket.get(), 50, "get returns the stored value");
  equal(bucket.min, 1, "min is one");
  equal(bucket.max, 100, "max is one hundred");
  equal(bucket.rules.below, "throw", "below rule is throw");
});

test("[ranges v2] floors a natural value to a whole number", () => {
  const bucket = range_natural_1_to_100(3.9);
  equal(bucket.value, 3, "value is 3 because the natural floors the fraction");
});

test("[ranges v2] clamps a natural born above the hundred", () => {
  const bucket = range_natural_1_to_100(150);
  equal(bucket.value, 100, "one hundred fifty clamps to the hundred");
});

test("[ranges v2] clamps a natural born at zero", () => {
  const bucket = range_natural_1_to_100(0);
  equal(bucket.value, 1, "zero clamps to the minimum of one");
});

test("[ranges v2] clamps a natural set above the hundred", () => {
  const bucket = range_natural_1_to_100(50);
  bucket.set(101);
  equal(bucket.value, 100, "one hundred one clamps to the hundred");
});

test("[ranges v2] stores a large natural without an upper bound", () => {
  const bucket = range_natural_1_to_infinity(1_000_000);
  equal(bucket.value, 1000000, "value is one million on the infinite range");
});

test("[ranges v2] floors a fraction on the infinite natural range", () => {
  const bucket = range_natural_1_to_infinity(2.8);
  equal(bucket.value, 2, "value is 2 because the natural floors the fraction");
});

test("[ranges v2] throws when an infinite natural is born at zero", () => {
  throws(
    () => range_natural_1_to_infinity(0),
    /below the minimum/,
    "zero is below the minimum of one"
  );
});

test("[ranges v2] floors a natural value to a whole number on the thousand range", () => {
  const bucket = range_natural_1_to_1000(7.8);
  equal(bucket.value, 7, "value is 7 because the natural floors the fraction");
});

test("[ranges v2] throws when a thousand natural is born above the thousand", () => {
  throws(
    () => range_natural_1_to_1000(1001),
    /above the maximum/,
    "one thousand one is above the thousand"
  );
});

test("[ranges v2] floors a rational value to two places", () => {
  const bucket = range_rational_1_to_1000(3.219);
  equal(bucket.value, 3.21, "value is 3.21 because the rational cuts to two places");
});

test("[ranges v2] clamps a rational born below the minimum to one", () => {
  const bucket = range_rational_1_to_1000(0.5);
  equal(bucket.value, 1, "value is 1 because the rational clamps at the minimum");
});

test("[ranges v2] clamps a rational set above the thousand to one thousand", () => {
  const bucket = range_rational_1_to_1000(500);
  bucket.set(1000.5);
  equal(bucket.value, 1000, "value is 1000 because the rational clamps at the maximum");
});

test("[ranges v2] clamps a rational set below the minimum to one", () => {
  const bucket = range_rational_1_to_1000(500);
  bucket.set(0.2);
  equal(bucket.value, 1, "value is 1 because the rational clamps at the minimum");
});