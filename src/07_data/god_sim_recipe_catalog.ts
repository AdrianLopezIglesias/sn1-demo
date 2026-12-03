import type { god_sim_facility_id_type } from "../01_types/godsim/god_sim_facility_id";
import type { god_sim_home_consume_type, god_sim_recipe_type } from "../01_types/godsim/god_sim_recipe";

export const god_sim_recipe_catalog: Record<string, god_sim_recipe_type> = {
    harvest_grain: {
        recipe_id: "harvest_grain",
        kind: "harvest",
        facility_id: "field",
        inputs: [{ resource_id: "work", amount: 1 }],
        output: { resource_id: "grain", amount: 1 },
        duration_ticks: 90,
    },
    harvest_water: {
        recipe_id: "harvest_water",
        kind: "harvest",
        facility_id: "well",
        inputs: [{ resource_id: "work", amount: 1 }],
        output: { resource_id: "water", amount: 1 },
        duration_ticks: 75,
    },
    harvest_wood: {
        recipe_id: "harvest_wood",
        kind: "harvest",
        facility_id: "grove",
        inputs: [{ resource_id: "work", amount: 1 }],
        output: { resource_id: "wood", amount: 1 },
        duration_ticks: 90,
    },
    harvest_stone: {
        recipe_id: "harvest_stone",
        kind: "harvest",
        facility_id: "pit",
        inputs: [{ resource_id: "work", amount: 1 }],
        output: { resource_id: "stone", amount: 1 },
        duration_ticks: 110,
    },
    craft_flour: {
        recipe_id: "craft_flour",
        kind: "craft",
        facility_id: "mill",
        inputs: [
            { resource_id: "grain", amount: 1 },
            { resource_id: "work", amount: 1 },
        ],
        output: { resource_id: "flour", amount: 1 },
        duration_ticks: 120,
    },
    craft_timber: {
        recipe_id: "craft_timber",
        kind: "craft",
        facility_id: "yard",
        inputs: [
            { resource_id: "wood", amount: 1 },
            { resource_id: "work", amount: 1 },
        ],
        output: { resource_id: "timber", amount: 1 },
        duration_ticks: 120,
    },
    craft_fuel: {
        recipe_id: "craft_fuel",
        kind: "craft",
        facility_id: "hearth",
        inputs: [
            { resource_id: "wood", amount: 1 },
            { resource_id: "work", amount: 1 },
        ],
        output: { resource_id: "fuel", amount: 1 },
        duration_ticks: 100,
    },
    craft_food: {
        recipe_id: "craft_food",
        kind: "craft",
        facility_id: "kitchen",
        inputs: [
            { resource_id: "flour", amount: 1 },
            { resource_id: "water", amount: 1 },
            { resource_id: "fuel", amount: 1 },
            { resource_id: "work", amount: 1 },
        ],
        output: { resource_id: "food", amount: 1 },
        duration_ticks: 180,
    },
    make_work_town_hall: {
        recipe_id: "make_work_town_hall",
        kind: "work",
        facility_id: "town_hall",
        inputs: [],
        output: { resource_id: "work", amount: 1 },
        duration_ticks: 60,
    },
    make_work_house: {
        recipe_id: "make_work_house",
        kind: "work",
        facility_id: "house",
        inputs: [],
        output: { resource_id: "work", amount: 1 },
        duration_ticks: 80,
    },
    found_house: {
        recipe_id: "found_house",
        kind: "found",
        facility_id: "house",
        inputs: [
            { resource_id: "timber", amount: 2 },
            { resource_id: "stone", amount: 2 },
            { resource_id: "work", amount: 1 },
        ],
        output: null,
        duration_ticks: 0,
    },
    found_mill: {
        recipe_id: "found_mill",
        kind: "found",
        facility_id: "mill",
        inputs: [
            { resource_id: "timber", amount: 2 },
            { resource_id: "work", amount: 1 },
        ],
        output: null,
        duration_ticks: 0,
    },
    found_yard: {
        recipe_id: "found_yard",
        kind: "found",
        facility_id: "yard",
        inputs: [
            { resource_id: "stone", amount: 2 },
            { resource_id: "work", amount: 1 },
        ],
        output: null,
        duration_ticks: 0,
    },
    found_hearth: {
        recipe_id: "found_hearth",
        kind: "found",
        facility_id: "hearth",
        inputs: [
            { resource_id: "stone", amount: 1 },
            { resource_id: "work", amount: 1 },
        ],
        output: null,
        duration_ticks: 0,
    },
    found_kitchen: {
        recipe_id: "found_kitchen",
        kind: "found",
        facility_id: "kitchen",
        inputs: [
            { resource_id: "timber", amount: 1 },
            { resource_id: "stone", amount: 1 },
            { resource_id: "work", amount: 1 },
        ],
        output: null,
        duration_ticks: 0,
    },
    found_field: {
        recipe_id: "found_field",
        kind: "found",
        facility_id: "field",
        inputs: [{ resource_id: "work", amount: 2 }],
        output: null,
        duration_ticks: 0,
    },
    found_well: {
        recipe_id: "found_well",
        kind: "found",
        facility_id: "well",
        inputs: [
            { resource_id: "stone", amount: 1 },
            { resource_id: "work", amount: 1 },
        ],
        output: null,
        duration_ticks: 0,
    },
    found_grove: {
        recipe_id: "found_grove",
        kind: "found",
        facility_id: "grove",
        inputs: [{ resource_id: "work", amount: 2 }],
        output: null,
        duration_ticks: 0,
    },
    found_pit: {
        recipe_id: "found_pit",
        kind: "found",
        facility_id: "pit",
        inputs: [{ resource_id: "work", amount: 2 }],
        output: null,
        duration_ticks: 0,
    },
};

export const god_sim_home_consume: readonly god_sim_home_consume_type[] = [
    { resource_id: "food", amount: 1, interval_ticks: 180 },
    { resource_id: "water", amount: 1, interval_ticks: 150 },
    { resource_id: "fuel", amount: 1, interval_ticks: 240 },
];

export function get_god_sim_recipe(recipe_id: string): god_sim_recipe_type | undefined {
    return god_sim_recipe_catalog[recipe_id];
}

export function god_sim_recipes_for_facility(facility_id: god_sim_facility_id_type): god_sim_recipe_type[] {
    return Object.values(god_sim_recipe_catalog).filter((recipe) => recipe.kind !== "found" && recipe.facility_id === facility_id);
}

export function god_sim_found_recipe_for(facility_id: god_sim_facility_id_type): god_sim_recipe_type | undefined {
    return Object.values(god_sim_recipe_catalog).find((recipe) => recipe.kind === "found" && recipe.facility_id === facility_id);
}
