import adviceHandler from '../../api/advice.js';

/**
 * Netlify Functions v2 adapter for personalized air-quality advice.
 * @param {Request} request
 * @returns {Promise<Response>}
 */
export default async function handler(request) {
  return adviceHandler(request, null);
}
