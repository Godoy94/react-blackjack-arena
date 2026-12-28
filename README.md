# Blackjack Arena

Mesa interativa de **Blackjack (21)** desenvolvida em **React 19.3.1** e **TypeScript**, usando cartas reais da **Deck of Cards API** pública — sem necessidade de chave de API ou credenciais.

![Captura de tela do Blackjack Arena](docs/screenshot.png)

## Funcionalidades

- **Sapato com 6 baralhos** criado e embaralhado pela Deck of Cards API, com reembaralhamento automático quando restam poucas cartas e contador de cartas restantes.
- **Sistema de fichas**: começa com 1.000 fichas, aposta com fichas de 10, 25, 50, 100 e 250, e opção de recomeçar quando as fichas acabam.
- **Jogabilidade completa**: distribuir, **pedir carta**, **parar** e **dobrar** (uma carta com a aposta dobrada).
- **Regras clássicas**: ases valem 11 ou 1 (mão “suave”), blackjack natural paga **3:2**, a banca compra até 16 e para em qualquer 17, e a segunda carta da banca fica virada até o fim da rodada.
- **Cartas em SVG** da API, com animação de distribuição e rótulos acessíveis em português (ex.: “Ás de copas”).
- **Estatísticas** de vitórias, empates, derrotas, blackjacks e taxa de vitória.
- **Histórico de rodadas** com resultado, placar, variação de fichas e horário, com filtros por vitórias, derrotas e empates.
- **Persistência** de fichas e histórico no `localStorage`.
- **Estados de carregamento e erro** com botão de nova tentativa durante a distribuição, a compra de cartas e a vez da banca.

## API Pública Consumida

- **Deck of Cards API (sem chave)**:
  - `https://deckofcardsapi.com/api/deck/new/shuffle/?deck_count=6`
  - `https://deckofcardsapi.com/api/deck/{deck_id}/draw/?count={n}`
  - `https://deckofcardsapi.com/api/deck/{deck_id}/shuffle/`

## Stack

- **React 19.3.1** + **TypeScript (strict)**
- **Vite 8** + **Lucide React**
- **ESLint 10** + **typescript-eslint**
- **Vitest 5** + **Testing Library** + **jsdom** (26 testes unitários e de componente com `fetch` mockado)
- **GitHub Actions CI** em Node.js 22

## Estrutura de Pastas

```text
src/
├── components/      # PlayingCard/Hand, BettingPanel e StatsPanel
├── hooks/           # useBlackjack (máquina de estados da rodada) e useLocalStorage
├── services/        # Cliente HTTP da Deck of Cards API
├── types/           # Tipagens de cartas, fases, resultados e histórico
├── utils/           # Pontuação das mãos, regras da banca, pagamentos e estatísticas
├── test/            # Setup do Vitest e fixtures
├── App.tsx          # Interface principal
└── main.tsx         # Ponto de entrada
```

## Como Executar

```bash
npm install
npm run dev      # ambiente de desenvolvimento
npm run lint     # análise estática com ESLint
npm test         # testes com Vitest
npm run build    # build de produção
npm run preview  # pré-visualização do build
```

## Licença

MIT
