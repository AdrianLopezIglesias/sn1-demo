import { type system_type } from "../02_engine/tick_engine";

export const win_condition_system: system_type = {
    update(manager) {
        const states = manager.query(["game_state"]);
        if (states.length === 0) return;

        const state = states[0].components.game_state!;
        if (state.status !== "in-progress") return;

        const players = manager.query(["player"]);
        const spawners = manager.query(["controllable", "spawner"]);

        let active_teams = 0;
        let last_active_team = null;

        for (const player of players) {
            const team_id = player.components.player!.team_id;

            let owned_spawners = 0;
            for (const spawner of spawners) {
                if (spawner.components.controllable!.owner === team_id) {
                    owned_spawners++;
                }
            }

            if (owned_spawners > 0) {
                active_teams++;
                last_active_team = team_id;
            }
        }

        // if (active_teams <= 1) {
        //     state.status = "finished";
        //     if (active_teams === 1) {
        //         console.log(`Game Finished! Team ${last_active_team} wins!`);
        //     } else {
        //         console.log(`Game Finished! It is a draw!`);
        //     }
        // }
    },
};
