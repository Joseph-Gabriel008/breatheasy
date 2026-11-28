export const ORIGIN = 'https://breatheeasy.test';

export function validAqi(overrides = {}) {
  return { usAqi: 72, pm25: 18, pm10: 34, no2: 12, o3: 40, co: 250, ...overrides };
}

export function validProfile(overrides = {}) {
  return {
    memberCount: 2,
    namedMembers: [
      { id: 'm1', name: 'Asha', age: 34, role: 'adult', sensitive: false },
      { id: 'm2', name: 'Ravi', age: 8, role: 'child', sensitive: true },
    ],
    childrenUnder5: false,
    schoolAge: true,
    elderly: false,
    pregnant: false,
    respiratorySensitive: true,
    commuteMode: 'bus',
    home: { purifier: true, sealedWindows: false, exhaust: true },
    budget: 'medium',
    language: 'en',
    alertThreshold: 100,
    ...overrides,
  };
}

export function validForecast() {
  return [
    { time: '2026-11-27T12:00', pm25: 16, usAqi: 68 },
    { time: '2026-11-27T13:00', pm25: 14, usAqi: 62 },
  ];
}

export function validAdvicePayload(overrides = {}) {
  return {
    aqi: validAqi(),
    forecast: validForecast(),
    profile: validProfile(),
    language: 'en',
    ...overrides,
  };
}

export function validChatPayload(overrides = {}) {
  return {
    messages: [{ role: 'user', content: 'Is outdoor play safe this evening?' }],
    aqi: validAqi(),
    profile: validProfile(),
    language: 'en',
    ...overrides,
  };
}

export function validPlan() {
  return {
    todayRisk: { level: 'moderate', reason: 'Sensitive people should take precautions.' },
    memberRisks: [
      { name: 'Asha', role: 'adult', riskLevel: 'moderate', reason: 'Current AQI is moderate.' },
      { name: 'Ravi', role: 'child', riskLevel: 'high', reason: 'Children can be more sensitive.' },
    ],
    outdoorWindows: [
      { start: '2026-11-27T12:00', end: '2026-11-27T13:00', label: 'Cleaner window' },
    ],
    schoolAdvice: 'Shorten strenuous play and watch for symptoms.',
    commuteAdvice: 'Use enclosed transport and avoid busy stops.',
    maskGuidance: 'A well-fitting N95 can reduce particles, not gases.',
    lowEmissionAlternatives: ['Combine errands', 'Use metro'],
    indoorHacks: {
      ventilation: ['Ventilate when outdoor AQI is lower.'],
      cleaning: ['Damp dust and mop.'],
      cooking: ['Use kitchen exhaust.'],
      filtration: ['Use a HEPA filter.'],
      plants: ['Plants do not replace HEPA filtration.'],
      diy: ['Avoid ozone generators.'],
      purifier: ['Match CADR to room size.'],
    },
    kidsAndElderlyCare: ['Reduce outdoor exertion for sensitive children.'],
    emergencyWarningSigns: ['Seek emergency help for severe breathing difficulty.'],
    whyThisAdvice: 'Based on AQI, forecast, and family sensitivities.',
    commuteTip: 'Check AQI before leaving.',
  };
}

export function makeRequest(
  payload,
  { method = 'POST', origin = ORIGIN, ip = '203.0.113.10', url, headers = {} } = {},
) {
  const body = typeof payload === 'string' ? payload : JSON.stringify(payload);
  const requestHeaders = new Headers({ 'Content-Type': 'application/json', ...headers });
  if (origin !== null) requestHeaders.set('Origin', origin);
  if (ip !== null) requestHeaders.set('x-forwarded-for', ip);
  return new Request(url || `${ORIGIN}/api/test`, {
    method,
    headers: requestHeaders,
    body: method === 'GET' || method === 'HEAD' ? undefined : body,
  });
}

export function geminiResponse(value, { status = 200, fenced = false } = {}) {
  const text = typeof value === 'string' ? value : JSON.stringify(value);
  return new Response(
    JSON.stringify({
      candidates: [
        { content: { parts: [{ text: fenced ? `\`\`\`json\n${text}\n\`\`\`` : text }] } },
      ],
    }),
    {
      status,
      headers: { 'Content-Type': 'application/json' },
    },
  );
}

export async function invoke(handler, request) {
  return handler(request, null);
}
