import type { entity_manager_definition } from "../02_engine/entity_manager";
import type { entity_type } from "../01_types/entity";
import type { rts2_resource_id_type } from "../01_types/rts2/rts2_resource_id";
import type { share_ledger_line_type } from "../01_types/rts2/share";
import { get_rts2_resource } from "../07_data/resources/resource_catalog";
import { get_asset_image } from "../12_assets/asset_registry";
import { trade_ledger_by_partner } from "../03_helpers/rts2/rts2_trade_ledger";
import { bottom_line_with, trust_in } from "../03_helpers/rts2/rts2_share";
import { unit_is_dead } from "../03_helpers/hp/unit_is_dead";
import { list_filter_allows, list_filter_is_on, list_filter_label, no_list_filter, type list_filter_type } from "../03_helpers/rts2/rts2_world_board";

const line_h = 14;
const partner_gap = 6;
const icon = 11;
const given_color = "#d49a7a";
const received_color = "#9ac48a";
// Her numbers in blue and the partner's in green, in the same two columns as the trust numbers above them.
const her_color = "#7aa8d4";
const partner_color = "#8ac47a";

// A priority with one decimal, or a dash for lines written before priorities were kept.
function priority_text(priority: number | undefined): string {
    return priority === undefined ? "-" : priority.toFixed(1);
}

// A signed worth with one decimal (+ for got, - for gave), or a dash for lines written before it was kept.
function signed_text(value: number | undefined, digits = 1): string {
    if (value === undefined) return "-";
    const text = value.toFixed(digits);
    return value > 0 ? `+${text}` : text;
}

// How one handover moved her balance: the balance before it, then after it ("-3.4 → +22.4").
// Before is after minus the book entry, so each line is the one before plus its book value.
function balance_step_text(balance: number | undefined, entry: number | undefined): string {
    if (balance === undefined || entry === undefined) return "-";
    return `${signed_text(balance - entry)} → ${signed_text(balance)}`;
}

// The text cut with an ellipsis so it fits in `room` pixels, in the current font.
function fit_text(ctx: CanvasRenderingContext2D, text: string, room: number): string {
    if (ctx.measureText(text).width <= room) return text;
    let cut = text;
    while (cut.length > 1 && ctx.measureText(cut + "…").width > room) cut = cut.slice(0, -1);
    return cut + "…";
}

// How much her balance moved between an older shown line and the next newer one, through lines not shown
// (other goods hidden by a filter). Null when the two lines chain up, or a line predates the balance column.
function line_gap(newer: share_ledger_line_type, older: share_ledger_line_type | undefined): number | null {
    if (older === undefined || newer.balance === undefined || newer.entry === undefined || older.balance === undefined) return null;
    const gap = newer.balance - newer.entry - older.balance;
    return Math.abs(gap) >= 0.005 ? gap : null;
}

// With no partner picked, each partner block shows only her last this many trades.
const trades_per_partner = 5;

// Left edges of the text columns: tick, gave or got, the good's icon and name.
const tick_left = 0;
const side_left = 46;
const icon_left = 74;
const name_left = 88;
// Right edges of the number columns, from the panel's right edge: her priority, their priority, the book entry, the balance step, trust.
const her_priority_right = 190;
const their_priority_right = 160;
const entry_right = 122;
const balance_right = 20;

function draw_resource_icon(ctx: CanvasRenderingContext2D, resource_id: rts2_resource_id_type, x: number, mid_y: number): void {
    const def = get_rts2_resource(resource_id);
    const y = mid_y - icon / 2;
    ctx.fillStyle = def?.fill_color ?? "#c8b090";
    ctx.fillRect(x, y, icon, icon);
    const img = def?.icon ? get_asset_image(def.icon) : undefined;
    if (img) {
        ctx.drawImage(img, x, y, icon, icon);
    }
}

// The selected worker's trades, one block per partner, the most recent partner first.
// Each block opens with the partner, how many units went each way, her balance with him (got - gave, in worth, blue)
// and her trust in him (green), like the boxes on the unit rows,
// then one line per handover, newest first: the tick, gave or got, the resource,
// what the unit was worth to her (blue) and to the partner (green) right before it moved,
// what it wrote in her books (+ got, - gave: her price), how it moved her balance (before → after), and her trust after it.
// The balance is the running sum of the book column: each line's "before" is the line under it's "after".
// With a partner_id, only that partner's block. With a list filter, only the handovers of the goods her resource list shows, both ways. Stops at `bottom` and says how many lines it left out.
export function draw_rts2_trade_ledger(
    ctx: CanvasRenderingContext2D,
    manager: entity_manager_definition,
    unit: entity_type,
    x: number,
    y: number,
    w: number,
    bottom: number,
    partner_id: number | null = null,
    scope: { shows: (resource_id: string) => boolean; on: boolean; label: string } = { shows: () => true, on: false, label: "" },
): void {
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    const partners = trade_ledger_by_partner(unit, scope.shows).filter((p) => partner_id === null || p.partner_id === partner_id);
    // Every partner shows only her last few trades; a picked partner shows them all.
    const max_lines = partner_id === null ? trades_per_partner : Infinity;
    let row_y = y + line_h / 2;
    if (partners.length === 0) {
        ctx.font = "10px sans-serif";
        ctx.fillStyle = "#6a5a48";
        const good = scope.on ? ` of ${scope.label}` : "";
        const partner = partner_id === null ? "" : ` with #${partner_id}`;
        ctx.fillText(`no trades${good}${partner} yet`, x, row_y);
        return;
    }
    // Column captions over the two number columns.
    ctx.font = "9px sans-serif";
    ctx.textAlign = "right";
    ctx.fillStyle = "#6a5a48";
    ctx.fillText("her · their", x + w - their_priority_right, row_y);
    ctx.fillText("book", x + w - entry_right, row_y);
    ctx.fillText("balance", x + w - balance_right, row_y);
    ctx.fillText("trust", x + w, row_y);
    ctx.textAlign = "left";
    row_y += line_h;
    let hidden = 0;
    for (const partner of partners) {
        const fits_header = row_y + line_h * 2 <= bottom;
        if (!fits_header) {
            hidden = hidden + partner.lines.length;
            continue;
        }
        const other = manager.get(partner.partner_id);
        const gone = other === undefined || unit_is_dead(other);
        ctx.font = "700 11px sans-serif";
        ctx.fillStyle = gone ? "#6a5a48" : "#f0e6d4";
        ctx.fillText(`#${partner.partner_id}${gone ? " (gone)" : ""}`, x, row_y);
        ctx.font = "10px sans-serif";
        ctx.fillStyle = received_color;
        ctx.fillText(`got ${partner.received}`, x + 92, row_y);
        ctx.fillStyle = given_color;
        ctx.fillText(`gave ${partner.given}`, x + 140, row_y);
        // Blue is her balance with the partner (got - gave, in worth; below 0 the partner owes her),
        // green her trust in him (how far below 0 she lets that balance go), like the boxes on the unit rows.
        ctx.fillStyle = "#f0e6d4";
        ctx.textAlign = "right";
        ctx.fillText(signed_text(bottom_line_with(unit, partner.partner_id)), x + w - balance_right, row_y);
        ctx.fillText(String(Math.round(trust_in(unit, partner.partner_id))), x + w, row_y);
        ctx.textAlign = "left";
        row_y += line_h;
        const shown_lines = partner.lines.slice(0, max_lines);
        for (let index = 0; index < shown_lines.length; index++) {
            const line = shown_lines[index]!;
            const fits_line = row_y + line_h / 2 <= bottom - line_h;
            if (!fits_line) {
                hidden = hidden + 1;
                continue;
            }
            const gave = line.side === "out";
            ctx.font = "10px sans-serif";
            ctx.fillStyle = "#9a8a78";
            ctx.fillText(`t ${line.tick}`, x + tick_left, row_y);
            ctx.fillStyle = gave ? given_color : received_color;
            ctx.fillText(gave ? "gave" : "got", x + side_left, row_y);
            draw_resource_icon(ctx, line.resource_id, x + icon_left, row_y);
            ctx.fillStyle = "#d4c4b0";
            const name_room = w - her_priority_right - 24 - name_left;
            ctx.fillText(fit_text(ctx, get_rts2_resource(line.resource_id)?.name ?? line.resource_id, name_room), x + name_left, row_y);
            ctx.textAlign = "right";
            ctx.fillStyle = her_color;
            ctx.fillText(priority_text(line.priority), x + w - her_priority_right, row_y);
            ctx.fillStyle = partner_color;
            ctx.fillText(priority_text(line.partner_priority), x + w - their_priority_right, row_y);
            ctx.fillStyle = gave ? given_color : received_color;
            ctx.fillText(signed_text(line.entry), x + w - entry_right, row_y);
            ctx.fillStyle = "#d4c4b0";
            ctx.fillText(balance_step_text(line.balance, line.entry), x + w - balance_right, row_y);
            ctx.fillStyle = "#9a8a78";
            ctx.fillText(line.trust === undefined ? "-" : String(Math.round(line.trust)), x + w, row_y);
            ctx.textAlign = "left";
            row_y += line_h;
            // With a filter on, trades of other goods with this partner are hidden, but they still moved her balance.
            // One gray line between two shown ones says by how much, so the balance chain still adds up.
            const older = shown_lines[index + 1];
            const hidden_move = line_gap(line, older);
            if (hidden_move !== null && row_y + line_h / 2 <= bottom - line_h) {
                ctx.font = "10px sans-serif";
                ctx.fillStyle = "#6a5a48";
                ctx.fillText("other goods, hidden by the filter", x + side_left, row_y);
                ctx.textAlign = "right";
                ctx.fillText(signed_text(hidden_move), x + w - entry_right, row_y);
                ctx.fillText(`${signed_text(older!.balance)} → ${signed_text(older!.balance! + hidden_move)}`, x + w - balance_right, row_y);
                ctx.textAlign = "left";
                row_y += line_h;
            }
        }
        // Her oldest kept line rarely starts at 0: the ledger keeps only her last share_ledger_max_lines handovers,
        // and a child starts with a copy of her mother's books. One line says what the balance was before the kept lines.
        // Past the last few trades: how many older ones there are, and where they left the balance.
        const older_count = partner.lines.length - shown_lines.length;
        const oldest = shown_lines[shown_lines.length - 1];
        const carried = oldest?.balance !== undefined && oldest.entry !== undefined ? oldest.balance - oldest.entry : 0;
        const shows_carried = (older_count > 0 || (!scope.on && Math.abs(carried) >= 0.05)) && row_y + line_h / 2 <= bottom - line_h;
        if (shows_carried) {
            ctx.font = "10px sans-serif";
            ctx.fillStyle = "#6a5a48";
            const label = older_count > 0 ? `… ${older_count} older trades · pick #${partner.partner_id} to see all` : "earlier trades, not kept in the ledger";
            ctx.fillText(label, x + side_left, row_y);
            ctx.textAlign = "right";
            ctx.fillStyle = "#d4c4b0";
            ctx.fillText(older_count > 0 ? `→ ${signed_text(carried)}` : `0.0 → ${signed_text(carried)}`, x + w - balance_right, row_y);
            ctx.textAlign = "left";
            row_y += line_h;
        }
        row_y += partner_gap;
    }
    if (hidden > 0) {
        ctx.font = "10px sans-serif";
        ctx.fillStyle = "#6a5a48";
        ctx.fillText(`… ${hidden} more`, x, Math.min(row_y, bottom - line_h / 2));
    }
}
