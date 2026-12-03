import type { desire_importance_type } from "../../01_types/rts2/desire_knob";
import type { identity_id_type } from "../../01_types/rts2/rts2_duty";

// How loud each need is for the middle-of-the-road worker of each identity.
// A fresh spawn rolls each importance around these values, so every worker is a little different.
// "too little" and "enough" are not listed here: they come from her upkeeps, recipes and banking (rts2_need_floor), bent by her weight genes.
export const rts2_identity_self_desire_knobs: Record<identity_id_type, readonly desire_importance_type[]> = {
    civilian: [
        // Consumed: paid to an upkeep or spent on an event. These weigh the most.
        { resource_id: "sun", importance: 20 },
        { resource_id: "fruit", importance: 18 },
        { resource_id: "juice", importance: 16 },
        { resource_id: "coffee_beverage", importance: 16 },
        { resource_id: "cake", importance: 14 },
        { resource_id: "sassy", importance: 14 },
        { resource_id: "remedy", importance: 14 },
        // Weekly goods: paid once a week, so they weigh a little less than the daily ones.
        { resource_id: "quilt", importance: 12 },
        { resource_id: "lantern", importance: 12 },
        { resource_id: "vase", importance: 12 },
        { resource_id: "banquet", importance: 12 },
        { resource_id: "charm", importance: 12 },
        { resource_id: "bed", importance: 12 },
        // Crafting materials: only wanted to build the things above. They weigh less.
        { resource_id: "coffee", importance: 7 },
        { resource_id: "hot_water", importance: 7 },
        { resource_id: "mug", importance: 6 },
        { resource_id: "heat", importance: 6 },
        { resource_id: "water", importance: 6 },
        { resource_id: "dough", importance: 6 },
        { resource_id: "flour", importance: 5 },
        { resource_id: "breeze", importance: 5 },
        { resource_id: "fun", importance: 5 },
        { resource_id: "salt", importance: 4 },
        { resource_id: "egg", importance: 4 },
        { resource_id: "herb", importance: 4 },
        { resource_id: "honey", importance: 4 },
        // Weekly-need parts. The far, rare ones weigh a little more than the common ones.
        { resource_id: "thread", importance: 5 },
        { resource_id: "plank", importance: 4 },
        { resource_id: "pot", importance: 5 },
        { resource_id: "glass", importance: 4 },
        { resource_id: "wool", importance: 4 },
        { resource_id: "clay", importance: 3 },
        { resource_id: "wood", importance: 3 },
        { resource_id: "stone", importance: 3 },
        { resource_id: "silk", importance: 6 },
        { resource_id: "pearl", importance: 6 },
        { resource_id: "amber", importance: 6 },
        { resource_id: "crystal", importance: 8 },
        // Added with the snack, calm, clean and joy needs. Importance comes from her week now; these only list the goods.
        { resource_id: "berry", importance: 10 },
        { resource_id: "tea", importance: 12 },
        { resource_id: "soap", importance: 12 },
        { resource_id: "picnic", importance: 12 },
        { resource_id: "leaf", importance: 5 },
        { resource_id: "nut", importance: 4 },
        { resource_id: "milk", importance: 4 },
        { resource_id: "reed", importance: 4 },
        { resource_id: "cotton", importance: 4 },
        { resource_id: "sand", importance: 3 },
        { resource_id: "iron", importance: 6 },
        { resource_id: "cocoa", importance: 5 },
        { resource_id: "rice", importance: 4 },
        { resource_id: "oil", importance: 5 },
        { resource_id: "paper", importance: 5 },
        { resource_id: "cloth", importance: 5 },
        { resource_id: "ink", importance: 5 },
        { resource_id: "butter", importance: 5 },
        { resource_id: "book", importance: 8 },
    ],
    soldier: [],
    tank: [],
};

// On spawn each importance is multiplied by a random number between 1 - spread and 1 + spread.
export const self_desire_knob_spread = 0.5;

// How fast each next unit loses worth, below too little. Her score for a good is importance * (held / too_little) ^ this,
// and each unit is worth what it adds to the score, so the units up to too little always add up to importance.
// At 0.3 the second unit is worth 23% of the first, the third 16%, the fourth 13%: a very steep drop.
// At 0.5 (a square root) the second is worth 41% of the first and the third 32%.
// At 0.85 the second is worth 80% of the first, the third 74%, the fourth 70%: a gentle slope.
// 0.3 is used: a worker with none pays a lot for her first unit, one with one or two already asks far less,
// and a worker sitting on a big stack (fruit's too little is 42 to 180) asks very little for one more.
export const desire_curve_exponent = 0.3;

// Past too little, each unit is worth this share of what the curve would give it,
// fading in a straight line to 0 at enough.
export const comfort_share = 0.25;
