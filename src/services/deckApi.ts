import type { Card, Suit } from "../types/blackjack";

export const DECK_BASE = "https://deckofcardsapi.com/api/deck";
export const DECK_COUNT = 6;

export class ApiError extends Error {
  readonly status: number;
  constructor(message: string, status = 0) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

interface RawCard {
  code?: string;
  value?: string;
  suit?: string;
  image?: string;
  images?: { svg?: string; png?: string };
}

const SUITS: Suit[] = ["SPADES", "HEARTS", "DIAMONDS", "CLUBS"];

export function normalizeCard(raw: RawCard): Card | null {
  if (!raw || typeof raw.code !== "string" || typeof raw.value !== "string") return null;
  const suit = SUITS.includes(raw.suit as Suit) ? (raw.suit as Suit) : "SPADES";
  return { code: raw.code, value: raw.value, suit, image: raw.images?.svg ?? raw.image ?? "https://deckofcardsapi.com/static/img/" + raw.code + ".svg" };
}

async function getJson(url: string, signal?: AbortSignal): Promise<{ success?: boolean; deck_id?: string; remaining?: number; cards?: RawCard[]; error?: string }> {
  let res: Response;
  try {
    res = await fetch(url, { signal });
  } catch (err) {
    if (err instanceof DOMException && err.name === "AbortError") throw err;
    throw new ApiError("Falha de conexão com a Deck of Cards API. Verifique sua internet.");
  }
  if (!res.ok) throw new ApiError("A Deck of Cards API respondeu com erro " + res.status + ".", res.status);
  const data = (await res.json()) as { success?: boolean; deck_id?: string; remaining?: number; cards?: RawCard[]; error?: string };
  if (data.success === false) throw new ApiError(data.error ? "A Deck of Cards API informou: " + data.error : "A Deck of Cards API não conseguiu atender ao pedido.");
  return data;
}

export async function newShuffledDeck(signal?: AbortSignal): Promise<{ deckId: string; remaining: number }> {
  const data = await getJson(DECK_BASE + "/new/shuffle/?deck_count=" + DECK_COUNT, signal);
  if (!data.deck_id) throw new ApiError("A Deck of Cards API não retornou um baralho.");
  return { deckId: data.deck_id, remaining: data.remaining ?? DECK_COUNT * 52 };
}

export async function shuffleDeck(deckId: string, signal?: AbortSignal): Promise<number> {
  const data = await getJson(DECK_BASE + "/" + encodeURIComponent(deckId) + "/shuffle/", signal);
  return data.remaining ?? DECK_COUNT * 52;
}

export async function drawCards(deckId: string, count: number, signal?: AbortSignal): Promise<{ cards: Card[]; remaining: number }> {
  const data = await getJson(DECK_BASE + "/" + encodeURIComponent(deckId) + "/draw/?count=" + count, signal);
  const cards = (data.cards ?? []).map(normalizeCard).filter((c): c is Card => c !== null);
  if (cards.length < count) throw new ApiError("O baralho não tinha cartas suficientes.");
  return { cards, remaining: data.remaining ?? 0 };
}
