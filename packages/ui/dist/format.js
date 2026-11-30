/** Two-letter monogram: "VendorGate" → "VG", "Acme Supplier Portal" → "AS". */
export function monogram(name = 'Integrata') {
    const words = name.trim().split(/\s+/).filter(Boolean);
    if (words.length > 1)
        return (words[0][0] + words[1][0]).toUpperCase();
    const caps = name.match(/[A-Z]/g);
    return (caps && caps.length > 1 ? caps[0] + caps[1] : name.slice(0, 2)).toUpperCase();
}
/** "IN_PROGRESS" → "In progress". */
export const humanize = (s) => s.toLowerCase().replace(/_/g, ' ').replace(/^\w/, (c) => c.toUpperCase());
