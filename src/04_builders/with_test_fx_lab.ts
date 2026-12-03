import type { entity_type } from "../01_types/entity";
import type { test_fx_lab_component_type } from "../01_types/components/test_fx_lab_component";

export const with_test_fx_lab =
    (test_fx_lab: test_fx_lab_component_type) =>
    (e: entity_type): entity_type => {
        e.components.test_fx_lab = test_fx_lab;
        return e;
    };
