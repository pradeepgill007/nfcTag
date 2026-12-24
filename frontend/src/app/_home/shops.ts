// Made-up shops for the demos. wall, sign and glass colour the house in the
// street, theme is one of the tag page themes, icon is a path for <Line>.
export const SHOPS = [
  {
    de: 'Café',
    en: 'Café',
    name: 'Café Musterglück',
    theme: 'peach',
    icon: 'M4 9h13v6a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5zM17 10.5h1.5a2.5 2.5 0 0 1 0 5H17M8 2.5v3M12.5 2.5v3',
    wall: '#f7e3c5',
    sign: '#c9431b',
    glass: '#bfe6f2',
  },
  {
    de: 'Friseur',
    en: 'Hairdresser',
    name: 'Salon Musterschnitt',
    theme: 'rose',
    icon: 'M9 6a3 3 0 1 1-6 0 3 3 0 0 1 6 0zM9 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0zM8.3 8L20 19M8.3 16L20 5',
    wall: '#9ed8d0',
    sign: '#1f6f78',
    glass: '#e3f6f3',
  },
  {
    de: 'Blumen',
    en: 'Flowers',
    name: 'Blumen Musterstrauß',
    theme: 'mint',
    icon: 'M14.3 8a2.3 2.3 0 1 1-4.6 0 2.3 2.3 0 0 1 4.6 0zM12 5.7a2.6 2.6 0 1 1 2.2 1.5 2.6 2.6 0 1 1-.9 3.2 2.6 2.6 0 1 1-2.6 0 2.6 2.6 0 1 1-.9-3.2A2.6 2.6 0 1 1 12 5.7zM12 13v9M12 19c-3.5 0-5-1.7-5-4 3 0 5 1.5 5 4zM12 21c3 0 4.5-1.5 4.5-3.5-2.7 0-4.5 1.3-4.5 3.5z',
    wall: '#fbe8f0',
    sign: '#2f7a3e',
    glass: '#d8f0d0',
  },
  {
    de: 'Imbiss',
    en: 'Snack bar',
    name: 'Muster Imbiss',
    theme: 'butter',
    icon: 'M5 9l5 12.5h4L19 9zM5 9c0-2 1.5-3 3-2.7C8.5 4 10.5 3 12 4c1.5-1 3.5 0 4 2.3C17.5 6 19 7 19 9M9.5 14l5-2M11 18l4.5-2',
    wall: '#ffd98a',
    sign: '#c8321f',
    glass: '#fff1d0',
  },
  {
    de: 'Späti',
    en: 'Corner shop',
    name: 'Späti Musterecke',
    theme: 'periwinkle',
    icon: 'M10 2h4M10.5 2v5C10.5 9 8 10 8 13v7.5a1.5 1.5 0 0 0 1.5 1.5h5a1.5 1.5 0 0 0 1.5-1.5V13c0-3-2.5-4-2.5-6V2M8 14h8M8 18.5h8',
    wall: '#8e9bef',
    sign: '#2b2f8f',
    glass: '#dde1ff',
  },
  {
    de: 'Fahrräder',
    en: 'Bikes',
    name: 'Radwerk Muster',
    theme: 'aqua',
    icon: 'M9.5 16a4 4 0 1 1-8 0 4 4 0 0 1 8 0zM22.5 16a4 4 0 1 1-8 0 4 4 0 0 1 8 0zM5.5 16L9 8h6l3.5 8M9 8l4 8H5.5M13 16l3-6.5M7.5 5.5H10M15 8l-.7-3H17',
    wall: '#d9d3c7',
    sign: '#9a5b00',
    glass: '#d3e9ee',
  },
];

export type Shop = (typeof SHOPS)[number];

export const [CAFE, SALON] = SHOPS;
