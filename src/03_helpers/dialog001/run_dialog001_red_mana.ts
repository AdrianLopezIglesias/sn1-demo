import { create_dialog001_red_mana_session } from "./dialog001_scenario";
import { step_dialog001_talk } from "./dialog001_talk";
import type { dialog001_line_type } from "../../01_types/dialog001/dialog001_line";

export function run_dialog001_red_mana(): dialog001_line_type[] {
    const session = create_dialog001_red_mana_session();
    let guard = 0;
    while (!session.done && guard < 20) {
        const lines = step_dialog001_talk(session);
        session.lines.push(...lines);
        if (lines.length === 0) break;
        guard += 1;
    }
    return session.lines;
}
