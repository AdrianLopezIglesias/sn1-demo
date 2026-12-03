import { pipe } from "remeda";
import type { entity_manager_definition } from "../02_engine/entity_manager";
import { with_location } from "../04_builders/with_location";
import { with_size } from "../04_builders/with_size";
import { with_speed } from "../04_builders/with_speed";
import { with_view } from "../04_builders/with_view";
import { with_view_membership } from "../04_builders/with_view_membership";
import { with_board_view } from "../04_builders/with_board_view";
import { with_god_sim002_plaza } from "../04_builders/with_god_sim002_plaza";
import { with_god_sim002_sim } from "../04_builders/with_god_sim002_sim";
import { with_god_sim002_item } from "../04_builders/with_god_sim002_item";
import { with_god_sim002_session } from "../04_builders/with_god_sim002_session";
import { focus_camera_on_world_point } from "../03_helpers/boardgame/board_camera";
import { get_god_sim002_knowledge } from "../07_data/god_sim002_knowledge_catalog";
import { sim_config } from "../../sim_config";

export function spawn_god_sim002(manager: entity_manager_definition, canvas_w: number, canvas_h: number) {
    const cfg = sim_config.godsim002;
    const cx = cfg.board_width / 2;
    const cy = cfg.board_height / 2;

    const map_view = pipe(
        manager.spawn(),
        with_view({
            name: "map",
            x: 0,
            y: 0,
            width: canvas_w,
            height: canvas_h,
            displaying: true,
            active: true,
            zIndex: 0,
            draw_chrome: false,
        }),
    );

    pipe(
        manager.spawn(),
        with_board_view({
            world_x: 0,
            world_y: 0,
            world_w: cfg.board_width,
            world_h: cfg.board_height,
        }),
    );

    pipe(manager.spawn(), with_god_sim002_session({ selected_kind: null, selected_id: null }));

    pipe(
        manager.spawn(),
        with_location(cx - 240, cy, 0),
        with_size(cfg.facility_w, cfg.facility_h),
        with_view_membership(map_view.id),
        with_god_sim002_plaza({
            plaza_id: "stupidNews",
            name: "StupidNewsPlaza",
            fill_color: "#c05030",
            spawns_knowledge: true,
        }),
    );
    pipe(
        manager.spawn(),
        with_location(cx + 240, cy, 0),
        with_size(cfg.facility_w, cfg.facility_h),
        with_view_membership(map_view.id),
        with_god_sim002_plaza({
            plaza_id: "gossipAndPizza",
            name: "GossipAndPizzaPlaza",
            fill_color: "#4a8adf",
            spawns_knowledge: false,
        }),
    );

    const first = get_god_sim002_knowledge("0001")!;
    pipe(
        manager.spawn(),
        with_location(cx - 240, cy + 90, 0),
        with_size(14, 14),
        with_view_membership(map_view.id),
        with_god_sim002_item({
            knowledge_id: first.knowledge_id,
            fill_color: first.fill_color,
        }),
    );

    pipe(
        manager.spawn(),
        with_location(cx, cy + 80, 0),
        with_size(18, 18),
        with_speed(cfg.sim_speed),
        with_view_membership(map_view.id),
        with_god_sim002_sim({
            name: "Sim 1",
            stats: { reading_speed: 100 },
            knowledge_ids: [],
            activity: "idle",
            activity_progress: 0,
            carry_knowledge_id: null,
            carry_fill: null,
            job: "idle",
            target_id: null,
            wait_ticks: 0,
            wait_ticks_max: 1,
            start_x: cx,
            start_y: cy + 80,
        }),
    );

    focus_camera_on_world_point(manager, cx, cy);
    return { map_view_id: map_view.id };
}
