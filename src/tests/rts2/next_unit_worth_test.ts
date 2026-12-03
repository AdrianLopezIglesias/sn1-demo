import { test } from "node:test";
import { equal } from "node:assert/strict";
import { next_unit_worth, type price_input_type } from "../../03_helpers/rts2/rts2_next_unit_worth";

const round = (value: number) => Math.round(value * 100) / 100;

// Mia eats no flour. She kneads dough (flour is 1 of its 4 ingredients, 2 a batch) at a 0.81 chance, her next dough is worth 21.18,
// she holds none of its other ingredients, and she heard flour asked at 3.01.
// A flour's full part: 21.18 × 0.81 × 0.7 × 0.25 = 3.00.
// First dough: the 1st flour brings it to 25% (× 0.625 = 1.88), the 2nd to 50% (× 0.75 = 2.25).
// Each next dough is worth 0.7 of the one before: 1.31 and 1.58, 0.92 and 1.10, ... down to 0.22 and 0.26 (7 doughs).
// Middleman: 1.505, 1.505.
const mia = (held: number): price_input_type => ({
    held,
    eats_per_week: 0,
    eat_first_worth: 0,
    crafts: [{ output_worth: 21.18, success_chance: 0.81, part: 0.25, per_batch: 2, ready: 0 }],
    heard_price: 3.01,
    fixed_worth: 0,
});

test("mia_prices_flour_by_its_best_use_first", () => {
    // Her first dough's two flours, in order: the second is worth more, it brings the dough closer.
    equal(round(next_unit_worth(mia(0))), 1.88);
    equal(round(next_unit_worth(mia(1))), 2.25);
    // The middleman bids beat her second dough's first flour.
    equal(round(next_unit_worth(mia(2))), 1.51);
    equal(round(next_unit_worth(mia(3))), 1.51);
    // Her second dough's two flours.
    equal(round(next_unit_worth(mia(4))), 1.31);
    equal(round(next_unit_worth(mia(5))), 1.58);
    // The last flour of her seventh dough, then nothing.
    equal(round(next_unit_worth(mia(15))), 0.26);
    equal(next_unit_worth(mia(16)), 0);
});

// Leo brews coffee: a coffee is worth 10 to him and he never fails, so its ingredients are worth 7.
// By the goods inside them, hot water is 20/34 of the batch, and the bean and the mug 7/34 each.
const leo = (part: number, ready: number): price_input_type => ({
    held: 0,
    eats_per_week: 0,
    eat_first_worth: 0,
    crafts: [{ output_worth: 10, success_chance: 1, part, per_batch: 1, ready }],
    heard_price: null,
    fixed_worth: 0,
});

test("leo_prices_a_missing_part_by_how_close_it_brings_his_coffee", () => {
    // Bean and mug in hand: hot water finishes the coffee, so it is worth its full part.
    equal(round(next_unit_worth(leo(20 / 34, 14 / 34))), 4.12);
    // Only a bean in hand: a mug brings him to 41%, hot water to 79%.
    equal(round(next_unit_worth(leo(7 / 34, 7 / 34))), 1.02);
    equal(round(next_unit_worth(leo(20 / 34, 7 / 34))), 3.69);
    // Nothing else in hand: his bean alone is 21% of the batch, worth 60% of its full part.
    equal(round(next_unit_worth(leo(7 / 34, 0))), 0.87);
});
