import type { system_type } from "../02_engine/tick_engine";
import { run_share_listen_round, run_share_trades } from "../03_helpers/rts2/rts2_share";
import { run_mate_listen_round, run_mate_meetings } from "../03_helpers/rts2/rts2_mate";
import { run_harvest_calls } from "../03_helpers/rts2/rts2_harvest_call";
import { gathering_is_on } from "../03_helpers/rts2/rts2_gathering";
import { share_listen_every_ticks_apart } from "../07_data/identities/share";

// Workers in normal mode rewrite their top wishes, listeners send offers, and each asker accepts one.
// A round every share_listen_every_ticks while the gathering is on (everyone stands in one room, so deals meet at once),
// and every share_listen_every_ticks_apart the rest of the day, to spare the processor.
export function create_rts2_share_listen_system(): system_type {
    let last_round_tick = -Infinity;
    return {
        update(manager, _rng, tick) {
            if (!gathering_is_on(tick) && tick - last_round_tick < share_listen_every_ticks_apart) return;
            last_round_tick = tick;
            run_share_listen_round(manager, tick);
        },
    };
}

// Partners in sharing mode trade once close, or cancel when someone dies, leaves, runs out or waits too long.
export const rts2_share_trade_system: system_type = {
    update(manager, _rng, tick) {
        run_share_trades(manager, tick);
    },
};

// Males who can mate signal the females nearby, and each female accepts the closest one.
export const rts2_mate_listen_system: system_type = {
    update(manager, _rng, tick) {
        run_mate_listen_round(manager, tick);
    },
};

// Couples in mating mode have their child once close, or cancel when someone dies, leaves, runs out or waits too long.
export const rts2_mate_meeting_system: system_type = {
    update(manager, rng, tick) {
        run_mate_meetings(manager, rng, tick);
    },
};

// Workers heading to a spawner call it out, and teammates nearby hear which spawner is taken.
export const rts2_harvest_call_system: system_type = {
    update(manager, _rng, tick) {
        run_harvest_calls(manager, tick);
    },
};
