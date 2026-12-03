import type { entity_type } from "../../01_types/entity";
import { trade_history_text } from "./rts2_trade_ledger";

// When the trades panel's "copy" button last copied, so it can read "copied" for a moment.
let copied_at = -Infinity;
const copied_shows_ms = 1500;

// Copies her trade history (see trade_history_text) to the clipboard. Also logs it to the console,
// so it can still be picked up where the clipboard is not allowed.
export function copy_trade_history(entity: entity_type, partner_id: number | null): void {
    const text = trade_history_text(entity, partner_id);
    console.info(text);
    copied_at = performance.now();
    void navigator.clipboard?.writeText(text).catch(() => undefined);
}

export function recently_copied_trades(): boolean {
    return performance.now() - copied_at < copied_shows_ms;
}
