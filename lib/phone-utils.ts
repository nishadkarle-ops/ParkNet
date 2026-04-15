/**
 * Normalizes phone numbers by stripping non-numeric characters and returning the last 10 digits.
 * This ensures consistency across different input formats (e.g., +91, 0, or symbols).
 */
export function normalizePhone(phone: string): string {
    if (!phone) return '';
    // Remove all non-digits
    const cleaned = phone.replace(/\D/g, '');
    
    // Return last 10 digits
    return cleaned.slice(-10);
}
