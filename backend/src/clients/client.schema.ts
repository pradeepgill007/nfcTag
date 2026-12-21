import { randomInt } from 'node:crypto';
import { Schema } from 'mongoose';

export const CLIENT_MODEL = 'Client';

const alphabet = 'abcdefghijklmnopqrstuvwxyz0123456789';

export const newCode = (): string =>
  Array.from({ length: 6 }, () => alphabet[randomInt(36)]).join('');

export interface Client {
  code: string;
  name: string;
  reviews: string[];
  buttons: { label: string; url: string }[];
  logo?: { data: Buffer; contentType: string } | null;
  active: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const isHttps = (v: string) => {
  try {
    return new URL(v).protocol === 'https:';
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
        validator: isHttps,
        message: 'Button links must start with https://',
      },
    },
  },
  { _id: false },
);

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
    reviews: {
      type: [{ type: String, trim: true, required: true, maxlength: 1000 }],
      validate: {
        validator: (v: string[]) => v.length <= 3,
        message: 'At most 3 reviews',
      },
    },
    buttons: { type: [ButtonSchema] },
    logo: { type: LogoSchema },
    active: { type: Boolean, default: true },
  },
  { timestamps: true },
);
