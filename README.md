# Juegamuchachon — Real-time Phoenix platform

A Spanish-language multiplayer game platform built with Elixir, Phoenix, LiveView, Channels, and PostgreSQL. The project implements server-authoritative gameplay, concurrent room admission, transactional virtual-balance settlement, and clear boundaries between domain logic, browser presentation, and durable state.

## Engineering overview (English)

- **Real-time systems:** Phoenix Channels for competitive gameplay and LiveView for surrounding account, room, and administrative interfaces. The backend owns authoritative competition state; browser-local practice is separate.
- **Data integrity:** PostgreSQL/Ecto domain boundaries for participants, rooms, reservations, results, and transactional virtual balances. Room admission uses database transactions and row-level locking to protect concurrent updates.
- **Security:** Authenticated and email-confirmed account flows, protected administrator routes, MFA, and scoped session handling.
- **Architecture:** Supervised OTP processes and Phoenix PubSub separate real-time coordination from durable data; independently maintained design and game-presentation sources are integrated through pinned local exports.
- **Verification:** ExUnit with PostgreSQL SQL Sandbox, Playwright browser checks, Docker-based local development, and documented operational validation.

```mermaid
flowchart LR
    Player[Browser] --> UI[Phoenix LiveView]
    Player --> Channels[Phoenix Channels]
    UI --> Domain[Accounts / admission / rooms]
    Channels --> Runtime[Authoritative game runtime]
    Domain --> DB[(PostgreSQL)]
    Runtime --> Settlement[Results / virtual balances]
    Settlement --> DB
```

**Evidence boundary:** The current release uses free, non-purchasable, non-redeemable test balances only. No real-money payments or cash prizes are included. Local implementation, historical staging evidence, and production authorization are distinct. This overview does not assert a current live deployment or measured production capacity.

## Explore the implementation

- [Engineering case study](docs/portfolio-case-study.md) — architecture and design decisions.
- [Room admission and transactions](lib/juegamuchachon/rooms.ex), [room runtime](lib/juegamuchachon/rooms/runtime.ex), and [virtual balances](lib/juegamuchachon/wallets.ex).
- [Application supervision](lib/juegamuchachon/application.ex) and [Phoenix router](lib/juegamuchachon_web/router.ex).
- [Mix dependencies](mix.exs), [platform architecture](docs/architecture/platform.md), and [verification policy](docs/agents/verification.md).

## Source availability and rights

First-party materials remain subject to the rights of their respective copyright holders. Portfolio visibility is not a general license to use, modify or redistribute first-party materials. Applicable law and GitHub's terms still apply.

Third-party components and resources remain subject to their own terms. See the [game provenance and distribution notes](vendor/juegamuchachon_games/PROVENANCE.md) and the [retained notices](priv/static/licenses/). This overview does not grant third-party redistribution rights, certify that all imported resources are cleared for publication, or authorize deployment. Public distribution is a separate decision from documentation preparation.

The original Spanish setup and operational documentation follows.

---

## Detailed project documentation

Plataforma de juegos en español. Esta versión utiliza exclusivamente **Saldo de prueba** gratuito, sin valor monetario: no se compra, canjea, retira como dinero real ni se convierte posteriormente. Rebulú 0.1.0 y ¡Qué Bolas! 0.1.0 incluyen Práctica local y competición autoritativa de dos a seis jugadores, sujeta a las puertas de entorno y del administrador. La presentación Canvas de Culebreo está retirada y el juego permanece «En proyecto», sin modos disponibles; se conservan su historial y sus contratos guardados.

Para trabajo con agentes, empiece por [AGENTS.md](AGENTS.md) y la [guía de preparación](docs/agents/setup.md). Las reglas de integración y los límites de evidencia actuales están en la [guía Pixi](docs/agents/pixi-games.md) y la [política de verificación](docs/agents/verification.md).

## Arquitectura de tres repositorios

La aplicación Phoenix0.3.0 consume revisiones exactas de [diseño web](https://github.com/loldlm1/juegamuchachon-design) y [juegos](https://github.com/loldlm1/juegamuchachon-games). El [registro de integración](docs/work/spec148/issue-160.md) enlaza sus handoffs, manifiestos, versiones independientes y evidencia local. Diseño mantiene Shell/componentes/identidad; juegos mantiene presentación/recursos/práctica; Phoenix mantiene rutas/formularios/LiveView/Channels, autoridad financiera y administración. La compilación usa exportaciones locales fijadas, sin importar otros checkouts ni adoptar automáticamente la última versión.

## Desarrollo local

Versiones fijadas en `.tool-versions`: Elixir 1.20.5, Erlang/OTP 28.5.0.8 y Node 24.16.0. Phoenix 1.8.16 y sus dependencias se fijan en `mix.lock`. PostgreSQL local: 18.6 (imagen identificada en `compose.local.yml`). Node se utiliza durante la compilación de CSS y las pruebas de navegador; la aplicación desplegada utiliza la release de Elixir.

Cree `.env.dev` privado (ignorado por Git) con `POSTGRES_USER`, una contraseña aleatoria en `POSTGRES_PASSWORD` y `PGPORT=55476`. No reutilice credenciales de otros entornos.

```sh
chmod 600 .env.dev
docker compose --env-file .env.dev -f compose.local.yml up -d
bin/mix-local setup
bin/mix-local phx.server
```

El servidor local escucha en `http://localhost:4000`. Las bases de desarrollo y pruebas están separadas (`juegamuchachon_dev` y `juegamuchachon_test`). `bin/mix-local` carga únicamente el archivo local de variables y ejecuta Mix; el entorno de despliegue se configura por separado.

## Verificación

```sh
bin/mix-local test
bin/mix-local test --cover
bin/mix-local compile --warnings-as-errors
bin/mix-local format --check-formatted
npm ci --ignore-scripts
npm run test:e2e:install
npm run test:e2e
```

Las pruebas utilizan PostgreSQL real con aislamiento SQL Sandbox. Los mensajes de confirmación/recuperación se prueban con entrega de correo aislada; la entrega externa en staging fue aplazada por el propietario.

Playwright inicia su servidor local en el puerto 4003 con la base separada `juegamuchachon_e2e`, compila los recursos y lo detiene al terminar. `BASE_URL` permite dirigir el mismo smoke a un servidor explícito sin iniciarlo. Tailwind 4.3.3 y daisyUI 5.5.20 se instalan desde npm con versiones exactas: el ejecutable standalone de Tailwind requiere SSE4.2 y no funciona en la CPU de desarrollo observada. Esta configuración conserva las mismas versiones y construye CSS/JS locales, sin CDN.

La implementación de los juegos Pixi y la retirada de Culebreo se documentan en [spec117](docs/work/spec-117.md); [PR129](https://github.com/loldlm1/juegamuchachon/pull/129) conserva la evidencia final de entrega. La evidencia histórica de Serpientes permanece en [spec46](docs/work/spec-46.md) y su [paquete de revisión](docs/work/spec46/issue-59-owner.md). La base de plataforma conserva su [registro de ejecución](docs/plans/platform-architecture-discussion.md#execution-record), [evidencia de aceptación](docs/evidence/platform-foundation.md), [especificación #1](https://github.com/loldlm1/juegamuchachon/issues/1) y [grafo de dependencias](docs/tickets/platform-foundation/README.md).

## Límites del despliegue

No se autoriza despliegue ni vista previa alojada hasta completar la integración frontend/backend y la vinculación del diseño revisado con sus comprobaciones locales. Después se requiere autorización separada para desplegar; la aceptación operativa inicial corresponde a staging y producción exige aprobación de la versión exacta probada. Culebreo permanece sin modos disponibles. Los adaptadores de ejemplo siguen siendo privados. No se incluyen pagos reales, ROMs comerciales, colas automáticas ni espectadores.

## Fuentes de versiones

Comprobadas el 2026-11-01: [Elixir 1.20.5](https://github.com/elixir-lang/elixir/releases/tag/v1.20.5), [compatibilidad Elixir/OTP](https://hexdocs.pm/elixir/compatibility-and-deprecations.html), [Phoenix 1.8.16](https://github.com/phoenixframework/phoenix/releases/tag/v1.8.16), [seguridad Plug Crypto](https://github.com/elixir-plug/plug/security/advisories/GHSA-ffw9-w85g-f2vh).
