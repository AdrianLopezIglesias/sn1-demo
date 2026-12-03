import { numeric_range_definition } from "./numeric_range";

export class million_point_range_definition extends numeric_range_definition<-1000000, 1000000, "integer"> {
    constructor(val: number) {
        super(val, -1000000, 1000000, "any");
    }
}
