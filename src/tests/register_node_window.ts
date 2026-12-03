import { is_missing } from "../03_helpers/sn1/is";

type node_global_type = {
    window: typeof globalThis | null;
};

const global_object = globalThis as unknown as node_global_type;
const window_is_missing = is_missing(global_object.window);
if (window_is_missing) {
    global_object.window = globalThis;
}

const { sim_config } = await import("../../sim_config");
sim_config.rts2.firm_system_enabled = false;
