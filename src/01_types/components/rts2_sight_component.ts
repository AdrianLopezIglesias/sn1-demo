// What a worker knows of the map: the rooms she has walked into. She only sees spawners in those rooms.
// known_rooms: room section id -> true, for every room she has stood in. A room is learned only by walking into it.
export type rts2_sight_component_type = {
    known_rooms: Record<string, true>;
};
