import type { system_type } from "../02_engine/tick_engine";
import { unit_is_dead } from "../03_helpers/hp/unit_is_dead";
import { known_room_ids, learn_room_paying, room_of } from "../03_helpers/rts2/rts2_sight";
import { learn_road_to_gathering } from "../03_helpers/rts2/rts2_gathering";

// Every tick, each living worker with sight learns the room she stands in.
// Her paths only go through rooms she knows or the one she is exploring, so this is the only way she learns a room,
// and where she pays for exploring it (her birth room is free).
// With her birth room she also learns the road to the gathering, for free (see learn_road_to_gathering).
export const rts2_sight_system: system_type = {
    update(manager) {
        for (const unit of manager.query(["rts2_sight", "location"])) {
            if (unit_is_dead(unit)) continue;
            const room_id = room_of(manager, unit);
            if (room_id === null) continue;
            const newborn = known_room_ids(unit).length === 0;
            if (learn_room_paying(manager, unit, room_id) && newborn) learn_road_to_gathering(manager, unit, room_id);
        }
    },
};
