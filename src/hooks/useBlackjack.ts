import { useCallback, useRef, useState } from "react";
import { drawCards, newShuffledDeck, shuffleDeck } from "../services/deckApi";
import type { Card, Outcome, Phase, RoundRecord } from "../types/blackjack";
import { RESHUFFLE_THRESHOLD, STARTING_CHIPS, dealerShouldHit, handValue, isBlackjack, isBust, settle } from "../utils/blackjack";

export interface GameState {
  phase: Phase;
  chips: number;
  bet: number;
  player: Card[];
  dealer: Card[];
  doubled: boolean;
  outcome: Outcome | null;
  delta: number;
  remaining: number | null;
  loading: boolean;
  error: string | null;
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export function useBlackjack(initialChips: number, onRoundEnd: (record: RoundRecord, chips: number) => void, persistChips: (chips: number) => void) {
  const [state, setState] = useState<GameState>({
    phase: "betting",
    chips: initialChips,
    bet: 0,
    player: [],
    dealer: [],
    doubled: false,
    outcome: null,
    delta: 0,
    remaining: null,
    loading: false,
    error: null,
  });
  const deckId = useRef<string | null>(null);
  const remaining = useRef<number>(0);
  const retryAction = useRef<(() => void) | null>(null);
  const stateRef = useRef(state);
  stateRef.current = state;

  const update = (patch: Partial<GameState>) => setState((s) => ({ ...s, ...patch }));

  const ensureDeck = async (needed: number) => {
    if (!deckId.current) {
      const d = await newShuffledDeck();
      deckId.current = d.deckId;
      remaining.current = d.remaining;
    } else if (remaining.current < Math.max(RESHUFFLE_THRESHOLD, needed)) {
      remaining.current = await shuffleDeck(deckId.current);
    }
  };

  const draw = async (count: number) => {
    await ensureDeck(count);
    const r = await drawCards(deckId.current as string, count);
    remaining.current = r.remaining;
    return r.cards;
  };

  const finish = (player: Card[], dealer: Card[], bet: number, doubled: boolean, chipsBefore: number) => {
    const result = settle(player, dealer, bet, doubled);
    const chips = chipsBefore + result.payout;
    setState((prev) => ({ ...prev, phase: "settled", player, dealer, chips, outcome: result.outcome, delta: result.delta, loading: false, remaining: remaining.current }));
    persistChips(chips);
    onRoundEnd(
      {
        id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
        playedAt: new Date().toISOString(),
        bet: doubled ? bet * 2 : bet,
        playerTotal: handValue(player).total,
        dealerTotal: handValue(dealer).total,
        outcome: result.outcome,
        delta: result.delta,
      },
      chips,
    );
  };

  const playDealer = async (player: Card[], dealerStart: Card[], bet: number, doubled: boolean, chipsBefore: number) => {
    let dealer = [...dealerStart];
    update({ phase: "dealer", dealer, loading: true });
    try {
      while (dealerShouldHit(dealer)) {
        await sleep(550);
        const [card] = await draw(1);
        dealer = [...dealer, card];
        update({ dealer });
      }
      await sleep(350);
      finish(player, dealer, bet, doubled, chipsBefore);
    } catch (err) {
      retryAction.current = () => void playDealer(player, dealer, bet, doubled, chipsBefore);
      update({ loading: false, error: err instanceof Error ? err.message : "Erro inesperado." });
    }
  };

  const deal = async () => {
    const s = stateRef.current;
    if (s.bet <= 0 || s.bet > s.chips) return;
    update({ phase: "dealing", loading: true, error: null, player: [], dealer: [], outcome: null, doubled: false });
    try {
      const cards = await draw(4);
      const player = [cards[0], cards[2]];
      const dealer = [cards[1], cards[3]];
      const chips = s.chips - s.bet;
      setState((prev) => ({ ...prev, chips, player, dealer, remaining: remaining.current }));
      persistChips(chips);
      if (isBlackjack(player) || isBlackjack(dealer)) {
        finish(player, dealer, s.bet, false, chips);
      } else {
        update({ phase: "player", loading: false });
      }
    } catch (err) {
      retryAction.current = () => void deal();
      update({ phase: "betting", loading: false, error: err instanceof Error ? err.message : "Erro inesperado." });
    }
  };

  const hit = async () => {
    const s = stateRef.current;
    if (s.phase !== "player" || s.loading) return;
    update({ loading: true, error: null });
    try {
      const [card] = await draw(1);
      const player = [...s.player, card];
      update({ player, remaining: remaining.current });
      if (isBust(player)) {
        finish(player, s.dealer, s.bet, s.doubled, s.chips);
      } else if (handValue(player).total === 21) {
        await playDealer(player, s.dealer, s.bet, s.doubled, s.chips);
      } else {
        update({ loading: false });
      }
    } catch (err) {
      retryAction.current = () => void hit();
      update({ loading: false, error: err instanceof Error ? err.message : "Erro inesperado." });
    }
  };

  const stand = async () => {
    const s = stateRef.current;
    if (s.phase !== "player" || s.loading) return;
    update({ error: null });
    await playDealer(s.player, s.dealer, s.bet, s.doubled, s.chips);
  };

  const doubleDown = async () => {
    const s = stateRef.current;
    if (s.phase !== "player" || s.loading || s.player.length !== 2 || s.chips < s.bet) return;
    update({ loading: true, error: null, doubled: true });
    const chips = s.chips - s.bet;
    try {
      const [card] = await draw(1);
      const player = [...s.player, card];
      setState((prev) => ({ ...prev, chips, player, remaining: remaining.current }));
      persistChips(chips);
      if (isBust(player)) finish(player, s.dealer, s.bet, true, chips);
      else await playDealer(player, s.dealer, s.bet, true, chips);
    } catch (err) {
      retryAction.current = () => void doubleDown();
      setState((prev) => ({ ...prev, loading: false, doubled: false, error: err instanceof Error ? err.message : "Erro inesperado." }));
    }
  };

  const nextRound = () => {
    update({ phase: "betting", player: [], dealer: [], bet: 0, outcome: null, delta: 0, doubled: false, error: null });
  };

  const addBet = (value: number) => {
    const s = stateRef.current;
    if (s.phase !== "betting" || s.bet + value > s.chips) return;
    update({ bet: s.bet + value });
  };

  const clearBet = () => update({ bet: 0 });

  const resetChips = () => {
    update({ chips: STARTING_CHIPS, bet: 0 });
    persistChips(STARTING_CHIPS);
  };

  const retry = useCallback(() => {
    update({ error: null });
    retryAction.current?.();
  }, []);

  return { state, deal, hit, stand, doubleDown, nextRound, addBet, clearBet, resetChips, retry };
}
