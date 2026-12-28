import type { Card, Suit } from "../types/blackjack";

export function card(value: string, suit: Suit = "SPADES"): Card {
  const code = (value === "10" ? "0" : value[0]) + suit[0];
  return { code, value, suit, image: "https://deckofcardsapi.com/static/img/" + code + ".svg" };
}

export function raw(value: string, suit: Suit = "SPADES") {
  const c = card(value, suit);
  return { code: c.code, value, suit, image: c.image.replace(".svg", ".png"), images: { svg: c.image, png: c.image.replace(".svg", ".png") } };
}

export function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
}

/** Simula a Deck of Cards API: novo baralho, embaralhar e compras em sequência. */
export function deckServer(sequence: { value: string; suit?: Suit }[], options: { failFirst?: boolean } = {}) {
  let i = 0;
  let remaining = 312;
  let fail = options.failFirst ?? false;
  const calls: string[] = [];
  const fn = async (input: RequestInfo | URL) => {
    const url = String(input);
    calls.push(url);
    if (fail) {
      fail = false;
      return jsonResponse({}, 500);
    }
    if (url.includes("/new/shuffle/")) return jsonResponse({ success: true, deck_id: "abc123", remaining, shuffled: true });
    if (url.includes("/shuffle/")) {
      remaining = 312;
      return jsonResponse({ success: true, deck_id: "abc123", remaining });
    }
    if (url.includes("/draw/")) {
      const count = Number(new URL(url).searchParams.get("count"));
      const cards = [];
      for (let k = 0; k < count; k++) {
        const c = sequence[i % sequence.length];
        i++;
        cards.push(raw(c.value, c.suit ?? "SPADES"));
      }
      remaining -= count;
      return jsonResponse({ success: true, deck_id: "abc123", cards, remaining });
    }
    return jsonResponse({}, 404);
  };
  return { fn, calls };
}
