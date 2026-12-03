export type dispatch_log_channel_type = "command" | "event";
export type dispatch_log_op_type = "enqueue" | "run";

export type dispatch_log_entry_type = {
    tick: number;
    op: dispatch_log_op_type;
    channel: dispatch_log_channel_type;
    name: string;
    kind?: string;
    attention_ticks?: number;
    payload?: unknown;
};

const max_entries = 100;

const entries: dispatch_log_entry_type[] = [];
let last_tick = 0;

export function set_dispatch_log_tick(tick: number): void {
    last_tick = tick;
}

export function slim_dispatch_payload(payload: unknown): unknown {
    if (payload == null) return payload;
    if (typeof payload !== "object") return payload;
    if (Array.isArray(payload)) return `array(${payload.length})`;
    const out: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(payload as Record<string, unknown>)) {
        if (value == null || typeof value === "string" || typeof value === "number") {
            out[key] = value;
            continue;
        }
        if (typeof value === "boolean") {
            out[key] = value;
            continue;
        }
        if (Array.isArray(value)) {
            out[key] = `array(${value.length})`;
            continue;
        }
        out[key] = typeof value;
    }
    return out;
}

export function record_dispatch(entry: Omit<dispatch_log_entry_type, "tick"> & { tick?: number }): void {
    entries.push({
        tick: entry.tick ?? last_tick,
        op: entry.op,
        channel: entry.channel,
        name: entry.name,
        kind: entry.kind,
        attention_ticks: entry.attention_ticks,
        payload: slim_dispatch_payload(entry.payload),
    });
    if (entries.length > max_entries) {
        entries.splice(0, entries.length - max_entries);
    }
}

export function get_dispatch_log(limit = max_entries): dispatch_log_entry_type[] {
    const take = Math.max(1, Math.min(max_entries, limit));
    return entries.slice(-take);
}

export function clear_dispatch_log(): void {
    entries.length = 0;
}
