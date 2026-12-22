import OpenAI from 'openai';

// Reviews per button press. Raising it is a one-line change.
export const BATCH_SIZE = 5;
const MAX_LENGTH = 250;

export interface ReviewDetails {
  name: string;
  category: string;
  subCategory: string;
  location: string;
  aiNotes: string;
}

const INSTRUCTIONS = `Write ${BATCH_SIZE} Google reviews in German for the business in the input, each from a different happy customer.
- Casual, with mixed tone and length. At most 3 sentences and about 100 to 150 characters each.
- First person, with varied openings and wording.
- Use only facts from the business details. Never invent dishes, prices, staff names or events.
- No emojis, no hashtags, no star ratings written in the text, and no mention of AI.
- Don't repeat or closely paraphrase any of the earlier reviews.`;

const FORMAT = {
  type: 'json_schema',
  name: 'reviews',
  strict: true,
  schema: {
    type: 'object',
    properties: { reviews: { type: 'array', items: { type: 'string' } } },
    required: ['reviews'],
    additionalProperties: false,
  },
} as const;

// Made on first use, so a missing OPENAI_API_KEY is reported by the boot
// check in app.module.ts, not by the SDK while modules load.
let openai: OpenAI | undefined;

const sameText = (text: string) => text.toLowerCase();

// Sends only business details and earlier review texts, nothing about
// customers.
export async function writeReviews(
  details: ReviewDetails,
  earlier: string[],
): Promise<string[]> {
  // Up to 2 tries of 5 minutes, but the admin's request gives up after 5.
  openai ??= new OpenAI({ timeout: 300_000, maxRetries: 1 });
  const response = await openai.responses.create({
    model: 'gpt-6-luna',
    reasoning: { effort: 'low' },
    instructions: INSTRUCTIONS,
    input: JSON.stringify({ business: details, earlierReviews: earlier }),
    text: { format: FORMAT },
  });
  if (response.status === 'incomplete') {
    throw new Error('The AI stopped before finishing. Try again.');
  }

  // A refusal has no output text, so it ends up as "no usable reviews".
  const { reviews } = JSON.parse(response.output_text || '{}') as {
    reviews?: unknown;
  };
  const seen = new Set(earlier.map(sameText));
  const texts: string[] = [];
  for (const review of Array.isArray(reviews) ? reviews : []) {
    if (typeof review !== 'string') continue;
    const text = review.trim();
    if (!text || text.length > MAX_LENGTH || seen.has(sameText(text))) {
      continue;
    }
    seen.add(sameText(text));
    texts.push(text);
    if (texts.length === BATCH_SIZE) break;
  }
  if (!texts.length) throw new Error('The AI returned no usable reviews');
  return texts;
}
