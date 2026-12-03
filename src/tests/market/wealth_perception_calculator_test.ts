import { test } from "node:test";
import { equal } from "node:assert/strict";
import { wealth_perception_calculator } from "../../11_market/wealth_perception_calculator";
import { scores } from "./market_numbers";

test("[wealth perception calculator] returns a weighted average between current wealth and historical peak", () => {
    const perceived_wealth = wealth_perception_calculator.read(scores.start * 0.5, scores.start);
    equal(perceived_wealth, 8.5, "five coins against a peak of ten is eight point five");
});

test("[wealth perception calculator] returns current wealth when current is higher than the historical peak", () => {
    const perceived_wealth = wealth_perception_calculator.read(scores.start, scores.start * 0.4);
    equal(perceived_wealth, scores.start, "current wealth is the peak so perceived wealth is current wealth");
});
