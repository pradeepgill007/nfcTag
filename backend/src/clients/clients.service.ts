import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Error as MongooseError, type Model } from 'mongoose';
import { CLIENT_MODEL, newCode, type Client } from './client.schema.js';

type Logo = { contentType: string; base64: string };

export interface ClientApi {
  code: string;
  name: string;
  reviews: string[];
  buttons: { label: string; url: string }[];
  active: boolean;
  logo?: Logo;
}

export interface ClientSummaryApi {
  code: string;
  name: string;
  active: boolean;
  updatedAt: Date;
}

export interface ClientInput {
  name: string;
  reviews: string[];
  buttons: { label: string; url: string }[];
  active?: boolean;
  logo?: Logo | null;
}

const FIELDS = ['name', 'reviews', 'buttons', 'active', 'logo'] as const;

function toFields(input: Partial<ClientInput>) {
  const fields: Record<string, unknown> = {};
  for (const key of FIELDS) {
    if (!(key in input)) continue;
    const value = input[key];
    fields[key] =
      key === 'logo' && value
        ? {
            contentType: (value as Logo).contentType,
            data: Buffer.from((value as Logo).base64, 'base64'),
          }
        : value;
  }
  return fields;
}

function toApi(doc: Client): ClientApi {
  return {
    code: doc.code,
    name: doc.name,
    reviews: [...doc.reviews],
    buttons: doc.buttons.map(({ label, url }) => ({ label, url })),
    active: doc.active,
    ...(doc.logo && {
      logo: {
        contentType: doc.logo.contentType,
        base64: Buffer.from(doc.logo.data).toString('base64'),
      },
    }),
  };
}

const asBadRequest = (e: unknown) =>
  e instanceof MongooseError.ValidationError
    ? new BadRequestException(Object.values(e.errors).map((x) => x.message))
    : e;

@Injectable()
export class ClientsService {
  constructor(@InjectModel(CLIENT_MODEL) private clients: Model<Client>) {}

  async findActive(code: string): Promise<ClientApi | null> {
    const doc = await this.clients.findOne({ code, active: true });
    return doc && { ...toApi(doc), active: true };
  }

  async findAny(code: string): Promise<ClientApi | null> {
    const doc = await this.clients.findOne({ code });
    return doc && toApi(doc);
  }

  async list(): Promise<ClientSummaryApi[]> {
    const docs = await this.clients
      .find({}, 'code name active updatedAt')
      .sort({ name: 1 })
      .lean();
    return docs.map(({ code, name, active, updatedAt }) => ({
      code,
      name,
      active,
      updatedAt,
    }));
  }

  async create(input: ClientInput): Promise<ClientApi> {
    for (let attempt = 0; ; attempt++) {
      try {
        const doc = await this.clients.create({
          ...toFields(input),
          code: newCode(),
        });
        return toApi(doc);
      } catch (e) {
        const duplicate = (e as { code?: number }).code === 11000;
        if (!duplicate || attempt >= 4) throw asBadRequest(e);
      }
    }
  }

  async update(
    code: string,
    input: Partial<ClientInput>,
  ): Promise<ClientApi | null> {
    const doc = await this.clients.findOne({ code });
    if (!doc) return null;
    doc.set(toFields(input));
    try {
      return toApi(await doc.save());
    } catch (e) {
      throw asBadRequest(e);
    }
  }
}
