import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { App, CHIPS_KEY, HISTORY_KEY } from "./App";
import { deckServer } from "./test/fixtures";
import type { RoundRecord } from "./types/blackjack";

function useServer(sequence: { value: string; suit?: "SPADES" | "HEARTS" | "DIAMONDS" | "CLUBS" }[], options?: { failFirst?: boolean }) {
  const server = deckServer(sequence, options);
  vi.stubGlobal("fetch", vi.fn(server.fn));
  return server;
}

async function bet(amount: number) {
  await userEvent.click(screen.getByRole("button", { name: "Apostar " + amount + " fichas" }));
}

const chipsText = () => screen.getByLabelText("Suas fichas").textContent;

describe("App Blackjack Arena", () => {
  beforeEach(() => localStorage.clear());

  it("mostra a mesa inicial com 1000 fichas", () => {
    useServer([{ value: "5" }]);
    render(<App />);
    expect(screen.getByRole("heading", { name: "Blackjack Arena", level: 1 })).toBeInTheDocument();
    expect(chipsText()).toContain("1.000");
    expect(screen.getByRole("button", { name: "Distribuir cartas" })).toBeDisabled();
    expect(screen.getByText("Nenhuma rodada jogada ainda.")).toBeInTheDocument();
  });

  it("soma e limpa a aposta", async () => {
    useServer([{ value: "5" }]);
    render(<App />);
    await bet(50);
    await bet(25);
    expect(screen.getByText(/Aposta atual:/)).toHaveTextContent("Aposta atual: 75");
    await userEvent.click(screen.getByRole("button", { name: "Limpar aposta" }));
    expect(screen.getByText(/Aposta atual:/)).toHaveTextContent("Aposta atual: 0");
  });

  it("distribui cartas, esconde a segunda carta da banca e desconta a aposta", async () => {
    const server = useServer([{ value: "10" }, { value: "9", suit: "HEARTS" }, { value: "8" }, { value: "7" }]);
    render(<App />);
    await bet(100);
    await userEvent.click(screen.getByRole("button", { name: "Distribuir cartas" }));
    expect(await screen.findByRole("button", { name: "Pedir carta" })).toBeEnabled();
    expect(server.calls[0]).toContain("/new/shuffle/?deck_count=6");
    expect(screen.getByRole("img", { name: "Carta virada para baixo" })).toBeInTheDocument();
    const player = screen.getByRole("region", { name: "Você" });
    expect(within(player).getByText("18")).toBeInTheDocument();
    expect(chipsText()).toContain("900");
    expect(JSON.parse(localStorage.getItem(CHIPS_KEY)!)).toBe(900);
  });

  it("vence quando o jogador para com mais pontos", async () => {
    useServer([{ value: "10" }, { value: "9" }, { value: "9" }, { value: "8" }]);
    render(<App />);
    await bet(100);
    await userEvent.click(screen.getByRole("button", { name: "Distribuir cartas" }));
    await screen.findByRole("button", { name: "Parar" });
    await userEvent.click(screen.getByRole("button", { name: "Parar" }));
    expect(await screen.findByText("Você venceu", { selector: "strong" }, { timeout: 4000 })).toBeInTheDocument();
    expect(chipsText()).toContain("1.100");
    await waitFor(() => expect(JSON.parse(localStorage.getItem(HISTORY_KEY)!)).toHaveLength(1));
    expect(JSON.parse(localStorage.getItem(HISTORY_KEY)!)[0]).toMatchObject({ outcome: "win", delta: 100 });
  });

  it("estoura ao pedir carta e registra derrota", async () => {
    useServer([{ value: "10" }, { value: "9" }, { value: "6" }, { value: "7" }, { value: "KING" }]);
    render(<App />);
    await bet(50);
    await userEvent.click(screen.getByRole("button", { name: "Distribuir cartas" }));
    await userEvent.click(await screen.findByRole("button", { name: "Pedir carta" }));
    expect(await screen.findByText("Estourou", { selector: "strong" })).toBeInTheDocument();
    expect(chipsText()).toContain("950");
    const stats = screen.getByRole("heading", { name: "Estatísticas" }).closest("section")!;
    expect(within(stats).getByText("Derrotas").nextSibling).toHaveTextContent("1");
  });

  it("paga blackjack 3:2", async () => {
    useServer([{ value: "ACE" }, { value: "9" }, { value: "KING" }, { value: "7" }]);
    render(<App />);
    await bet(100);
    await userEvent.click(screen.getByRole("button", { name: "Distribuir cartas" }));
    expect(await screen.findByText("Blackjack!", { selector: "strong" })).toBeInTheDocument();
    expect(chipsText()).toContain("1.150");
  });

  it("dobra a aposta e recebe uma carta", async () => {
    useServer([{ value: "5" }, { value: "9" }, { value: "6" }, { value: "7" }, { value: "10" }, { value: "3" }]);
    render(<App />);
    await bet(100);
    await userEvent.click(screen.getByRole("button", { name: "Distribuir cartas" }));
    const dbl = await screen.findByRole("button", { name: "Dobrar" });
    expect(dbl).toBeEnabled();
    await userEvent.click(dbl);
    expect(await screen.findByText("Você venceu", { selector: "strong" }, { timeout: 4000 })).toBeInTheDocument();
    expect(chipsText()).toContain("1.200");
    expect(JSON.parse(localStorage.getItem(HISTORY_KEY)!)[0].bet).toBe(200);
  });

  it("inicia nova rodada após o resultado", async () => {
    useServer([{ value: "ACE" }, { value: "9" }, { value: "KING" }, { value: "7" }]);
    render(<App />);
    await bet(100);
    await userEvent.click(screen.getByRole("button", { name: "Distribuir cartas" }));
    await userEvent.click(await screen.findByRole("button", { name: "Nova rodada" }));
    expect(screen.getByRole("button", { name: "Distribuir cartas" })).toBeInTheDocument();
    expect(screen.queryByText("Blackjack!", { selector: "strong" })).not.toBeInTheDocument();
  });

  it("mostra erro da API e permite tentar novamente", async () => {
    useServer([{ value: "10" }, { value: "9" }, { value: "8" }, { value: "7" }], { failFirst: true });
    render(<App />);
    await bet(25);
    await userEvent.click(screen.getByRole("button", { name: "Distribuir cartas" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("erro 500");
    await userEvent.click(screen.getByRole("button", { name: /Tentar novamente/ }));
    expect(await screen.findByRole("button", { name: "Pedir carta" })).toBeEnabled();
  });

  it("filtra e limpa o histórico salvo", async () => {
    const rec = (id: string, outcome: RoundRecord["outcome"]): RoundRecord => ({ id, playedAt: "2026-12-27T12:00:00Z", bet: 10, playerTotal: 20, dealerTotal: 18, outcome, delta: outcome === "win" ? 10 : -10 });
    localStorage.setItem(HISTORY_KEY, JSON.stringify([rec("a", "win"), rec("b", "loss"), rec("c", "push")]));
    useServer([{ value: "5" }]);
    render(<App />);
    const hist = screen.getByRole("heading", { name: "Histórico de rodadas" }).closest("section")!;
    expect(within(hist).getAllByRole("listitem")).toHaveLength(3);
    await userEvent.click(within(hist).getByRole("button", { name: "Derrotas" }));
    expect(within(hist).getAllByRole("listitem")).toHaveLength(1);
    await userEvent.click(within(hist).getByRole("button", { name: "Empates" }));
    expect(within(hist).getAllByRole("listitem")).toHaveLength(1);
    await userEvent.click(within(hist).getByRole("button", { name: "Limpar histórico" }));
    expect(within(hist).getByText("Nenhuma rodada jogada ainda.")).toBeInTheDocument();
  });

  it("restaura fichas salvas e oferece recomeço quando acabam", async () => {
    localStorage.setItem(CHIPS_KEY, "0");
    useServer([{ value: "5" }]);
    render(<App />);
    expect(screen.getByText("Suas fichas acabaram!")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: /Recomeçar com 1.000 fichas/ }));
    expect(chipsText()).toContain("1.000");
  });
});
