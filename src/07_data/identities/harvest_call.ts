// Workers heading to a spawner call it out to teammates nearby: "I am going to spawner N".
// A teammate who heard it prefers another spawner of the same resource, so they do not all chase the same one.
// Only teammates within the call range hear it; workers farther away know nothing about it.

// A worker hears a teammate's call within this many pixels.
export const harvest_call_range = 1000;

// Once every this many ticks, every worker heading to a spawner calls it out again.
export const harvest_call_every_ticks = 30;

// A heard call is forgotten after this many ticks unless the caller says it again.
// A caller who stops heading there stops calling, so her claim fades after this long.
export const harvest_call_memory_ticks = harvest_call_every_ticks * 3;
