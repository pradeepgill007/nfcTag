// Same names, same order as CATEGORIES in backend/src/clients/client.schema.ts.
// "Other" isn't in a group: the form adds it after the groups.
export const CATEGORY_GROUPS: { label: string; options: string[] }[] = [
  {
    label: 'Food & drink',
    options: [
      'Restaurant',
      'Döner & Imbiss',
      'Pizzeria',
      'Café',
      'Bakery',
      'Ice cream parlour',
      'Bar & pub',
    ],
  },
  {
    label: 'Shops',
    options: [
      'Flower shop',
      'Späti & kiosk',
      'Grocery & supermarket',
      'Butcher',
      'Clothing store',
      'Phone shop & repair',
      'Optician',
    ],
  },
  {
    label: 'Beauty & care',
    options: [
      'Hairdresser',
      'Barber',
      'Beauty salon',
      'Nail salon',
      'Massage & wellness',
      'Tattoo studio',
    ],
  },
  {
    label: 'Services',
    options: [
      'Gym',
      'Car repair',
      'Tailor & dry cleaning',
      'Driving school',
      'Hotel & guesthouse',
    ],
  },
];
