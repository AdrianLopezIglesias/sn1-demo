import { test } from "node:test";
import { equal } from "node:assert/strict";
import { integer_scale } from "../../03_helpers/sn1/integer_scale";

test("[integer scale] reads the bottom of the scale as an object", () => {
    const scale = integer_scale.read(integer_scale.min);
    equal(scale === "none", false, "one is on the scale");
    if (scale === "none") {
        return;
    }
    equal(scale.min, integer_scale.min, "bag keeps the bottom");
    equal(scale.max, integer_scale.max, "bag keeps the top");
    equal(scale.value, integer_scale.min, "current value is one");
});

test("[integer scale] reads the top of the scale as an object", () => {
    const scale = integer_scale.read(integer_scale.max);
    equal(scale === "none", false, "two hundred fifty six is on the scale");
    if (scale === "none") {
        return;
    }
    equal(scale.value, integer_scale.max, "current value is two hundred fifty six");
});

test("[integer scale] refuses below the scale", () => {
    const scale = integer_scale.read(0);
    equal(scale, "none", "zero is not on the scale");
});

test("[integer scale] refuses above the scale", () => {
    const scale = integer_scale.read(257);
    equal(scale, "none", "two hundred fifty seven is not on the scale");
});

test("[integer scale] refuses a fraction", () => {
    const scale = integer_scale.read(1.5);
    equal(scale, "none", "a fraction is not on the scale");
});

test("[integer scale] runs a new current value onto the bag", () => {
    const scale = integer_scale.read(1);
    equal(scale === "none", false, "starting bag exists");
    if (scale === "none") {
        return;
    }
    const updated_scale = integer_scale.run(scale, 10);
    equal(updated_scale === "none", false, "ten is on the scale");
    if (updated_scale === "none") {
        return;
    }
    equal(updated_scale.value, 10, "current value is ten");
    equal(scale.value, 10, "the same bag was written");
});

test("[integer scale] refuses a run that does not fit and leaves the bag", () => {
    const scale = integer_scale.read(7);
    equal(scale === "none", false, "starting bag exists");
    if (scale === "none") {
        return;
    }
    const updated_scale = integer_scale.run(scale, 300);
    equal(updated_scale, "none", "three hundred is not on the scale");
    equal(scale.value, 7, "current value is still seven");
});
