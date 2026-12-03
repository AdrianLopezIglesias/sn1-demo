import type { entity_type } from "../../01_types/entity";
import type { share_ledger_line_type } from "../../01_types/rts2/share";

// Everything she traded with one partner: units in and out, and each handover, newest first.
export type trade_partner_ledger_type = {
    partner_id: number;
    received: number;
    given: number;
    last_tick: number;
    lines: share_ledger_line_type[];
};

// Her ledger split by partner. The partner she traded with most recently comes first.
// Only the handovers of goods `shows` lets through count, in and out, and partners left without one are left out.
export function trade_ledger_by_partner(entity: entity_type, shows: (resource_id: string) => boolean = () => true): trade_partner_ledger_type[] {
    // Read from the newest line back, so each partner's lines come newest first, also within the same tick.
    const ledger = (entity.components.share_state?.ledger ?? []).filter((line) => shows(line.resource_id)).reverse();
    const by_partner = new Map<number, trade_partner_ledger_type>();
    for (const line of ledger) {
        let partner = by_partner.get(line.partner_id);
        if (partner === undefined) {
            partner = { partner_id: line.partner_id, received: 0, given: 0, last_tick: line.tick, lines: [] };
            by_partner.set(line.partner_id, partner);
        }
        if (line.side === "in") {
            partner.received = partner.received + 1;
        } else {
            partner.given = partner.given + 1;
        }
        partner.last_tick = Math.max(partner.last_tick, line.tick);
        partner.lines.push(line);
    }
    const partners = [...by_partner.values()];
    partners.sort((left, right) => right.last_tick - left.last_tick);
    return partners;
}

// Units of each good she got (in) and gave (out) in the handovers her ledger still keeps.
export type trade_counts_type = Map<string, { in: number; out: number }>;

export function trade_counts_by_resource(entity: entity_type, counts: trade_counts_type = new Map()): trade_counts_type {
    for (const line of entity.components.share_state?.ledger ?? []) {
        const count = counts.get(line.resource_id) ?? { in: 0, out: 0 };
        if (line.side === "in") count.in += 1;
        else count.out += 1;
        counts.set(line.resource_id, count);
    }
    return counts;
}

// Her trade history as tab-separated text, one block per partner, newest line first, ready to paste:
// tick, gave/got, good, her price, their price, book, balance before, balance after, trust.
// Only the handovers `shows` lets through, and with a partner_id only that partner.
export function trade_history_text(
    entity: entity_type,
    partner_id: number | null = null,
    shows: (resource_id: string) => boolean = () => true,
): string {
    const fixed = (value: number | undefined) => (value === undefined ? "" : value.toFixed(2));
    const out: string[] = [`worker ${entity.id} trades`];
    for (const partner of trade_ledger_by_partner(entity, shows)) {
        if (partner_id !== null && partner.partner_id !== partner_id) continue;
        out.push("");
        out.push(`partner ${partner.partner_id}\tgot ${partner.received}\tgave ${partner.given}`);
        out.push(["tick", "side", "good", "her", "their", "book", "balance_before", "balance_after", "trust"].join("\t"));
        for (const line of partner.lines) {
            const before = line.balance !== undefined && line.entry !== undefined ? line.balance - line.entry : undefined;
            out.push(
                [
                    String(line.tick),
                    line.side === "out" ? "gave" : "got",
                    line.resource_id,
                    fixed(line.priority),
                    fixed(line.partner_priority),
                    fixed(line.entry),
                    fixed(before),
                    fixed(line.balance),
                    fixed(line.trust),
                ].join("\t"),
            );
        }
        // The ledger keeps only her last lines (and a child starts with her mother's books): what the balance was before them.
        const oldest = partner.lines[partner.lines.length - 1];
        if (oldest?.balance !== undefined && oldest.entry !== undefined && Math.abs(oldest.balance - oldest.entry) >= 0.005) {
            out.push(["", "earlier", "not kept", "", "", "", "0.00", fixed(oldest.balance - oldest.entry), ""].join("\t"));
        }
    }
    return out.join("\n");
}
