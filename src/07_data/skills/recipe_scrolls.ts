// Recipes lying on the map. Each one teaches one learnable skill.
// While there are fewer than the most on the map, a new one appears every interval, in a random room.

// At most this many recipes lie on the map at the same time.
export const recipe_scroll_max_on_map = 6;

// One new recipe appears every this many game hours, while the map holds fewer than the most.
export const recipe_scroll_spawn_every_hours = 12;

// A worker this close to a recipe (world pixels) picks it up.
export const recipe_scroll_pickup_radius = 20;

// When a worker picks up a recipe her aptitudes are too low to read, it is gone anyway (false).
// Set true to leave it on the map for someone else.
export const recipe_scroll_kept_if_unreadable = false;
