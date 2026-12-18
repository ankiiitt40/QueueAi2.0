import crypto from 'crypto';

/**
 * Generate a random code verifier for PKCE
 * @returns {string}
 */
export const generateCodeVerifier = () => {
  return crypto.randomBytes(32).toString('base64url');
};

/**
 * Generate a code challenge from a verifier using S256
 * @param {string} verifier 
 * @returns {string}
 */
export const generateCodeChallenge = (verifier) => {
  const hash = crypto.createHash('sha256').update(verifier).digest();
  return hash.toString('base64url');
};

/**
 * Generate a random state for CSRF protection
 * @returns {string}
 */
export const generateState = () => {
  return crypto.randomBytes(16).toString('hex');
};
