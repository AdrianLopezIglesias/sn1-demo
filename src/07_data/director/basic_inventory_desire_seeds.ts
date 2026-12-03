import type { desire_seed_type } from "../../01_types/rts2/desire_table";

export const basic_inventory_base_desire_seeds: readonly desire_seed_type[] = [
    {
        resource_ids: ["sun"],
        quantity: 10,
        priority: 4,
    },
    {
        resource_ids: ["coffee"],
        quantity: 2,
        priority: 12,
    },
    {
        resource_ids: ["coffee"],
        quantity: 5,
        priority: 6,
    },
    {
        resource_ids: ["mug"],
        quantity: 2,
        priority: 12,
    },
    {
        resource_ids: ["mug"],
        quantity: 5,
        priority: 6,
    },
    {
        resource_ids: ["hot_water"],
        quantity: 2,
        priority: 12,
    },
    {
        resource_ids: ["hot_water"],
        quantity: 5,
        priority: 6,
    },
    {
        resource_ids: ["breeze"],
        quantity: 3,
        priority: 3,
    },
    {
        resource_ids: ["fun"],
        quantity: 3,
        priority: 3,
    },
];

export const basic_inventory_base_output_desire_seeds: readonly desire_seed_type[] = [
    {
        resource_ids: ["coffee_beverage"],
        quantity: 4,
        priority: 6,
    },
    {
        resource_ids: ["sassy"],
        quantity: 2,
        priority: 8,
    },
];

export const basic_inventory_transformer_desire_seeds: readonly desire_seed_type[] = [
    {
        resource_ids: ["water", "hot_water"],
        quantity: 2,
        priority: 12,
    },
    {
        resource_ids: ["water", "hot_water"],
        quantity: 4,
        priority: 6,
    },
];
