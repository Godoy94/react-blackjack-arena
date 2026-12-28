import { Coins, RotateCcw } from "lucide-react";
import { CHIP_VALUES, STARTING_CHIPS, formatChips } from "../utils/blackjack";

interface Props {
  chips: number;
  bet: number;
  disabled: boolean;
  onAdd: (value: number) => void;
  onClear: () => void;
  onDeal: () => void;
  onResetChips: () => void;
}

export function BettingPanel({ chips, bet, disabled, onAdd, onClear, onDeal, onResetChips }: Props) {
  return (
    <section className="betting" aria-labelledby="bet-title">
      <h2 id="bet-title">
        <Coins size={18} aria-hidden="true" /> Faça sua aposta
      </h2>
      <div className="chip-row" role="group" aria-label="Fichas">
        {CHIP_VALUES.map((v) => (
          <button key={v} type="button" className={"chip-token chip-" + v} disabled={disabled || bet + v > chips} onClick={() => onAdd(v)} aria-label={"Apostar " + v + " fichas"}>
            {v}
          </button>
        ))}
      </div>
      <p className="bet-info">
        Aposta atual: <strong>{formatChips(bet)}</strong> · Disponível: <strong>{formatChips(chips - bet)}</strong>
      </p>
      <div className="bet-actions">
        <button type="button" className="btn btn-ghost" onClick={onClear} disabled={disabled || bet === 0}>
          Limpar aposta
        </button>
        <button type="button" className="btn btn-primary" onClick={onDeal} disabled={disabled || bet === 0}>
          Distribuir cartas
        </button>
      </div>
      {chips === 0 && bet === 0 && (
        <div className="broke" role="status">
          <p>Suas fichas acabaram!</p>
          <button type="button" className="btn" onClick={onResetChips}>
            <RotateCcw size={16} aria-hidden="true" /> Recomeçar com {formatChips(STARTING_CHIPS)} fichas
          </button>
        </div>
      )}
    </section>
  );
}
