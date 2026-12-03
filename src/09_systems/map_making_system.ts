import { pipe } from "remeda";
import type { system_type } from "../02_engine/tick_engine";
import type { entity_manager_definition } from "../02_engine/entity_manager";
import type { rng_definition } from "../02_engine/rng";
import type { game_mode_type } from "../02_engine/game_mode";
import type { team_id_type } from "../01_types/components/team_component";
import { generate_map } from "../03_helpers/map/generate_map";
import { generate_rts_chamber_map } from "../03_helpers/map/generate_rts_chamber_map";
import { setup_attention_arena } from "../03_helpers/attention/setup_attention_arena";
import { nav_mesh_generator_definition } from "../03_helpers/map/nav_mesh_generator";
import { isovist_generator_definition } from "../03_helpers/map/isovist_generator";
import { with_nav_mesh } from "../04_builders/with_navmesh";
import { with_isovist } from "../04_builders/with_isovist";
import { is_packed_scene_id, packed_scenes } from "../16_scenes/packed_scenes";
import { sim_config } from "../../sim_config";
import { ensure_rts2_sockets } from "../03_helpers/rts2/ensure_rts2_sockets";

export class map_making_system_definition implements system_type {
    private done = false;

    constructor(private game_mode: game_mode_type | string) {}

    update(manager: entity_manager_definition, rng: rng_definition): void {
        if (this.done) return;
        this.done = true;

        if (is_packed_scene_id(this.game_mode) && packed_scenes[this.game_mode].skip_map) {
            return;
        }

        if (
            this.game_mode === "blank" ||
            this.game_mode === "board" ||
            this.game_mode === "boardgame-001" ||
            this.game_mode === "boardgame-002" ||
            this.game_mode === "boardgame-003" ||
            this.game_mode === "boardgame-005" ||
            this.game_mode === "godsim" ||
            this.game_mode === "godsim-002" ||
            this.game_mode === "dialog-001" ||
            this.game_mode === "test-fx" ||
            this.game_mode === "telenovela-001"
        ) {
            return;
        }

        if (this.game_mode === "rts2") {
            sim_config.map_width = sim_config.rts2.board_width;
            sim_config.map_height = sim_config.rts2.board_height;
        }

        const world_already_there = manager.query(["board_game_section"]).length > 0 || manager.query(["terrain"]).length > 0;

        if (!world_already_there) {
            const players = manager.query(["player"]);
            const active_teams = players.map((p) => p.components.player!.team_id).filter((id): id is team_id_type => id != null);

            if (this.game_mode === "attention" && active_teams.length >= 2) {
                setup_attention_arena(manager, rng, active_teams[0], active_teams[1]);
            } else if (this.game_mode === "rts2" && active_teams.length > 0) {
                generate_rts_chamber_map(manager, rng, active_teams);
            } else if (active_teams.length > 0) {
                generate_map(manager, rng, active_teams);
            }
        }

        if (manager.query(["nav_mesh"]).length === 0) {
            const nav_mesh_gen = new nav_mesh_generator_definition();
            nav_mesh_gen.generate(manager);
            pipe(manager.spawn(), with_nav_mesh(nav_mesh_gen));
        }

        if (this.game_mode === "rts2") {
            ensure_rts2_sockets(manager);
        }

        if ((this.game_mode === "rts" || this.game_mode === "rts2") && manager.query(["isovist"]).length === 0) {
            const isovist_gen = new isovist_generator_definition();
            isovist_gen.generate(manager);
            pipe(manager.spawn(), with_isovist(isovist_gen));
        }
    }
}
