import { hundreed_point_range_definition } from "../../03_helpers/ranges/hundreed_point_range";
import { million_point_range_definition } from "../../03_helpers/ranges/million_point_range";
import { ten_point_range_definition } from "../../03_helpers/ranges/ten_point_range";
import { thousand_point_range_definition } from "../../03_helpers/ranges/thousand_point_range";
import { vector5_type } from "../vector5";

export type channel_id_type = number;

export type signal_type = {
    channel_id: channel_id_type;
    intensity: ten_point_range_definition;
    signature: vector5_type;
    life_span: thousand_point_range_definition;
    created_at: million_point_range_definition;
};
