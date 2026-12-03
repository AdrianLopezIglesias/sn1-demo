import { numeric_range_definition } from "./numeric_range";

export class thousand_point_range_definition extends numeric_range_definition<0, 1000, "integer"> {
    constructor(val: number) {
        super(val, 0, 1000, "integer");
    }
}
