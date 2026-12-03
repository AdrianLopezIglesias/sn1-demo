import { test } from "node:test";
import { equal } from "node:assert/strict";
import { default_headless_sim_options, run_headless_rts2 } from "../../03_helpers/sim/headless_sim";
import { is } from "../../03_helpers/sn1/is";

test("headless_sim_runs_ticks_and_spawns_civilians", () => {
    const report = run_headless_rts2({
        ...default_headless_sim_options,
        ticks: 20,
        room_count: 8,
        board_width: 1600,
        board_height: 1600,
        units_per_team: 2,
    });
    const tick_count_is_twenty = is(report.ticks, "equal_to", 20);
    const has_civilians = is(report.civilians, "larger_than", 0);
    const has_bases = is(report.bases, "larger_than", 0);
    const market_is_off = is(report.market_system_enabled, "equal_to", false);
    const ledger_is_empty = is(report.market_ledger_lines, "equal_to", 0);
    equal(tick_count_is_twenty, true);
    equal(has_civilians, true);
    equal(has_bases, true);
    equal(market_is_off, true);
    equal(ledger_is_empty, true);
});
