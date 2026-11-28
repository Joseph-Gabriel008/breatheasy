import chatHandler from '../../api/chat.js';

/**
 * Netlify Functions v2 adapter for the air-quality chat assistant.
 * @param {Request} request
 * @returns {Promise<Response>}
 */
export default async function handler(request) {
  return chatHandler(request, null);
}
