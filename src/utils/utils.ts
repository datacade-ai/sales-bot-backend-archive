export function arrayToCommaSeparatedString(arr: any): string {
    if (!Array.isArray(arr)) {
        throw new TypeError('Input should be an array of strings');
    }
    return arr.join(',');
}

export function commaSeparatedStringToArray(str: string): string[] {
    if (typeof str !== 'string') {
        throw new TypeError('Input should be a string');
    }
    return str.split(',').map(item => item.trim());
}
