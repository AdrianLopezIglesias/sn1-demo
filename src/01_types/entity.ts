import { type component_map_type } from "./component_map";

export type entity_type = {
    id: number;
    components: Partial<component_map_type>;
};
