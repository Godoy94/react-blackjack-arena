import { describe, expect, it } from "vitest";
import { card } from "../test/fixtures";
import {
  cardLabel,
  cardPoints,
  computeStats,
  dealerShouldHit,
  filterHistory,
  handValue,
  isBlackjack,
  isHistory,
  isRed,
  settle,
  winRate,
} from "./blackjack";
import type { RoundRecord } from "../types/blackjack";

describe("blackjack utils", () => {
  it("calcula pontos das cartas", () => {
    expect(cardPoints(card("ACE"))).toBe(11);
    expect(cardPoints(card("KING"))).toBe(10);
    expect(cardPoints(card("QUEEN"))).toBe(10);
    expect(cardPoints(card("10"))).toBe(10);
    expect(cardPoints(card("7"))).toBe(7);
  });

  it("conta ases como 11 ou 1", () => {
    expect(handValue([card("ACE"), card("9")])).toEqual({ total: 20, soft: true });
    expect(handValue([card("ACE"), card("9"), card("5")])).toEqual({ total: 15, soft: false });
    expect(handValue([card("ACE"), card("ACE")])).toEqual({ total: 12, soft: true });
    expect(handValue([card("KING"), card("8")])).toEqual({ total: 18, soft: false });
  });

  it("detecta blackjack e decisão da banca", () => {
    expect(isBlackjack([card("ACE"), card("KING")])).toBe(true);
    expect(isBlackjack([card("7"), card("7"), card("7")])).toBe(false);
    expect(dealerShouldHit([card("10"), card("6")])).toBe(true);
    expect(dealerShouldHit([card("ACE"), card("6")])).toBe(false);
    expect(dealerShouldHit([card("ACE"), card("5")])).toBe(true);
    expect(dealerShouldHit([card("10"), card("7")])).toBe(false);
  });

  it("resolve vitória, derrota, empate e estouro", () => {
    expect(settle([card("10"), card("9")], [card("10"), card("8")], 50)).toEqual({ outcome: "win", delta: 50, payout: 100 });
    expect(settle([card("10"), card("7")], [card("10"), card("8")], 50)).toEqual({ outcome: "loss", delta: -50, payout: 0 });
    expect(settle([card("10"), card("8")], [card("9"), card("9")], 50)).toEqual({ outcome: "push", delta: 0, payout: 50 });
    expect(settle([card("10"), card("8"), card("5")], [card("9"), card("9")], 50)).toMatchObject({ outcome: "bust", delta: -50 });
    expect(settle([card("10"), card("8")], [card("9"), card("9"), card("9")], 50)).toMatchObject({ outcome: "win" });
  });

  it("paga blackjack 3:2", () => {
    expect(settle([card("ACE"), card("KING")], [card("9"), card("9")], 100)).toEqual({ outcome: "blackjack", delta: 150, payout: 250 });
    expect(settle([card("ACE"), card("KING")], [card("ACE"), card("QUEEN")], 100)).toMatchObject({ outcome: "push" });
    expect(settle([card("10"), card("9")], [card("ACE"), card("QUEEN")], 100)).toMatchObject({ outcome: "loss" });
  });

  it("considera aposta dobrada", () => {
    expect(settle([card("5"), card("6"), card("10")], [card("10"), card("8")], 50, true)).toEqual({ outcome: "win", delta: 100, payout: 200 });
    expect(settle([card("5"), card("6"), card("KING"), card("3")], [card("10"), card("8")], 50, true)).toMatchObject({ outcome: "bust", delta: -100 });
  });

  it("calcula estatísticas e taxa de vitória", () => {
    const rec = (outcome: RoundRecord["outcome"]): RoundRecord => ({ id: outcome + Math.random(), playedAt: "", bet: 10, playerTotal: 20, dealerTotal: 18, outcome, delta: 0 });
    const stats = computeStats([rec("win"), rec("blackjack"), rec("loss"), rec("bust"), rec("push")]);
    expect(stats).toEqual({ wins: 2, losses: 2, pushes: 1, blackjacks: 1 });
    expect(winRate(stats)).toBe(40);
    expect(winRate(computeStats([]))).toBe(0);
  });

  it("filtra histórico", () => {
    const rec = (outcome: RoundRecord["outcome"]): RoundRecord => ({ id: outcome, playedAt: "", bet: 10, playerTotal: 20, dealerTotal: 18, outcome, delta: 0 });
    const h = [rec("win"), rec("blackjack"), rec("loss"), rec("bust"), rec("push")];
    expect(filterHistory(h, "wins")).toHaveLength(2);
    expect(filterHistory(h, "losses")).toHaveLength(2);
    expect(filterHistory(h, "pushes")).toHaveLength(1);
    expect(filterHistory(h, "all")).toHaveLength(5);
  });

  it("descreve cartas e valida histórico", () => {
    expect(cardLabel(card("ACE", "HEARTS"))).toBe("Ás de copas");
    expect(cardLabel(card("10", "CLUBS"))).toBe("10 de paus");
    expect(isRed(card("2", "DIAMONDS"))).toBe(true);
    expect(isRed(card("2", "SPADES"))).toBe(false);
    expect(isHistory([])).toBe(true);
    expect(isHistory([{ outcome: "win" }])).toBe(false);
  });
});
