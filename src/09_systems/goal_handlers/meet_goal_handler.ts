import type { goal_handler_type } from "./goal_handler";
import type { goal_meet_type } from "../../01_types/components/goal_component";
import type { entity_type } from "../../01_types/entity";
import { idle_proposal } from "../../01_types/rts2/rts2_resolver";
import { distance, get_entity_center } from "../../03_helpers/math/geometry";
import { is, is_missing } from "../../03_helpers/sn1/is";
import { all_of, any_of } from "../../03_helpers/sn1/any_of";
import { not } from "../../03_helpers/sn1/not";
import { partners_can_trade, partners_share_room, share_partner_id, stands_in_meet_room } from "../../03_helpers/rts2/rts2_share";
import { mate_partner_id } from "../../03_helpers/rts2/rts2_mate";
import { share_meet_range } from "../../07_data/identities/share";
import type { entity_manager_definition } from "../../02_engine/entity_manager";
import type { nav_mesh_generator_definition } from "../../03_helpers/map/nav_mesh_generator";

// Sharing or mating mode: walk to the meet point.
// A trade with a meet room: stop once she stands in that room near the meet point, or in the same room as her partner.
// Near the point, not just in the room: when the meet room is her own, she still walks to its side facing her partner.
// Otherwise (mating, or a trade outside every room): stop once near the meet point, or once the partner is close enough.
// The trade system hands the unit over; the mating system has the child.
export const meet_goal_handler: goal_handler_type = {
    execute(manager, unit) {
        const share_partner = share_partner_id(unit);
        const partner_id = share_partner ?? mate_partner_id(unit);
        if (is_missing(partner_id)) {
            unit.components.goal = idle_proposal().goal;
            return;
        }
        const goal = unit.components.goal as goal_meet_type;
        const my_center = get_entity_center(unit);
        // The meet point is halfway between the partners and can fall inside rock. Walk to the nearest open spot.
        const spot = walkable_spot(manager, goal.x, goal.y);
        const partner = manager.get(partner_id!);
        const is_trade = not(is_missing(share_partner));
        const has_meet_room = all_of(is_trade, not(is_missing(unit.components.share_state?.deal?.meet_room_id)));
        const dist = distance(my_center.x, my_center.y, spot.x, spot.y);
        const near_meet_point = is(dist, "lower_or_equal_than", share_meet_range * 0.5);
        let arrived: boolean;
        if (has_meet_room) {
            const at_meet_point = all_of(stands_in_meet_room(manager, unit), near_meet_point);
            arrived = any_of(at_meet_point, partner_is_close(manager, unit, partner, true));
        } else {
            arrived = any_of(near_meet_point, partner_is_close(manager, unit, partner, is_trade));
        }
        if (arrived) {
            unit.components.path = undefined;
            unit.components.action = { type: "none" };
            return;
        }
        const path = unit.components.path;
        const last = path?.waypoints[path.waypoints.length - 1];
        if (not(point_matches(last, spot))) {
            unit.components.path = { waypoints: [{ x: spot.x, y: spot.y }], current_index: 0 };
        }
    },
};

function partner_is_close(
    manager: entity_manager_definition,
    unit: entity_type,
    partner: entity_type | undefined,
    is_trade: boolean,
): boolean {
    if (is_missing(partner)) {
        return false;
    }
    if (is_missing(partner, "components.location")) {
        return false;
    }
    if (is_trade) {
        return partners_share_room(manager, unit, partner!);
    }
    return partners_can_trade(unit, partner!);
}

function walkable_spot(manager: entity_manager_definition, x: number, y: number): { x: number; y: number } {
    const nav_mesh = manager.query(["nav_mesh"])[0]?.components.nav_mesh?.generator as nav_mesh_generator_definition | undefined;
    if (is_missing(nav_mesh)) {
        return { x, y };
    }
    if (not(nav_mesh!.is_blocked_world(x, y, true))) {
        return { x, y };
    }
    return nav_mesh!.nearest_walkable(x, y);
}

function point_matches(point: { x: number; y: number } | undefined, goal: { x: number; y: number }): boolean {
    if (is_missing(point)) {
        return false;
    }
    return is(distance(point!.x, point!.y, goal.x, goal.y), "lower_or_equal_than", 1);
}
