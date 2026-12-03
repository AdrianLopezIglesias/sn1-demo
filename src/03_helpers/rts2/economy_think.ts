export const economy_think_ticks = 40;

export function should_refresh_economy(tick: number, entity_id: number): boolean {
    return (tick + entity_id) % economy_think_ticks === 0;
}
