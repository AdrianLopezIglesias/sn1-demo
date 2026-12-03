import type { desire_seed_type } from "../../01_types/rts2/desire_table";

// The base's wishes, on the workers' scale (each worker spreads 1000 points over her week; with the gentle need curve
// her units below too little are worth about 0.7 or more, and her spare ones past it under about 0.2): a base outbids
// a worker's spare units, never the ones she still needs.
// The priorities below were set for the old square-root curve, where needed units were worth about 2 or more;
// this scale brings them under the new needed units and still above the spare ones.
const home_desire_priority_scale = 0.25;

const home_desire_seeds_listed: readonly desire_seed_type[] = [
    {
        resource_ids: ["sun"],
        quantity: 10,
        priority: 1.6,
    },
    {
        resource_ids: ["coffee_beverage"],
        quantity: 5,
        priority: 1.5,
    },
    {
        resource_ids: ["coffee"],
        quantity: 5,
        priority: 1.3,
    },
    {
        resource_ids: ["water"],
        quantity: 2,
        priority: 1.2,
    },
];

export const home_desire_seeds: readonly desire_seed_type[] = home_desire_seeds_listed.map((seed) => ({
    ...seed,
    priority: seed.priority * home_desire_priority_scale,
}));
