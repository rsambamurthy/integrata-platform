/** RFC 4180 CSV; cells starting with = + - @ are prefixed with ' so spreadsheets don't run them as formulas (§5.1). */
export declare function toCsv(rows: (readonly (string | number | null | undefined)[])[]): string;
