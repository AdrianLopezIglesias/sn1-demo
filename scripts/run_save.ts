// Loads a saved simulation from disk and keeps running it headlessly, so a question about a save can be answered
// with the real colony. The save is a file the game wrote through the dev server: saves/<scene>/<name>/vNNN.json.
//
//   npm run sim:save -- saves/rts2/odd-coffee/v002.json 24
//
// Runs the given number of game hours (0 just loads it) and prints one line per worker and the colony's needs.
import { readFileSync } from "node:fs";
import { entity_manager_definition } from "../src/02_engine/entity_manager";
import { rng_definition } from "../src/02_engine/rng";
import { tick_engine_definition } from "../src/02_engine/tick_engine";
import { install_system_groups } from "../src/02_engine/system_registry";
import { install_headless_environment } from "../src/03_helpers/sim/headless_environment";
import { rts2_hours_to_ticks } from "../src/03_helpers/rts2/rts2_clock";
import { is_world_snapshot, restore_world_snapshot } from "../src/16_scenes/world_snapshot";
import { is_scene_state_file } from "../src/16_scenes/scene_state";
import { get_scene_definition } from "../src/16_scenes/scene_registry";
import { bottom_line_with } from "../src/03_helpers/rts2/rts2_share";

const [path, hours_arg] = process.argv.slice(2);
if (!path) {
    console.error("usage: npm run sim:save -- saves/<scene>/<name>/vNNN.json [hours]");
    process.exit(1);
}
const state = JSON.parse(readFileSync(path, "utf8")) as unknown;
if (!is_scene_state_file(state) || !is_world_snapshot(state.data.world)) {
    console.error(`${path} is not a saved world`);
    process.exit(1);
}
const world = state.data.world;
const save = (state as { save?: { name: string; version: number; saved_at: string; code: { commit: string; dirty: boolean } } }).save;

const canvas = install_headless_environment();
const manager = new entity_manager_definition();
const rng = new rng_definition(state.seed ?? 0);
manager.rng = rng;
restore_world_snapshot(manager, world);
rng.set_state(world.rng_state);
const engine = new tick_engine_definition(manager, rng);
engine.set_tick(world.tick);
const def = get_scene_definition(state.scene_id);
if (!def) throw new Error(`unknown scene ${state.scene_id}`);
install_system_groups(engine, { canvas, ctx: null, game_mode: state.scene_id }, def.system_groups);

if (save) console.log(`save ${save.name} v${save.version}, saved ${save.saved_at}, code ${save.code.commit}${save.code.dirty ? " (uncommitted changes)" : ""}`);
console.log(`loaded at tick ${engine.get_tick()} (hour ${(engine.get_tick() / rts2_hours_to_ticks(1)).toFixed(1)})`);
engine.advance(rts2_hours_to_ticks(Number(hours_arg ?? 0)));
console.log(`now at tick ${engine.get_tick()} (hour ${(engine.get_tick() / rts2_hours_to_ticks(1)).toFixed(1)})`);

const workers = manager.query(["rts2_duty", "share_state"]).filter((w) => (w.components.hp?.current ?? 1) > 0);
console.log(`alive ${workers.length}`);
for (const w of workers) {
    const books = Object.keys(w.components.share_state?.books ?? {}).map(Number);
    const balance = books.reduce((sum, id) => sum + bottom_line_with(w, id), 0);
    console.log(`worker ${w.id}  hp ${w.components.hp?.current}/${w.components.hp?.max}  partners ${books.length}  net balance ${balance.toFixed(2)}`);
}
const needs = manager.query(["rts2_dock"])[0]?.components.rts2_dock?.colony_needs ?? {};
for (const [id, tally] of Object.entries(needs)) {
    if (!tally) continue;
    console.log(`need ${id}  satisfied ${tally.satisfied}  missed ${tally.missed}  hp lost ${tally.missed_hp}`);
}
