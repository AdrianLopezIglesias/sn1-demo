// Gathering: at set times, every worker goes to the central room of the map and stays there,
// so all of them stand together and trade. The schedule is the same for everyone.
// Trading happens at any time between teammates in the same room; the gathering just brings everyone into one room.

// A gathering comes every gathering_every_hours of game time: she stays gathering_hours in the central room,
// at the end of each cycle, and sets off gathering_travel_hours before that so she is there when the stay begins.
// With 24, 4 and 3: setting off at hour 17, staying from hour 20 to 24, once a day.
// Four hours of stay, so a worker who works far from the middle still reaches it with time left to trade.
export const gathering_every_hours = 24;
export const gathering_hours = 4;
export const gathering_travel_hours = 3;

// What walking to the gathering is worth on the goal scoreboard while she is away from it: high, so it wins over picking.
export const gathering_walk_score = 500;
// What standing by at the gathering is worth once she is there: just above exploring, so trading, meeting and dropping
// in the central room still win; going anywhere else is not allowed until it ends.
export const gathering_stand_score = 0.02;
// How far from the central room's middle each worker stands, so they spread around it instead of piling on one spot.
export const gathering_spread = 110;
