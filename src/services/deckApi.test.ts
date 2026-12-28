import { describe, expect, it, vi } from "vitest";
import { ApiError, drawCards, newShuffledDeck, normalizeCard, shuffleDeck } from "./deckApi";
import { jsonResponse, raw } from "../test/fixtures";

describe("deckApi", () => {
  it("cria um baralho embaralhado com 6 decks", async () => {
    const f = vi.fn().mockResolvedValue(jsonResponse({ success: true, deck_id: "xyz", remaining: 312 }));
    vi.stubGlobal("fetch", f);
    await expect(newShuffledDeck()).resolves.toEqual({ deckId: "xyz", remaining: 312 });
    expect(f.mock.calls[0][0]).toBe("https://deckofcardsapi.com/api/deck/new/shuffle/?deck_count=6");
  });

  it("reembaralha um baralho existente", async () => {
    const f = vi.fn().mockResolvedValue(jsonResponse({ success: true, remaining: 312 }));
    vi.stubGlobal("fetch", f);
    await expect(shuffleDeck("xyz")).resolves.toBe(312);
    expect(f.mock.calls[0][0]).toContain("/xyz/shuffle/");
  });

  it("compra cartas e normaliza", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(jsonResponse({ success: true, cards: [raw("ACE", "HEARTS"), raw("10", "CLUBS")], remaining: 310 })));
    const r = await drawCards("xyz", 2);
    expect(r.remaining).toBe(310);
    expect(r.cards[0]).toMatchObject({ value: "ACE", suit: "HEARTS" });
    expect(r.cards[0].image).toContain(".svg");
    expect(r.cards[1].code).toBe("0C");
  });

  it("normaliza cartas sem imagem e descarta inválidas", () => {
    expect(normalizeCard({ code: "KS", value: "KING", suit: "SPADES" })?.image).toContain("KS.svg");
    expect(normalizeCard({ code: "KS" })).toBeNull();
  });

  it("falha quando vêm menos cartas que o pedido", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(jsonResponse({ success: true, cards: [raw("2")], remaining: 0 })));
    await expect(drawCards("xyz", 4)).rejects.toThrow("cartas suficientes");
  });

  it("trata erros HTTP, success=false e rede", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(jsonResponse({}, 503)));
    await expect(newShuffledDeck()).rejects.toThrow("erro 503");
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(jsonResponse({ success: false, error: "Deck ID does not exist." })));
    await expect(drawCards("nope", 1)).rejects.toThrow("Deck ID does not exist");
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("x")));
    await expect(newShuffledDeck()).rejects.toBeInstanceOf(ApiError);
  });
});
