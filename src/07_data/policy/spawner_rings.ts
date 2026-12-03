// The map's rings around the base, counted in steps: a step is one door into the next room.
// Each good's spawners are split over the rings by share; a ring with share 0 gets none.
// to_steps null: the ring runs to the edge of the map (rooms no path reaches count here too).
export type rts2_spawner_ring_type = {
    id: string;
    from_steps: number;
    to_steps: number | null;
    share: number;
};

export const rts2_spawner_rings: readonly rts2_spawner_ring_type[] = [
    { id: "home", from_steps: 0, to_steps: 2, share: 0 },
    { id: "near", from_steps: 3, to_steps: 6, share: 0.4 },
    { id: "middle", from_steps: 7, to_steps: 10, share: 0.5 },
    { id: "far", from_steps: 11, to_steps: null, share: 0.1 },
];
