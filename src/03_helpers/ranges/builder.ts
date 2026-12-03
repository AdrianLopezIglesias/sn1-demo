import { hundreed_point_range_definition } from "./hundreed_point_range";

export function hpr(val: number): hundreed_point_range_definition {
    return new hundreed_point_range_definition(val);
}
