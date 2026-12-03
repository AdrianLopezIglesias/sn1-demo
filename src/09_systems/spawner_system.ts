import { type system_type } from "../02_engine/tick_engine";
import { sim_config } from "../../sim_config";

export const spawner_system: system_type = {
    update(manager, rng, tick) {
        if (manager.query(["rts2_dock"]).length > 0) return;
        const queues = manager.query(["command_queue"]);
        if (queues.length === 0) return;

        const queue = queues[0].components.command_queue!;
        const spawners = manager.query(["location", "controllable", "spawner"]);

        const units = manager.query(["team", "hp"]);
        const team_counts = new Map<string, number>();

        for (const unit of units) {
            const team_id = unit.components.team!.id;
            team_counts.set(team_id, (team_counts.get(team_id) || 0) + 1);
        }

        const base_counts = new Map<string, number>();
        for (const base of spawners) {
            const ctrl = base.components.controllable!;
            if (ctrl.owner && !ctrl.conversion) {
                base_counts.set(ctrl.owner, (base_counts.get(ctrl.owner) || 0) + 1);
            }
        }

        // Local player team (ally) when in attention mode
        let ally_team: string | null = null;
        if (sim_config.attention.enabled) {
            const players = manager.query(["player", "keyboard_input"]);
            if (players.length > 0) {
                ally_team = players[0].components.player!.team_id;
            } else {
                const any_p = manager.query(["player"]);
                if (any_p.length > 0) ally_team = any_p[0].components.player!.team_id;
            }
        }

        for (const base of spawners) {
            const ctrl = base.components.controllable!;
            const spawner = base.components.spawner!;
            const loc = base.components.location!;

            if (!ctrl.owner || ctrl.conversion) continue;

            const current_army_size = team_counts.get(ctrl.owner) || 0;
            const owned_bases = base_counts.get(ctrl.owner) || 1;

            let max_army: number;
            if (sim_config.attention.enabled) {
                const is_ally = ally_team !== null && ctrl.owner === ally_team;
                if (is_ally) {
                    max_army = Math.min(owned_bases * sim_config.attention.ally_units_per_base, sim_config.attention.ally_max_units);
                } else {
                    // Enemies share a high global cap (bases + waves)
                    max_army = sim_config.attention.max_enemies;
                }
            } else {
                max_army = owned_bases * sim_config.units_per_base;
            }

            if (current_army_size >= max_army) continue;

            if (tick - spawner.last_spawn_tick >= spawner.interval_ticks) {
                spawner.last_spawn_tick = tick;

                let final_unit_id = spawner.unit_id;

                if (final_unit_id === "basic") {
                    const roll = rng.generate_int(1, 100);
                    // Healers rare — they were dominating sustain
                    if (roll <= 4) final_unit_id = "healer";
                    else if (roll <= 18) final_unit_id = "tank";
                }

                // Slight offset so units don't stack on the node
                const ox = rng.generate(-24, 24);
                const oy = rng.generate(-24, 24);

                queue.commands.push({
                    action: "spawn_unit_at",
                    payload: {
                        team_id: ctrl.owner,
                        x: loc.x.value + ox,
                        y: loc.y.value + oy,
                        unit_id: final_unit_id,
                    },
                });

                team_counts.set(ctrl.owner, current_army_size + 1);
            }
        }
    },
};
