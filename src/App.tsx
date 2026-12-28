import { useCallback } from "react";
import { AlertTriangle, Coins, RefreshCw, Spade } from "lucide-react";
import { BettingPanel } from "./components/BettingPanel";
import { Hand } from "./components/PlayingCard";
import { StatsPanel } from "./components/StatsPanel";
import { useBlackjack } from "./hooks/useBlackjack";
import { useLocalStorage } from "./hooks/useLocalStorage";
import type { RoundRecord } from "./types/blackjack";
import { OUTCOME_LABELS, STARTING_CHIPS, formatChips, handValue, isChipCount, isHistory } from "./utils/blackjack";

export const CHIPS_KEY = "blackjack-arena:chips";
export const HISTORY_KEY = "blackjack-arena:history";

function totalLabel(cards: Parameters<typeof handValue>[0], hideSecond: boolean): string {
  if (cards.length === 0) return "—";
  if (hideSecond) {
    const v = handValue([cards[0]]);
    return v.total + " + ?";
  }
  const v = handValue(cards);
  return (v.soft ? v.total + " (suave)" : String(v.total)) + (v.total > 21 ? " · estourou" : "");
}

export function App() {
  const [chips, setChips] = useLocalStorage<number>(CHIPS_KEY, STARTING_CHIPS, isChipCount);
  const [history, setHistory] = useLocalStorage<RoundRecord[]>(HISTORY_KEY, [], isHistory);

  const onRoundEnd = useCallback((record: RoundRecord) => setHistory((h) => [record, ...h].slice(0, 100)), [setHistory]);
  const persistChips = useCallback((c: number) => setChips(c), [setChips]);
  const { state, deal, hit, stand, doubleDown, nextRound, addBet, clearBet, resetChips, retry } = useBlackjack(chips, onRoundEnd, persistChips);
  const { phase, player, dealer, bet, outcome, delta, loading, error } = state;

  const hideDealer = phase === "player" || phase === "dealing";
  const canDouble = phase === "player" && player.length === 2 && state.chips >= bet && !loading;
  const inRound = phase === "player" || phase === "dealer" || phase === "dealing";

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">
          <Spade size={26} aria-hidden="true" />
          <div>
            <h1>Blackjack Arena</h1>
            <p>Mesa de 21 com 6 baralhos reais da Deck of Cards API</p>
          </div>
        </div>
        <div className="bankroll" aria-label="Suas fichas">
          <Coins size={18} aria-hidden="true" />
          <span>Fichas</span>
          <strong>{formatChips(state.chips)}</strong>
        </div>
      </header>

      <main className="layout">
        <section className="table" aria-label="Mesa de Blackjack">
          <Hand title="Banca" cards={dealer} hideSecond={hideDealer} total={totalLabel(dealer, hideDealer)} />

          <div className="table-center" aria-live="polite">
            {phase === "dealing" && <p className="status">Embaralhando e distribuindo…</p>}
            {phase === "dealer" && !error && <p className="status">A banca está jogando…</p>}
            {phase === "betting" && !error && <p className="status">Escolha suas fichas e distribua as cartas.</p>}
            {phase === "player" && !error && <p className="status">Sua vez: peça carta, pare ou dobre.</p>}
            {phase === "settled" && outcome && (
              <div className={"result result-" + outcome} role="status">
                <strong>{OUTCOME_LABELS[outcome]}</strong>
                <span>
                  {delta > 0 ? "+" : ""}
                  {formatChips(delta)} fichas
                </span>
              </div>
            )}
            {inRound && bet > 0 && (
              <p className="pot">
                Aposta: <strong>{formatChips(state.doubled ? bet * 2 : bet)}</strong>
                {state.doubled && " (dobrada)"}
              </p>
            )}
            {error && (
              <div className="error" role="alert">
                <AlertTriangle size={18} aria-hidden="true" />
                <span>{error}</span>
                <button type="button" className="btn btn-small" onClick={retry}>
                  <RefreshCw size={14} aria-hidden="true" /> Tentar novamente
                </button>
              </div>
            )}
          </div>

          <Hand title="Você" cards={player} total={totalLabel(player, false)} />

          <div className="controls">
            {phase === "betting" && (
              <BettingPanel chips={state.chips} bet={bet} disabled={loading} onAdd={addBet} onClear={clearBet} onDeal={() => void deal()} onResetChips={resetChips} />
            )}
            {phase === "dealing" && (
              <p className="status" role="status">
                Carregando cartas…
              </p>
            )}
            {(phase === "player" || phase === "dealer") && (
              <div className="action-row" role="group" aria-label="Ações do jogador">
                <button type="button" className="btn btn-primary" onClick={() => void hit()} disabled={phase !== "player" || loading || !!error}>
                  Pedir carta
                </button>
                <button type="button" className="btn" onClick={() => void stand()} disabled={phase !== "player" || loading || !!error}>
                  Parar
                </button>
                <button type="button" className="btn" onClick={() => void doubleDown()} disabled={!canDouble || !!error}>
                  Dobrar
                </button>
              </div>
            )}
            {phase === "settled" && (
              <button type="button" className="btn btn-primary" onClick={nextRound}>
                Nova rodada
              </button>
            )}
          </div>

          <p className="rules">
            Blackjack paga 3:2 · A banca compra até 16 e para em 17 · Dobrar: uma carta e a aposta é dobrada.
            {state.remaining !== null && " · Cartas restantes no sapato: " + state.remaining}
          </p>
        </section>

        <StatsPanel history={history} onClear={() => setHistory([])} />
      </main>

      <footer className="footer">
        Cartas fornecidas pela <a href="https://deckofcardsapi.com/" target="_blank" rel="noreferrer">Deck of Cards API</a>. Jogo apenas recreativo, sem dinheiro real.
      </footer>
    </div>
  );
}
