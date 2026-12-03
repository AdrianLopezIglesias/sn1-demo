export function any_of(...facts: boolean[]): boolean {
    let any_fact_is_true = false;
    for (const fact of facts) {
        any_fact_is_true = any_fact_is_true || fact;
    }
    return any_fact_is_true;
}

export function all_of(...facts: boolean[]): boolean {
    let every_fact_is_true = true;
    for (const fact of facts) {
        every_fact_is_true = every_fact_is_true && fact;
    }
    return every_fact_is_true;
}
