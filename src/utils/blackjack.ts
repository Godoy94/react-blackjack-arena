import type { Card, Outcome, RoundRecord, Stats } from "../types/blackjack";

export const STARTING_CHIPS = 1000;
export const CHIP_VALUES = [10, 25, 50, 100, 250];
export const RESHUFFLE_THRESHOLD = 60;

export interface HandValue {
  total: number;
  soft: boolean;
}

export function cardPoints(card: Card): number {
  if (card.value === "ACE") return 11;
  if (["KING", "QUEEN", "JACK"].includes(card.value)) return 10;
  const n = Number(card.value);
  return Number.isFinite(n) ? n : 0;
}

export function handValue(cards: Card[]): HandValue {
  let total = 0;
  let aces = 0;
  for (const c of cards) {
    total += cardPoints(c);
    if (c.value === "ACE") aces++;
  }
  let soft = aces > 0;
  while (total > 21 && aces > 0) {
    total -= 10;
    aces--;
  }
  if (aces === 0) soft = false;
  return { total, soft };
}

export function isBlackjack(cards: Card[]): boolean {
  return cards.length === 2 && handValue(cards).total === 21;
}

export function isBust(cards: Card[]): boolean {
  return handValue(cards).total > 21;
}

/** A banca compra até 17 (para em 17 suave). */
export function dealerShouldHit(cards: Card[]): boolean {
  return handValue(cards).total < 17;
}

export interface Settlement {
  outcome: Outcome;
  delta: number;
  payout: number;
}

/** delta = lucro/prejuízo líquido; payout = fichas devolvidas ao jogador (aposta + ganhos). */
export function settle(player: Card[], dealer: Card[], bet: number, doubled = false): Settlement {
  const stake = doubled ? bet * 2 : bet;
  const p = handValue(player).total;
  const d = handValue(dealer).total;
  const pBJ = isBlackjack(player) && !doubled;
  const dBJ = isBlackjack(dealer);
  if (p > 21) return { outcome: "bust", delta: -stake, payout: 0 };
  if (pBJ && dBJ) return { outcome: "push", delta: 0, payout: stake };
  if (pBJ) return { outcome: "blackjack", delta: Math.floor(stake * 1.5), payout: stake + Math.floor(stake * 1.5) };
  if (dBJ) return { outcome: "loss", delta: -stake, payout: 0 };
  if (d > 21 || p > d) return { outcome: "win", delta: stake, payout: stake * 2 };
  if (p < d) return { outcome: "loss", delta: -stake, payout: 0 };
  return { outcome: "push", delta: 0, payout: stake };
}

export const OUTCOME_LABELS: Record<Outcome, string> = {
  blackjack: "Blackjack!",
  win: "Você venceu",
  push: "Empate",
  loss: "A banca venceu",
  bust: "Estourou",
};

export function computeStats(history: RoundRecord[]): Stats {
  const s: Stats = { wins: 0, losses: 0, pushes: 0, blackjacks: 0 };
  for (const r of history) {
    if (r.outcome === "blackjack") {
      s.blackjacks++;
      s.wins++;
    } else if (r.outcome === "win") s.wins++;
    else if (r.outcome === "push") s.pushes++;
    else s.losses++;
  }
  return s;
}

export function winRate(stats: Stats): number {
  const total = stats.wins + stats.losses + stats.pushes;
  return total === 0 ? 0 : Math.round((stats.wins / total) * 100);
}

export type HistoryFilter = "all" | "wins" | "losses" | "pushes";

export function filterHistory(history: RoundRecord[], filter: HistoryFilter): RoundRecord[] {
  if (filter === "wins") return history.filter((r) => r.outcome === "win" || r.outcome === "blackjack");
  if (filter === "losses") return history.filter((r) => r.outcome === "loss" || r.outcome === "bust");
  if (filter === "pushes") return history.filter((r) => r.outcome === "push");
  return history;
}

export function formatChips(n: number): string {
  return n.toLocaleString("pt-BR");
}

export function formatTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
}

const SUIT_SYMBOLS: Record<string, string> = { SPADES: "♠", HEARTS: "♥", DIAMONDS: "♦", CLUBS: "♣" };
const SUIT_NAMES: Record<string, string> = { SPADES: "espadas", HEARTS: "copas", DIAMONDS: "ouros", CLUBS: "paus" };
const VALUE_NAMES: Record<string, string> = { ACE: "Ás", KING: "Rei", QUEEN: "Dama", JACK: "Valete" };

export function suitSymbol(suit: string): string {
  return SUIT_SYMBOLS[suit] ?? "";
}

export function cardLabel(card: Card): string {
  return (VALUE_NAMES[card.value] ?? card.value) + " de " + (SUIT_NAMES[card.suit] ?? card.suit.toLowerCase());
}

export function isRed(card: Card): boolean {
  return card.suit === "HEARTS" || card.suit === "DIAMONDS";
}

export function isHistory(v: unknown): v is RoundRecord[] {
  return Array.isArray(v) && v.every((r) => r && typeof r === "object" && typeof (r as RoundRecord).outcome === "string" && typeof (r as RoundRecord).delta === "number");
}

export function isChipCount(v: unknown): v is number {
  return typeof v === "number" && Number.isFinite(v) && v >= 0;
}
