export function not(flag: boolean): boolean {
    const flag_is_true = flag === true;
    if (flag_is_true) {
        return false;
    }
    return true;
}
