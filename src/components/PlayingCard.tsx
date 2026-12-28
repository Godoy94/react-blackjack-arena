import type { Card } from "../types/blackjack";
import { cardLabel, isRed, suitSymbol } from "../utils/blackjack";

export function PlayingCard({ card, hidden = false, index = 0 }: { card: Card; hidden?: boolean; index?: number }) {
  if (hidden) {
    return <div className="card card-back" role="img" aria-label="Carta virada para baixo" style={{ animationDelay: index * 80 + "ms" }} />;
  }
  return (
    <div className={"card" + (isRed(card) ? " card-red" : "")} style={{ animationDelay: index * 80 + "ms" }}>
      <img src={card.image} alt={cardLabel(card)} loading="eager" draggable={false} />
      <span className="card-fallback" aria-hidden="true">
        {suitSymbol(card.suit)}
      </span>
    </div>
  );
}

export function Hand({ title, cards, hideSecond = false, total }: { title: string; cards: Card[]; hideSecond?: boolean; total: string }) {
  return (
    <section className="hand" aria-label={title}>
      <header className="hand-head">
        <h2>{title}</h2>
        <span className="hand-total" aria-live="polite">
          {total}
        </span>
      </header>
      <div className="cards">
        {cards.length === 0 && <div className="card card-empty" aria-hidden="true" />}
        {cards.map((c, i) => (
          <PlayingCard key={c.code + "-" + i} card={c} hidden={hideSecond && i === 1} index={i} />
        ))}
      </div>
    </section>
  );
}
