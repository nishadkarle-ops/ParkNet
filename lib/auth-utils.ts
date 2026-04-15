import { scryptSync, randomBytes, timingSafeEqual } from 'crypto';

/**
 * Hash a password using scrypt
 * Returns string in format: salt:hash
 */
export function hashPassword(password: string): string {
    const salt = randomBytes(16).toString('hex');
    const hash = scryptSync(password, salt, 64).toString('hex');
    return `${salt}:${hash}`;
}

/**
 * Compare a password against a stored salt:hash string
 */
export function comparePassword(password: string, storedValue: string): boolean {
    const [salt, hash] = storedValue.split(':');
    if (!salt || !hash) return false;
    
    const hashToCompare = scryptSync(password, salt, 64);
    const originalHash = Buffer.from(hash, 'hex');
    
    return timingSafeEqual(hashToCompare, originalHash);
}
