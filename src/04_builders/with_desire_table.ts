import type { entity_type } from "../01_types/entity";
import type { desire_row_type } from "../01_types/rts2/desire_table";

export const with_desire_table =
    (rows: readonly desire_row_type[]) =>
    (e: entity_type): entity_type => {
        const copied_rows: desire_row_type[] = [];
        for (const row of rows) {
            copied_rows.push({
                beneficiary_id: row.beneficiary_id,
                resource_ids: [...row.resource_ids],
                quantity: row.quantity,
                priority: row.priority,
                source: row.source,
            });
        }
        e.components.desire_table = {
            rows: copied_rows,
        };
        return e;
    };
