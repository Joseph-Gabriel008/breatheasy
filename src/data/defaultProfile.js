export const DEFAULT_PROFILE = {
  memberCount: 3,
  namedMembers: [
    { id: 'member-parent', name: 'Parent', age: 34, role: 'adult', sensitive: false },
    { id: 'member-child', name: 'Child', age: 4, role: 'child', sensitive: true },
    { id: 'member-grandparent', name: 'Grandparent', age: 68, role: 'elderly', sensitive: false },
  ],
  childrenUnder5: true,
  schoolAge: false,
  elderly: true,
  pregnant: false,
  respiratorySensitive: false,
  commuteMode: 'car',
  home: { purifier: false, sealedWindows: false, exhaust: true },
  budget: 'low',
  language: 'en',
  alertThreshold: 100,
};

export const DEFAULT_LOCATION = {
  id: 'new-delhi',
  name: 'New Delhi',
  admin1: 'Delhi',
  country: 'India',
  latitude: 28.6139,
  longitude: 77.209,
};

export const DEFAULT_CHECKLIST = [
  { id: 'check-window', labelKey: 'checklist.item.window', completed: false },
  { id: 'check-commute', labelKey: 'checklist.item.commute', completed: false },
  { id: 'check-mask', labelKey: 'checklist.item.mask', completed: false },
  { id: 'check-mop', labelKey: 'checklist.item.mop', completed: false },
  { id: 'check-cooking', labelKey: 'checklist.item.cooking', completed: false },
  { id: 'check-purifier', labelKey: 'checklist.item.purifier', completed: false },
];
