export class rng_definition {
    private state: number;

    constructor(seed: number) {
        this.state = seed;
    }

    get_state(): number {
        return this.state;
    }

    set_state(state: number): void {
        this.state = state;
    }

    generate(min: number = 0, max: number = 1): number {
        if (this.state == 0) {
            this.state = 1;
        }
        const limit = 2147483647;
        const multiplier = 16807;
        this.state = (this.state * multiplier) % limit;
        const normalized = (this.state - 1) / (limit - 1);
        return min + normalized * (max - min);
    }
    generate_int(min: number = 0, max: number = 1): number {
        return Math.floor(this.generate(min, max + 1));
    }
}
