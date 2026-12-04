# PRD: Planning Poker open source

Dec 3, 2026 · @José Roberto

## Visão e escopo

Um planning poker open source para times de desenvolvimento: cria a sala, compartilha o link e estima em tempo real. Começa simples e cresce por fases.

Objetivos:

1. Publicar no GitHub um projeto de portfólio com demo no ar.
2. Rodar localmente com um único comando.
3. Permitir evolução sem reescrever as regras da sala.

Fora do escopo da fase 1: login, banco de dados, Redis, fila de tarefas, papel de observador, baralho personalizado e integrações.

## Stack e estrutura

A stack está fechada: monorepo em TypeScript, SPA em React e um backend Fastify que serve tudo em um container.

| Área | Decisão | Fase |
| --- | --- | --- |
| Monorepo | pnpm workspaces | 1 |
| Linguagem e runtime | TypeScript strict, Node.js LTS | 1 |
| Frontend | React, Vite, React Router em modo declarativo | 1 |
| Estilo | Tailwind com tokens próprios | 1 |
| Estado no cliente | Zustand | 1 |
| Backend | Fastify e Socket.IO | 1 |
| Validação | Zod em `packages/shared` | 1 |
| Estado das salas | Memória, atrás da interface `RoomStore` | 1 |
| Qualidade e testes | Biome, Vitest, GitHub Actions | 1 |
| Deploy | Um container Docker no Dokploy | 1 |
| Testes de ponta a ponta | Playwright | 1 (um fluxo com dois navegadores; a fila de tarefas e demais fluxos entram na 2) |
| Banco | SQLite, Drizzle, `better-sqlite3`, backup com Litestream | 3 |
| Integração | API do GitHub Issues | 4 |

```text
apps/
  web/                React e Vite
  server/
    src/socket/       handlers do Socket.IO
    src/db/           somente a partir da fase 3
packages/
  room-rules/         regras puras e RoomStore
  shared/             tipos, eventos e schemas Zod
docker/
pnpm-workspace.yaml
```

Regras de dependência:

1. `room-rules` não importa Fastify nem Socket.IO e depende só de `shared`. Ficam num pacote para que as mesmas regras rodem no navegador (demo no GitHub Pages).
2. `web` e `server` importam de `shared`, nunca um do outro. Só o `server` (e, na demo, o `web` em modo demo) importa `room-rules`.
3. Handlers apenas validam, chamam a regra, salvam e emitem o novo estado.

## Fase 1: requisitos e regras

A fase 1 entrega o ciclo completo: criar sala, entrar, votar, revelar e iniciar nova rodada.

| ID | Requisito |
| --- | --- |
| R1 | Criar sala informando o próprio nome e o baralho; quem cria é o facilitador |
| R2 | Entrar pelo link informando apenas o nome |
| R3 | Ver participantes, status de conexão e quem já votou |
| R4 | Votar e trocar o voto enquanto a rodada está aberta |
| R5 | Facilitador revela os votos e inicia nova rodada |
| R6 | Após revelar, mostrar distribuição, média, mediana e indicação de consenso |
| R7 | Recarregar a página ou reconectar sem perder identidade nem voto |
| R8 | Copiar o link da sala com um clique |

Baralhos: Fibonacci (0, 1, 2, 3, 5, 8, 13, 21, ?, ☕) e T-shirt (XS, S, M, L, XL, ?, ☕).

Regras da sala:

1. O servidor é a fonte da verdade.
2. Antes de revelar, o valor de um voto nunca é enviado aos outros clientes.
3. Somente o facilitador revela e reinicia; o servidor valida isso.
4. Se o facilitador ficar desconectado por 60 segundos, o participante conectado mais antigo assume.
5. Média e mediana consideram apenas votos numéricos; no T-shirt, mostrar só a distribuição.
6. Consenso significa que todos os votos, ignorando ☕, são iguais.
7. Nomes repetidos recebem um número no final.
8. Salas sem ninguém conectado expiram após 2 horas.
9. Limites: 30 participantes por sala e nomes com até 30 caracteres.

## Modelo de dados e eventos

O servidor guarda o estado completo e envia a cada cliente uma visão filtrada.

```ts
type Deck = 'fibonacci' | 'tshirt'
type Phase = 'voting' | 'revealed'

interface Participant {
  id: string            // público
  token: string         // secreto, usado na reconexão
  name: string
  connected: boolean
  joinedAt: number
}

interface Room {
  id: string            // aleatório e difícil de adivinhar
  deck: Deck
  phase: Phase
  round: number
  facilitatorId: string
  participants: Record<string, Participant>
  votes: Record<string, string>   // participantId para carta
  emptySince: number | null
}

interface RoomStore {
  get(id: string): Promise<Room | null>
  save(room: Room): Promise<void>
  delete(id: string): Promise<void>
  list(): Promise<Room[]>
}
```

`RoomView` é a versão enviada ao cliente: sem tokens e, durante a votação, apenas `hasVoted` por participante mais o próprio voto.

| Evento | Direção | Dados | Resposta ou efeito |
| --- | --- | --- | --- |
| `room:create` | cliente para servidor | `name`, `deck` | `roomId`, `participantId`, `token` |
| `room:join` | cliente para servidor | `roomId`, `name`, `token` opcional | `participantId`, `token` |
| `vote:cast` | cliente para servidor | `card` ou `null` | Registra ou remove o voto |
| `round:reveal` | cliente para servidor | nenhum | Muda a fase para `revealed` |
| `round:reset` | cliente para servidor | nenhum | Limpa votos e incrementa a rodada |
| `room:state` | servidor para cliente | `RoomView` | Enviado após qualquer mudança |

Todo evento do cliente responde por acknowledgement: `{ ok: true, data }` ou `{ ok: false, error }`. Erros: `ROOM_NOT_FOUND`, `ROOM_FULL`, `FORBIDDEN`, `INVALID_PAYLOAD`, `INVALID_PHASE`.

O token fica no `localStorage`, separado por sala.

## Interface, qualidade e deploy

São duas telas: a inicial, para criar a sala, e a sala em `/r/:roomId`, que pede o nome a quem chega pelo link.

A sala mostra os participantes com suas cartas, o baralho no rodapé, as ações do facilitador e o resumo após revelar. Deve funcionar bem no celular e pelo teclado.

Tokens de tema, com variante escura equivalente:

1. Destaque `#2f6f5e` e fundo claro `#f4f6f2`.
2. Títulos em serif, corpo em sans serif, números e rótulos em monoespaçada.

Qualidade:

1. Testes unitários para todas as regras em `rooms/`.
2. Teste de integração com dois clientes Socket.IO provando que votos ocultos não vazam.
3. CI com lint, checagem de tipos, testes e build.

Deploy: build em múltiplos estágios; o Fastify serve o frontend, o Socket.IO e `GET /health` na mesma porta, configurada por `PORT`. Reiniciar o servidor apaga as salas ativas, e o README deve dizer isso.

## Fases e critérios de pronto

Cada fase só começa quando a anterior estiver publicada e com o CI verde.

| Fase | Entrega | Pronto quando |
| --- | --- | --- |
| 1 | Ciclo de votação completo | R1 a R8 funcionam entre dois navegadores, `pnpm dev` sobe tudo, a demo está no ar e o README tem instruções e GIF |
| 2 | Fila de tarefas com importação por texto ou CSV, baralho personalizado, observador, rodada de divergência | Um time estima uma lista inteira sem sair da sala; Playwright cobre o fluxo |
| 3 | SQLite, histórico de estimativas, calibração e tarefas de referência | O histórico sobrevive a reinícios e a restauração do backup foi testada |
| 4 | Integração com GitHub Issues; Redis somente se houver várias instâncias | Issues são importadas e recebem a estimativa como label |

## Instruções para o Claude Code

Implemente apenas a fase 1, nesta ordem, com um commit ao fim de cada passo:

1. Estrutura do monorepo, TypeScript, Biome e CI.
2. Tipos e schemas em `packages/shared`.
3. Regras puras em `rooms/` com testes, e o `RoomStore` em memória.
4. Handlers do Socket.IO e teste de integração.
5. Interface em React.
6. Dockerfile e README.

Não adicione dependências ou funcionalidades fora deste documento sem perguntar antes.

## Em aberto

- [ ] Nome do projeto
- [ ] Licença (sugestão: MIT)
- [ ] Idioma da interface e do README (sugestão: inglês, com README também em português)
- [ ] Confirmar os valores propostos: 60 segundos, 2 horas e 30 participantes
