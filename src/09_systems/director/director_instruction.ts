import type { entity_manager_definition } from "../../02_engine/entity_manager";
import type { rts2_director_instruction_target_type } from "../../01_types/rts2/rts2_director";
import { get_command_queue } from "../../03_helpers/dispatch/queue_helpers";

export type director_commands_type = NonNullable<ReturnType<typeof get_command_queue>>;

export type director_instruction_type = {
    id: string;
    target: rts2_director_instruction_target_type;
    execute: (manager: entity_manager_definition, team_id: string, commands: director_commands_type) => void;
};
