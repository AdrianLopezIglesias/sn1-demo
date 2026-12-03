import { type entity_type } from "../01_types/entity";
import { type gender_type } from "../01_types/specific/gender";
import { type species_type } from "../01_types/specific/specie";

export const with_animal =
    (specie: species_type = "cat", gender: gender_type = "male") =>
    (e: entity_type): entity_type => {
        e.components.animal = { specie, gender };
        return e;
    };
