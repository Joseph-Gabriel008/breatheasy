/**
 * Request a personalized plan from the serverless advice endpoint.
 * @param {{aqi:object,forecast:Array<object>,profile:object,language:string}} payload
 * @param {{signal?:AbortSignal}} [options]
 * @returns {Promise<{plan:object,source:string,disclaimer:string}>}
 */
export async function requestAdvice(payload, { signal } = {}) {
  const response = await fetch('/api/advice', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
    signal,
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(result.error || 'Unable to generate your plan');
    error.code = result.code || 'ADVICE_FAILED';
    throw error;
  }
  return result;
}
