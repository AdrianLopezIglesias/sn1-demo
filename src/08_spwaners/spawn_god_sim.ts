import { pipe } from "remeda";
import type { entity_manager_definition } from "../02_engine/entity_manager";
import { with_location } from "../04_builders/with_location";
import { with_view } from "../04_builders/with_view";
import { with_view_membership } from "../04_builders/with_view_membership";
import { with_board_view } from "../04_builders/with_board_view";
import { with_god_sim_session } from "../04_builders/with_god_sim_session";
import { with_god_sim_region } from "../04_builders/with_god_sim_region";
import { with_god_sim_sim } from "../04_builders/with_god_sim_sim";
import { with_size } from "../04_builders/with_size";
import { with_speed } from "../04_builders/with_speed";
import { focus_camera_on_world_point } from "../03_helpers/boardgame/board_camera";
import { empty_god_sim_stocks } from "../03_helpers/godsim/god_sim_session";
import { god_sim_start_spots } from "../03_helpers/godsim/god_sim_start_layout";
import { sim_config } from "../../sim_config";
import type { resolved_level_type } from "../01_types/level/level_definition";

export function spawn_god_sim(manager: entity_manager_definition, canvas_w: number, canvas_h: number, _level?: resolved_level_type) {
    const cfg = sim_config.godsim;
    const stock_max = cfg.stock_max;
    const stock_start = Math.min(cfg.stock_start, stock_max);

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

    pipe(
        manager.spawn(),
        with_location(cfg.board_width / 2, cfg.board_height / 2, 0),
        with_view_membership(map_view.id),
        with_god_sim_session({
            stocks: empty_god_sim_stocks(stock_start),
            stock_max,
            lost: false,
            status_text: "Click a found type, then click the field.",
            found_facility_id: "yard",
        }),
    );

    const spots = god_sim_start_spots(cfg.board_width, cfg.board_height);
    for (const spot of spots) {
        pipe(
            manager.spawn(),
            with_location(spot.x, spot.y, 0),
            with_size(cfg.region_w, cfg.region_h),
            with_view_membership(map_view.id),
            with_god_sim_region({
                region_id: spot.region_id,
                facility_id: spot.facility_id,
                is_site: false,
                buffer: {},
                craft_recipe_id: null,
                craft_ticks_left: 0,
            }),
        );
    }

    const hall = spots.find((spot) => spot.facility_id === "town_hall") ?? spots[0];
    const sim_n = Math.max(1, cfg.sim_count);
    for (let n = 0; n < sim_n; n++) {
        const angle = (n / sim_n) * Math.PI * 2;
        pipe(
            manager.spawn(),
            with_location(
                (hall?.x ?? cfg.board_width / 2) + Math.cos(angle) * 36,
                (hall?.y ?? cfg.board_height / 2) + Math.sin(angle) * 36,
                0,
            ),
            with_size(16, 16),
            with_speed(cfg.sim_speed),
            with_view_membership(map_view.id),
            with_god_sim_sim({
                sim_id: `sim_${n + 1}`,
                carry_resource_id: null,
                carry_amount: 0,
                job: { kind: "idle" },
            }),
        );
    }

    focus_camera_on_world_point(manager, cfg.board_width / 2, cfg.board_height / 2);

    return { map_view_id: map_view.id };
}
