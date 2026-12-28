import { BarChart3, History, Trash2 } from "lucide-react";
import { useState } from "react";
import type { RoundRecord } from "../types/blackjack";
import { OUTCOME_LABELS, computeStats, filterHistory, formatChips, formatTime, winRate, type HistoryFilter } from "../utils/blackjack";

const FILTERS: { value: HistoryFilter; label: string }[] = [
  { value: "all", label: "Todas" },
  { value: "wins", label: "Vitórias" },
  { value: "losses", label: "Derrotas" },
  { value: "pushes", label: "Empates" },
];

export function StatsPanel({ history, onClear }: { history: RoundRecord[]; onClear: () => void }) {
  const [filter, setFilter] = useState<HistoryFilter>("all");
  const stats = computeStats(history);
  const visible = filterHistory(history, filter);
  return (
    <aside className="side">
      <section className="panel" aria-labelledby="stats-title">
        <h2 id="stats-title">
          <BarChart3 size={17} aria-hidden="true" /> Estatísticas
        </h2>
        <dl className="stats-grid">
          <div className="s-win">
            <dt>Vitórias</dt>
            <dd>{stats.wins}</dd>
          </div>
          <div className="s-push">
            <dt>Empates</dt>
            <dd>{stats.pushes}</dd>
          </div>
          <div className="s-loss">
            <dt>Derrotas</dt>
            <dd>{stats.losses}</dd>
          </div>
          <div>
            <dt>Blackjacks</dt>
            <dd>{stats.blackjacks}</dd>
          </div>
        </dl>
        <p className="muted small">Taxa de vitória: {winRate(stats)}% em {history.length} rodada{history.length === 1 ? "" : "s"}.</p>
      </section>

      <section className="panel" aria-labelledby="hist-title">
        <div className="panel-head">
          <h2 id="hist-title">
            <History size={17} aria-hidden="true" /> Histórico de rodadas
          </h2>
          {history.length > 0 && (
            <button type="button" className="icon-btn" aria-label="Limpar histórico" onClick={onClear}>
              <Trash2 size={16} aria-hidden="true" />
            </button>
          )}
        </div>
        <div className="filters" role="group" aria-label="Filtrar histórico">
          {FILTERS.map((f) => (
            <button key={f.value} type="button" className={"filter" + (filter === f.value ? " filter-active" : "")} aria-pressed={filter === f.value} onClick={() => setFilter(f.value)}>
              {f.label}
            </button>
          ))}
        </div>
        {history.length === 0 ? (
          <p className="muted">Nenhuma rodada jogada ainda.</p>
        ) : visible.length === 0 ? (
          <p className="muted">Nenhuma rodada neste filtro.</p>
        ) : (
          <ul className="history">
            {visible.slice(0, 20).map((r) => (
              <li key={r.id} className={"h-" + r.outcome}>
                <span className="h-outcome">{OUTCOME_LABELS[r.outcome]}</span>
                <span className="h-score">
                  {r.playerTotal} × {r.dealerTotal}
                </span>
                <span className={"h-delta" + (r.delta > 0 ? " pos" : r.delta < 0 ? " neg" : "")}>
                  {r.delta > 0 ? "+" : ""}
                  {formatChips(r.delta)}
                </span>
                <time dateTime={r.playedAt}>{formatTime(r.playedAt)}</time>
              </li>
            ))}
          </ul>
        )}
        <p className="muted small">Fichas, estatísticas e histórico ficam salvos no seu navegador.</p>
      </section>
    </aside>
  );
}
