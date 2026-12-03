import { type system_type } from "../02_engine/tick_engine";
import { entity_manager_definition } from "../02_engine/entity_manager";
import { rng_definition } from "../02_engine/rng";

export class draw_animals_system_definition implements system_type {
    constructor(private ctx: CanvasRenderingContext2D) {}

    update(manager: entity_manager_definition, rng: rng_definition): void {
        const animals = manager.query(["animal", "location"]);

        this.ctx.fillStyle = "blue";
        for (let i = 0; i < animals.length; i++) {
            const animal = animals[i];
            if (!animal || !animal.components.location) {
                return;
            }
            this.ctx.fillRect(animal.components.location.x.value, animal.components.location.y.value, 10, 10);
        }
    }
}
