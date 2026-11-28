export const validProfile = {
  memberCount: 2,
  namedMembers: [
    { id: 'asha', name: 'Asha', age: 2, role: 'infant', sensitive: true },
    { id: 'ravi', name: 'Ravi', age: 34, role: 'adult', sensitive: false },
  ],
  childrenUnder5: true,
  schoolAge: false,
  elderly: false,
  pregnant: false,
  respiratorySensitive: true,
  commuteMode: 'car',
  home: { purifier: true, sealedWindows: true, exhaust: true },
  budget: 'medium',
  language: 'en',
  alertThreshold: 100,
};

export const validAqi = {
  time: '2026-11-01T08:00:00Z',
  usAqi: 120,
  pm25: 42,
  pm10: 80,
  no2: 25,
  o3: 0.04,
  co: 0.4,
};

export const forecast = [
  { time: '2026-11-01T06:00:00Z', usAqi: 60, pm25: 20 },
  { time: '2026-11-01T07:00:00Z', usAqi: 55, pm25: 18 },
  { time: '2026-11-01T08:00:00Z', usAqi: 130, pm25: 45 },
  { time: '2026-11-01T09:00:00Z', usAqi: 160, pm25: 55 },
  { time: '2026-11-01T10:00:00Z', usAqi: 45, pm25: 12 },
];

export function advicePayload() {
  return {
    aqi: validAqi,
    forecast,
    profile: structuredClone(validProfile),
    language: 'en',
  };
}

export function chatPayload() {
  return {
    messages: [
      { role: 'user', content: 'Is it safe for my child to play outside?' },
      { role: 'assistant', content: 'Check the current AQI and your child’s symptoms.' },
    ],
    aqi: validAqi,
    profile: structuredClone(validProfile),
    language: 'en',
  };
}
