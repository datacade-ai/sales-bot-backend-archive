export function arrayToCommaSeparatedString(arr: any): string {
    if (!Array.isArray(arr)) {
        throw new TypeError('Input should be an array of strings');
    }
    return arr.join(',');
}