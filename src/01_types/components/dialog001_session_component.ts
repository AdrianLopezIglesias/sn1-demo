import type { dialog001_act_type } from "../dialog001/dialog001_act";
import type { dialog001_line_type } from "../dialog001/dialog001_line";
import type { dialog001_world_type } from "../dialog001/dialog001_fact";

export type dialog001_session_component_type = {
    worlds: Record<string, dialog001_world_type>;
    actor_ids: string[];
    actor_names: Record<string, string>;
    last_act: dialog001_act_type | null;
    next_speaker_id: string;
    lines: dialog001_line_type[];
    queued_lines: dialog001_line_type[];
    done: boolean;
    wait_ticks: number;
    selected_mind_key: string;
};
