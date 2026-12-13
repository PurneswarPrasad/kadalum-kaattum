import { placeById } from "../data/places";
import { extractPlaceMentions } from "../lib/placeMentions";
import { buildSystemPrompt } from "../lib/tripBrief";
import type { ChatMessage, ChatResponse, UserLocation } from "../types";

declare const process: {
  env: Record<string, string | undefined>;
};

const OPENROUTER_URL = "https://openrouter.ai/api/v1/chat/completions";
const PRIMARY_MODEL = "nvidia/nemotron-3-ultra-550b-a55b:free";
const FALLBACK_MODEL = "nvidia/nemotron-3.5-lightning:free";
const SITE_URL = "https://kadalum-kaattum.vercel.app";
const APP_TITLE = "Kadalum Kaattum";
// Ultra reasons by default, and those tokens count against this budget.
// Leave enough for a short reply after the chain of thought.
const MAX_TOKENS = 4096;

function json(body: ChatResponse | { error: string }, status: number): Response {
  return Response.json(body, {
    status,
    headers: { "cache-control": "no-store" },
  });
}

export function GET(): Response {
  return json({ error: "Use POST." }, 405);
}

function parseMessages(value: unknown): ChatMessage[] | null {
  if (!Array.isArray(value)) return null;
  const turns: ChatMessage[] = [];
  for (const item of value.slice(-10)) {
    if (!item || typeof item !== "object") return null;
    const role = (item as { role?: unknown }).role;
    const content = (item as { content?: unknown }).content;
    if (role !== "user" && role !== "assistant") return null;
    if (typeof content !== "string") return null;
    const trimmed = content.trim();
    if (!trimmed) return null;
    turns.push({ role, content: trimmed.slice(0, 2000) });
  }
  return turns;
}

function parseUserLocation(value: unknown): UserLocation | undefined | null {
  if (value === undefined || value === null) return undefined;
  if (typeof value !== "object" || Array.isArray(value)) return null;
  const lat = (value as { lat?: unknown }).lat;
  const lng = (value as { lng?: unknown }).lng;
  if (typeof lat !== "number" || typeof lng !== "number") return null;
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  if (lat < -90 || lat > 90 || lng < -180 || lng > 180) return null;
  return { lat, lng };
}

function textFromUnknown(value: unknown): string {
  if (typeof value === "string") return value.trim();
  if (!Array.isArray(value)) return "";
  return value
    .map((part) => {
      if (typeof part === "string") return part;
      if (!part || typeof part !== "object") return "";
      const record = part as { text?: unknown; content?: unknown };
      if (typeof record.text === "string") return record.text;
      if (typeof record.content === "string") return record.content;
      return "";
    })
    .join("")
    .trim();
}

function readAssistantText(payload: unknown): string {
  if (!payload || typeof payload !== "object") return "";
  const choices = (payload as { choices?: unknown }).choices;
  if (!Array.isArray(choices) || choices.length === 0) return "";
  const first = choices[0];
  if (!first || typeof first !== "object") return "";
  const content = (first as { message?: { content?: unknown } }).message?.content;
  return textFromUnknown(content);
}

function readModel(payload: unknown): string {
  if (!payload || typeof payload !== "object") return "";
  const model = (payload as { model?: unknown }).model;
  return typeof model === "string" ? model.trim() : "";
}

async function complete(
  apiKey: string,
  model: string,
  messages: { role: string; content: string }[],
): Promise<{ ok: true; text: string; model: string } | { ok: false }> {
  try {
    const response = await fetch(OPENROUTER_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
        "HTTP-Referer": SITE_URL,
        "X-Title": APP_TITLE,
      },
      body: JSON.stringify({
        model,
        messages,
        temperature: 0.3,
        max_tokens: MAX_TOKENS,
        reasoning: { exclude: true },
      }),
      signal: AbortSignal.timeout(20_000),
    });

    if (!response.ok) {
      const detail = (await response.text()).slice(0, 240);
      console.error(`OpenRouter ${model} responded ${response.status}: ${detail}`);
      return { ok: false };
    }

    let payload: unknown;
    try {
      payload = await response.json();
    } catch {
      console.error(`OpenRouter ${model} returned a non-JSON body`);
      return { ok: false };
    }

    const text = readAssistantText(payload);
    if (!text) {
      const preview = JSON.stringify(payload).slice(0, 500);
      console.error(`OpenRouter ${model} returned an empty reply: ${preview}`);
      return { ok: false };
    }

    return { ok: true, text, model: readModel(payload) || model };
  } catch (error) {
    console.error(
      `OpenRouter ${model} request failed`,
      error instanceof Error ? error.message : "unknown",
    );
    return { ok: false };
  }
}

export async function POST(request: Request): Promise<Response> {
  const apiKey = process.env["OPENROUTER_API_KEY"]?.trim();
  if (!apiKey) {
    console.error("Ask Kochi is missing OPENROUTER_API_KEY");
    return json(
      { error: "Ask Kochi is not configured. The server is missing OPENROUTER_API_KEY." },
      500,
    );
  }

  let raw: string;
  try {
    raw = await request.text();
  } catch {
    return json({ error: "Send a JSON body with a messages array." }, 400);
  }
  if (raw.length > 80_000) {
    return json({ error: "That message is too long." }, 413);
  }

  let body: unknown;
  try {
    body = JSON.parse(raw) as unknown;
  } catch {
    return json({ error: "Send a JSON body with a messages array." }, 400);
  }
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return json({ error: "Send a JSON object with a messages array." }, 400);
  }

  const record = body as {
    messages?: unknown;
    selectedPlaceId?: unknown;
    clientTimeIst?: unknown;
    userLocation?: unknown;
  };
  const messages = parseMessages(record.messages);
  if (!messages || messages.length === 0 || messages[messages.length - 1]?.role !== "user") {
    return json({ error: "Send a question to Ask Kochi." }, 400);
  }

  let selectedPlaceId: string | undefined;
  if (record.selectedPlaceId !== undefined && record.selectedPlaceId !== null && record.selectedPlaceId !== "") {
    if (typeof record.selectedPlaceId !== "string") {
      return json({ error: "selectedPlaceId must be a string." }, 400);
    }
    if (placeById(record.selectedPlaceId)) selectedPlaceId = record.selectedPlaceId;
  }

  let clientTimeIst: string | undefined;
  if (record.clientTimeIst !== undefined && record.clientTimeIst !== null && record.clientTimeIst !== "") {
    if (typeof record.clientTimeIst !== "string") {
      return json({ error: "clientTimeIst must be a string." }, 400);
    }
    const clock = record.clientTimeIst.trim();
    if (clock) clientTimeIst = clock.slice(0, 80);
  }

  const userLocation = parseUserLocation(record.userLocation);
  if (userLocation === null) {
    return json({ error: "userLocation must be { lat, lng } in degrees." }, 400);
  }

  const modelMessages = [
    { role: "system", content: buildSystemPrompt({ selectedPlaceId, clientTimeIst, userLocation }) },
    ...messages,
  ];

  const primary = await complete(apiKey, PRIMARY_MODEL, modelMessages);
  const chosen = primary.ok ? primary : await complete(apiKey, FALLBACK_MODEL, modelMessages);
  if (!chosen.ok) {
    return json(
      { error: "The guide could not answer just now. Try again in a moment." },
      502,
    );
  }

  const extracted = extractPlaceMentions(chosen.text.slice(0, 4000));
  if (!extracted.text) {
    return json(
      { error: "The guide could not answer just now. Try again in a moment." },
      502,
    );
  }

  const payload: ChatResponse = {
    reply: extracted.text,
    model: chosen.model,
    mentionedPlaceIds: extracted.ids,
  };
  return json(payload, 200);
}
