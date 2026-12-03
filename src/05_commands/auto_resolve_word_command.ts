import type { command_handler_type } from "./command_handler";
import { begin_word_resolve } from "../03_helpers/wordgrid/begin_word_resolve";
import { get_word_grid_champions } from "../03_helpers/wordgrid/get_word_grid";

export type auto_resolve_word_command_type = command_handler_type;

export const auto_resolve_word_command: auto_resolve_word_command_type = {
    execute(manager, rng, _tick, payload) {
        if (!payload || typeof payload.champion_id !== "string") return;
        if (typeof payload.word !== "string") return;
        const path = payload.path;
        if (!Array.isArray(path)) return;
        const champ = get_word_grid_champions(manager).find((e) => e.components.word_grid_champion!.champion_id === payload.champion_id)
            ?.components.word_grid_champion;
        if (!champ) return;
        const cells = path.filter(
            (p): p is { row: number; col: number } =>
                !!p &&
                typeof p === "object" &&
                typeof (p as { row?: unknown }).row === "number" &&
                typeof (p as { col?: unknown }).col === "number",
        );
        begin_word_resolve(manager, rng, champ, cells, payload.word);
    },
};
