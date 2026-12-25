import { randomInt } from 'node:crypto';
import { Schema, type Types } from 'mongoose';

export const CLIENT_MODEL = 'Client';

const alphabet = 'abcdefghijklmnopqrstuvwxyz0123456789';

export const newCode = (): string =>
  Array.from({ length: 6 }, () => alphabet[randomInt(36)]).join('');

// Same names, same order as frontend/src/lib/categories.ts.
export const CATEGORIES = [
  'Restaurant',
  'Döner & Imbiss',
  'Pizzeria',
  'Café',
  'Bakery',
  'Ice cream parlour',
  'Bar & pub',
  'Flower shop',
  'Späti & kiosk',
  'Grocery & supermarket',
  'Butcher',
  'Clothing store',
  'Phone shop & repair',
  'Optician',
  'Hairdresser',
  'Barber',
  'Beauty salon',
  'Nail salon',
  'Massage & wellness',
  'Tattoo studio',
  'Gym',
  'Car repair',
  'Tailor & dry cleaning',
  'Driving school',
  'Hotel & guesthouse',
  'Other',
] as const;

// Same names as THEMES in frontend/src/lib/themes.ts; colours in globals.css.
export const THEMES = [
  'pure-white',
  'soft-grey',
  'cool-slate',
  'warm-stone',
  'ivory',
  'cream',
  'sand',
  'butter',
  'peach',
  'coral',
  'rose',
  'blush-mauve',
  'lavender',
  'periwinkle',
  'sky',
  'aqua',
  'mint',
  'sage',
] as const;

// What a tap opens. Same names as PLANS in frontend/src/lib/plans.ts.
export const PLANS = ['google', 'page', 'reviews'] as const;
export type Plan = (typeof PLANS)[number];

// Clients saved before plans existed keep the page they had.
export const DEFAULT_PLAN: Plan = 'reviews';

export interface Review {
  _id: Types.ObjectId;
  text: string;
  used: boolean;
}

export interface Client {
  code: string;
  name: string;
  // Optional: documents saved before these fields existed lack them.
  category?: string;
  subCategory?: string;
  location?: string;
  aiNotes?: string;
  reviews: Review[];
  buttons: { label: string; url: string }[];
  logo?: { data: Buffer; contentType: string } | null;
  theme: (typeof THEMES)[number];
  plan: Plan;
  active: boolean;
  createdAt: Date;
  updatedAt: Date;
}

// http(s) only: blocks javascript: and other schemes in the tap page links
const isWebUrl = (v: string) => {
  try {
    return ['http:', 'https:'].includes(new URL(v).protocol);
  } catch {
    return false;
  }
};

const ButtonSchema = new Schema(
  {
    label: { type: String, trim: true, required: true, maxlength: 40 },
    url: {
      type: String,
      trim: true,
      required: true,
      validate: {
        validator: isWebUrl,
        message: 'Button links must start with http:// or https://',
      },
    },
  },
  { _id: false },
);

// used: a customer copied it, so the tap page stops offering it.
const ReviewSchema = new Schema({
  text: {
    type: String,
    trim: true,
    required: [true, 'Write the review text first'],
    maxlength: 1000,
  },
  used: { type: Boolean, default: false },
});

const LogoSchema = new Schema(
  {
    data: {
      type: Buffer,
      required: true,
      validate: {
        validator: (v: Buffer) => v.length <= 614400,
        message: 'Logo must be 600 KB or smaller',
      },
    },
    contentType: {
      type: String,
      required: true,
      enum: ['image/png', 'image/jpeg', 'image/webp'],
    },
  },
  { _id: false },
);

export const ClientSchema = new Schema<Client>(
  {
    code: {
      type: String,
      required: true,
      unique: true,
      immutable: true,
      trim: true,
    },
    name: { type: String, trim: true, required: true, maxlength: 100 },
    category: {
      type: String,
      trim: true,
      required: [true, 'Pick a category'],
      enum: {
        values: [...CATEGORIES],
        message: 'Pick a category from the list',
      },
    },
    subCategory: { type: String, trim: true, maxlength: 60 },
    location: { type: String, trim: true, maxlength: 100 },
    aiNotes: { type: String, trim: true, maxlength: 1000 },
    reviews: { type: [ReviewSchema] },
    buttons: { type: [ButtonSchema] },
    logo: { type: LogoSchema },
    theme: {
      type: String,
      enum: { values: [...THEMES], message: 'Pick a theme from the list' },
      default: 'mint',
    },
    plan: {
      type: String,
      enum: { values: [...PLANS], message: 'Pick a plan from the list' },
      default: DEFAULT_PLAN,
    },
    active: { type: Boolean, default: true },
  },
  { timestamps: true },
);
