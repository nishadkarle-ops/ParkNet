/**
 * Standardizes vehicle license plates to Indian format: AA-00-AA-0000
 */
export function formatPlate(value: string): string {
    // 1. Clean input: only alphanumeric
    const clean = value.replace(/[^A-Za-z0-9]/g, '').toUpperCase();
    
    // 2. Apply formatting: XX-00-XX-0000
    let formatted = '';
    for (let i = 0; i < clean.length && i < 10; i++) {
        if (i === 2 || i === 4 || i === 6) {
            formatted += '-';
        }
        formatted += clean[i];
    }
    
    return formatted;
}

/**
 * Validates if a license plate follows the basic Indian vehicle pattern
 */
export function isValidPlate(plate: string): boolean {
    // Regex for: 2 letters, 2 digits, 1-2 letters, 4 digits
    // Allows for both versions: KA-01-A-1234 or KA-01-AB-1234
    const regex = /^[A-Z]{2}-[0-9]{2}-[A-Z]{1,2}-[0-9]{4}$/;
    return regex.test(plate);
}

/**
 * Strips formatting for database storage or search comparison
 */
export function cleanPlate(plate: string): string {
    return plate.replace(/[^A-Za-z0-9]/g, '').toUpperCase();
}
