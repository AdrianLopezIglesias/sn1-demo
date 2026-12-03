import { rts2_ticks_per_hour } from "../rts2/rts2_clock";

// A pending "advance N cycles" job. The main loop drains it in chunks, without drawing,
// so the tab stays responsive and a progress line can be shown between chunks.
const job = { total_ticks: 0, remaining_ticks: 0 };

export function start_fast_forward_cycles(cycles: number): number {
    const n = Math.max(0, Math.floor(cycles));
    const ticks = n * rts2_ticks_per_hour();
    job.total_ticks = ticks;
    job.remaining_ticks = ticks;
    return ticks;
}

export function cancel_fast_forward(): void {
    job.total_ticks = 0;
    job.remaining_ticks = 0;
}

export function fast_forward_active(): boolean {
    return job.remaining_ticks > 0;
}

/** Hands out up to `max` ticks from the pending job and marks them as done. */
export function take_fast_forward_ticks(max: number): number {
    const n = Math.min(max, job.remaining_ticks);
    job.remaining_ticks -= n;
    return n;
}

export function fast_forward_progress(): { done: number; total: number } {
    return { done: job.total_ticks - job.remaining_ticks, total: job.total_ticks };
}

// The main loop runs a fast-forward job in chunks of ticks. Systems that only answer the mouse and keyboard
// need one run per chunk, not one per tick: the input can't change until the next frame.
let chunk_number = 0;
let in_chunk = false;

export function run_fast_forward_chunk_ticks(run: () => void): void {
    chunk_number += 1;
    in_chunk = true;
    try {
        run();
    } finally {
        in_chunk = false;
    }
}

/** The chunk being run right now, or null outside fast-forward. */
export function current_fast_forward_chunk(): number | null {
    return in_chunk ? chunk_number : null;
}
