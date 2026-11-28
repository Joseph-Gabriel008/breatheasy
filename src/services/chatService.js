/**
 * Send the recent conversation to the secure chat endpoint.
 * @param {{messages:Array<object>,aqi:object,profile:object,language:string}} payload
 * @param {{signal?:AbortSignal}} [options]
 * @returns {Promise<{reply:string,source:string,disclaimer:string}>}
 */
export async function requestChat(payload, { signal } = {}) {
  const response = await fetch('/api/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
    signal,
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(result.error || 'Unable to send your message');
    error.code = result.code || 'CHAT_FAILED';
    throw error;
  }
  return result;
}
