import { numeric_range_definition } from "./numeric_range";

export class ten_point_range_definition extends numeric_range_definition<0, 10, "integer"> {
    constructor(val: number) {
        super(val, 0, 10, "integer");
    }
}
