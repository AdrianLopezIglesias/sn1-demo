declare const goal_score_brand: unique symbol;

export type goal_score_type = number & { readonly [goal_score_brand]: void };

export function goal_score(n: number): goal_score_type {
    return n as goal_score_type;
}

export function higher_goal_score(a: goal_score_type, b: goal_score_type): goal_score_type {
    const a_is_higher = a >= b;
    if (a_is_higher) {
        return a;
    }
    return b;
}

// Standing idle is worth nothing: any goal with a score above 0 beats it.
export const idle_goal_score = goal_score(0);
