// Prints share score grids from calculate_share_score, for fast iterations on the formula.
// Run: npm run share:table
// Each cell is the score: units she would still hold above her keep line after giving. Above 0 she gives one unit, 0 or below she does not.
// "never" means her level is below 1 for this asker and item.
// Change the numbers below (or the formula in rts2_share_score.ts) and run it again.
import { calculate_share_score } from "../src/03_helpers/rts2/rts2_share_score";

// The items (worth as priority_worth reads it for a civilian) and both knobs (sun for an average civilian).
const items = [
    { name: "sun (cheap)", worth: 20 },
    { name: "sassy (expensive)", worth: 90 },
];
const giver_knob = { too_little: 12, enough: 48 };
const asker_knob = { enough: 48 };

// Rows: what the giver holds. Columns: what the asker holds.
const giver_holds = [6, 12, 13, 20, 24, 30, 40, 48, 60];
const asker_holds = [0, 6, 12, 18, 24, 30, 36, 42];

// One grid per pair of generosity (0 to 1) and trust in the asker (0 to 1000).
const relationships = [
    { name: "stingy stranger", generosity: 0, trust: 0 },
    { name: "stingy, well known", generosity: 0, trust: 600 },
    { name: "stingy, partner", generosity: 0, trust: 900 },
    { name: "normal stranger", generosity: 0.5, trust: 0 },
    { name: "normal, well known", generosity: 0.5, trust: 600 },
    { name: "normal, partner", generosity: 0.5, trust: 900 },
    { name: "Mother Teresa stranger", generosity: 1, trust: 0 },
    { name: "Mother Teresa, partner", generosity: 1, trust: 900 },
];

function cell(score: number): string {
    if (score === Number.NEGATIVE_INFINITY) return "never";
    const text = score.toFixed(1);
    return score > 0 ? `+${text}` : text;
}

function pad(text: string, width: number): string {
    return text.padStart(width);
}

for (const item of items) {
    for (const relationship of relationships) {
        console.log(`\n${item.name}, ${relationship.name} (generosity ${relationship.generosity}, trust ${relationship.trust})`);
        console.log(pad("giver \\ asker", 14) + asker_holds.map((held) => pad(String(held), 8)).join(""));
        for (const giver_held of giver_holds) {
            const row = asker_holds.map((asker_held) =>
                calculate_share_score({
                    giver_holds: giver_held,
                    giver_too_little: giver_knob.too_little,
                    giver_enough: giver_knob.enough,
                    giver_generosity: relationship.generosity,
                    giver_trust_in_asker: relationship.trust,
                    item_worth: item.worth,
                    asker_holds: asker_held,
                    asker_enough: asker_knob.enough,
                }),
            );
            console.log(pad(String(giver_held), 14) + row.map((score) => pad(cell(score), 8)).join(""));
        }
    }
}
