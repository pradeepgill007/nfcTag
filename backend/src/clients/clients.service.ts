import {
  BadGatewayException,
  BadRequestException,
  Injectable,
  type OnModuleInit,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Error as MongooseError, type Model } from 'mongoose';
import {
  CLIENT_MODEL,
  DEFAULT_PLAN,
  newCode,
  type Client,
  type Plan,
  type Review,
} from './client.schema.js';
import { writeReviews } from './review-writer.js';

type Logo = { contentType: string; base64: string };

export interface PublicReviewApi {
  id: string;
  text: string;
}

export interface ReviewApi extends PublicReviewApi {
  used: boolean;
}

export interface ClientBaseApi {
  code: string;
  name: string;
  buttons: { label: string; url: string }[];
  theme: string;
  plan: Plan;
  active: boolean;
  logo?: Logo;
}

export interface PublicClientApi extends ClientBaseApi {
  reviews: PublicReviewApi[];
  backupReviews: PublicReviewApi[];
}

export interface ClientApi extends ClientBaseApi {
  reviews: ReviewApi[];
  category: string;
  subCategory: string;
  location: string;
  aiNotes: string;
}

export interface ClientSummaryApi {
  code: string;
  name: string;
  category: string;
  subCategory: string;
  plan: Plan;
  active: boolean;
  updatedAt: Date;
  unusedCount: number;
}

export interface ClientInput {
  name: string;
  category: string;
  subCategory: string;
  location: string;
  aiNotes: string;
  buttons: { label: string; url: string }[];
  theme?: string;
  plan?: Plan;
  active?: boolean;
  logo?: Logo | null;
}

// No `reviews`: the client form never touches the review list.
const FIELDS = [
  'name',
  'category',
  'subCategory',
  'location',
  'aiNotes',
  'buttons',
  'theme',
  'plan',
  'active',
  'logo',
] as const;

// The tap page shows 3 reviews; with fewer unused, used ones fill in.
const SHOWN = 3;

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

function toBase(doc: Client): ClientBaseApi {
  return {
    code: doc.code,
    name: doc.name,
    buttons: doc.buttons.map(({ label, url }) => ({ label, url })),
    theme: doc.theme,
    plan: doc.plan,
    active: doc.active,
    ...(doc.logo && {
      logo: {
        contentType: doc.logo.contentType,
        base64: Buffer.from(doc.logo.data).toString('base64'),
      },
    }),
  };
}

const toPublicReview = (r: Review): PublicReviewApi => ({
  id: String(r._id),
  text: r.text,
});

function shuffled<T>(items: T[]): T[] {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// The public tap page gets only what it shows: no used flags, no details.
// The reviews are picked here (up to 3 unused at random, used ones filling
// empty slots) so the stored page has them in its HTML and nothing moves on
// load. Each rebuild of the page, such as after a copy, picks again. Only the
// reviews plan sends any; the other plans keep theirs in the database.
function toPublic(doc: Client): PublicClientApi {
  const all = doc.plan === 'reviews' ? doc.reviews : [];
  const unused = all.filter((r) => !r.used);
  const used = all.filter((r) => r.used);
  const reviews = shuffled(unused).slice(0, SHOWN);
  return {
    ...toBase(doc),
    reviews: reviews.map(toPublicReview),
    backupReviews: shuffled(used)
      .slice(0, SHOWN - reviews.length)
      .map(toPublicReview),
  };
}

function toApi(doc: Client): ClientApi {
  return {
    ...toBase(doc),
    reviews: doc.reviews.map((r) => ({ ...toPublicReview(r), used: r.used })),
    category: doc.category ?? '',
    subCategory: doc.subCategory ?? '',
    location: doc.location ?? '',
    aiNotes: doc.aiNotes ?? '',
  };
}

const asBadRequest = (e: unknown) =>
  e instanceof MongooseError.ValidationError
    ? new BadRequestException(Object.values(e.errors).map((x) => x.message))
    : e;

@Injectable()
export class ClientsService implements OnModuleInit {
  constructor(@InjectModel(CLIENT_MODEL) private clients: Model<Client>) {}

  // Reviews used to be plain strings. Convert any left over before anything
  // reads them, through the raw driver so Mongoose never sees the old shape.
  // Finds nothing after the first boot.
  async onModuleInit() {
    await this.clients.db.asPromise();
    const old = await this.clients.collection
      .find(
        { 'reviews.0': { $type: 'string' } },
        { projection: { reviews: 1 } },
      )
      .toArray();
    for (const doc of old) {
      const reviews = (doc.reviews as unknown[]).map((r) =>
        typeof r === 'string' ? { text: r, used: false } : r,
      );
      // A format change, not an edit: keep updatedAt.
      await this.clients.updateOne(
        { _id: doc._id },
        { $set: { reviews } },
        { timestamps: false },
      );
    }
  }

  async findActive(code: string): Promise<PublicClientApi | null> {
    const doc = await this.clients.findOne({ code, active: true });
    return doc && { ...toPublic(doc), active: true };
  }

  async findAny(code: string): Promise<ClientApi | null> {
    const doc = await this.clients.findOne({ code });
    return doc && toApi(doc);
  }

  async list(): Promise<ClientSummaryApi[]> {
    const docs = await this.clients
      .find(
        {},
        'code name category subCategory plan active updatedAt reviews.used',
      )
      .sort({ name: 1 })
      .lean();
    return docs.map((d) => ({
      code: d.code,
      name: d.name,
      category: d.category ?? '',
      subCategory: d.subCategory ?? '',
      plan: d.plan ?? DEFAULT_PLAN,
      active: d.active,
      updatedAt: d.updatedAt,
      unusedCount: (d.reviews ?? []).filter((r) => !r.used).length,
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

  // Review changes are single atomic updates, so a customer's copy and an
  // admin action at the same moment can't overwrite each other.

  // Only flips an unused review; false when the client or review is unknown.
  async markUsed(code: string, id: string): Promise<boolean> {
    const { matchedCount } = await this.clients.updateOne(
      { code, 'reviews._id': id },
      { $set: { 'reviews.$[r].used': true } },
      {
        arrayFilters: [{ 'r._id': id, 'r.used': false }],
        // A customer's copy isn't an admin edit: keep updatedAt.
        timestamps: false,
      },
    );
    return matchedCount > 0;
  }

  // Asks the AI for a batch and saves it. Nothing is saved if the AI fails.
  async writeBatch(code: string): Promise<ClientApi | null> {
    const doc = await this.clients
      .findOne(
        { code },
        'name category subCategory location aiNotes reviews.text',
      )
      .lean();
    if (!doc) return null;
    let texts: string[];
    try {
      texts = await writeReviews(
        {
          name: doc.name,
          category: doc.category ?? '',
          subCategory: doc.subCategory ?? '',
          location: doc.location ?? '',
          aiNotes: doc.aiNotes ?? '',
        },
        doc.reviews.slice(-100).map((r) => r.text),
      );
    } catch (e) {
      throw new BadGatewayException(
        e instanceof Error ? e.message : 'The AI failed',
      );
    }
    const updated = await this.clients.findOneAndUpdate(
      { code },
      { $push: { reviews: { $each: texts.map((text) => ({ text })) } } },
      { returnDocument: 'after' },
    );
    return updated && toApi(updated);
  }

  async addReview(code: string, text: string): Promise<ClientApi | null> {
    try {
      const doc = await this.clients.findOneAndUpdate(
        { code },
        { $push: { reviews: { text } } },
        { returnDocument: 'after', runValidators: true },
      );
      return doc && toApi(doc);
    } catch (e) {
      throw asBadRequest(e);
    }
  }

  async deleteReview(code: string, id: string): Promise<ClientApi | null> {
    const doc = await this.clients.findOneAndUpdate(
      { code },
      { $pull: { reviews: { _id: id } } },
      { returnDocument: 'after' },
    );
    return doc && toApi(doc);
  }
}
