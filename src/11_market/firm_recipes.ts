import { firm_good, type firm_recipe_type } from "./firm_types";
import type { market_resource_id_type } from "./types";
import { is } from "../03_helpers/sn1/is";

export const firm_coffee_beverage_recipe: firm_recipe_type = {
    output_id: firm_good.coffee_beverage,
    ingredients: [
        { resource_id: firm_good.coffee, quantity: 1 },
        { resource_id: firm_good.mug, quantity: 1 },
        { resource_id: firm_good.hot_water, quantity: 1 },
    ],
};

export const firm_sassy_recipe: firm_recipe_type = {
    output_id: firm_good.sassy,
    ingredients: [
        { resource_id: firm_good.sun, quantity: 3 },
        { resource_id: firm_good.breeze, quantity: 3 },
        { resource_id: firm_good.fun, quantity: 3 },
    ],
};

export const firm_output_recipes: readonly firm_recipe_type[] = [firm_coffee_beverage_recipe, firm_sassy_recipe];

export function firm_recipe_for(output_id: market_resource_id_type): firm_recipe_type | "none" {
    let recipe_index = 0;
    while (is(recipe_index, "lower_than", firm_output_recipes.length)) {
        const recipe = firm_output_recipes[recipe_index];
        const is_this_output = is(recipe.output_id, "equal_to", output_id);
        if (is_this_output) {
            return recipe;
        }
        recipe_index = recipe_index + 1;
    }
    return "none";
}
