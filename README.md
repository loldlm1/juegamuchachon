# Juegamuchachon

Plataforma de juegos en español. Esta versión utiliza exclusivamente **Saldo de prueba** gratuito, sin valor monetario: no se compra, canjea, retira como dinero real ni se convierte posteriormente. Serpientes 0.1.0 está ensamblado como candidato: competición de 2–12 jugadores, controles de escritorio/táctiles y Práctica local. Su aceptación de staging de doce jugadores permanece pendiente; la disponibilidad requiere las puertas de entorno y del administrador.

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

La ejecución actual de Serpientes y la evidencia incremental viven en [spec46](docs/work/spec-46.md) y su [paquete de revisión](docs/work/spec46/issue-59-owner.md). La evidencia de la base de plataforma vive en [el registro de ejecución](docs/plans/platform-architecture-discussion.md#execution-record) y [la evidencia de aceptación](docs/evidence/platform-foundation.md). La especificación aprobada es [#1](https://github.com/loldlm1/juegamuchachon/issues/1); su [grafo de dependencias](docs/tickets/platform-foundation/README.md) gobierna la implementación.

## Límites del despliegue

La aceptación operativa inicial es exclusiva de staging. Producción requiere aprobación separada de la versión exacta probada y autorización para promoverla. Serpientes permanece deshabilitado en producción y requiere habilitación explícita en staging. Los adaptadores de ejemplo siguen siendo privados. No se incluyen pagos reales, ROMs comerciales, colas automáticas ni espectadores.

## Fuentes de versiones

Comprobadas el 2026-11-01: [Elixir 1.20.5](https://github.com/elixir-lang/elixir/releases/tag/v1.20.5), [compatibilidad Elixir/OTP](https://hexdocs.pm/elixir/compatibility-and-deprecations.html), [Phoenix 1.8.16](https://github.com/phoenixframework/phoenix/releases/tag/v1.8.16), [seguridad Plug Crypto](https://github.com/elixir-plug/plug/security/advisories/GHSA-ffw9-w85g-f2vh).
