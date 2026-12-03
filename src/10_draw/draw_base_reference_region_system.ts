import type { system_type } from "../02_engine/tick_engine";
import type { entity_manager_definition } from "../02_engine/entity_manager";

export class draw_base_reference_region_system_definition implements system_type {
    constructor(private ctx: CanvasRenderingContext2D) {}

    update(_manager: entity_manager_definition): void {}
}
