export type Suit = "SPADES" | "HEARTS" | "DIAMONDS" | "CLUBS";

export interface Card {
  code: string;
  value: string;
  suit: Suit;
  image: string;
}

export type Phase = "betting" | "dealing" | "player" | "dealer" | "settled";

export type Outcome = "blackjack" | "win" | "push" | "loss" | "bust";

export interface RoundRecord {
  id: string;
  playedAt: string;
  bet: number;
  playerTotal: number;
  dealerTotal: number;
  outcome: Outcome;
  delta: number;
}

export interface Stats {
  wins: number;
  losses: number;
  pushes: number;
  blackjacks: number;
}
