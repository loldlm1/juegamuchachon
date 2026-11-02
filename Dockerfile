# Pinned official/Hex images; one release is built off the VPS and transferred.
ARG NODE_IMAGE=node:24.16.0-bookworm-slim@sha256:2c87ef9bd3c6a3bd4b472b4bec2ce9d16354b0c574f736c476489d09f560a203
ARG BUILDER_IMAGE=hexpm/elixir:1.20.5-erlang-28.5.0.8-debian-bookworm-20261027-slim@sha256:5356775054f2a458784337653736abc7f0861df3ee40911b3998737015b2ee38
ARG RUNNER_IMAGE=debian:bookworm-20261027-slim@sha256:99c0b25c46d0214d5a2091092e7908907dcaecd6a962cde0ac700acee222b6f3
FROM ${NODE_IMAGE} AS node
FROM ${BUILDER_IMAGE} AS builder
COPY --from=node /usr/local/ /usr/local/
ENV MIX_ENV=prod ERL_AFLAGS="+S 2:2 +A 4"
RUN apt-get update && apt-get install -y --no-install-recommends build-essential git ca-certificates && rm -rf /var/lib/apt/lists/*
WORKDIR /app
RUN mix local.hex --force && mix local.rebar --force
COPY mix.exs mix.lock package.json package-lock.json ./
RUN mix deps.get --only prod
COPY config/config.exs config/prod.exs config/
RUN mix deps.compile && mix assets.setup
COPY priv priv
COPY lib lib
COPY assets assets
RUN mix compile && mix assets.deploy
# Runtime credentials/configuration are evaluated only when the release starts.
COPY config/runtime.exs config/
COPY rel rel
RUN mix release

FROM ${RUNNER_IMAGE} AS final
RUN apt-get update && apt-get install -y --no-install-recommends libstdc++6 openssl libncurses6 ca-certificates curl && rm -rf /var/lib/apt/lists/* && groupadd --gid 10002 app && useradd --uid 10002 --gid app --no-create-home --shell /usr/sbin/nologin app
ARG SOURCE_REVISION
RUN test "${#SOURCE_REVISION}" -eq 40
LABEL org.opencontainers.image.source="https://github.com/loldlm1/juegamuchachon" org.opencontainers.image.revision="${SOURCE_REVISION}" io.juegamuchachon.release-scope="staging"
ENV MIX_ENV=prod LANG=C.UTF-8 LC_ALL=C.UTF-8 HOME=/tmp RELEASE_TMP=/tmp RELEASE_DISTRIBUTION=none ERL_AFLAGS="+S 2:2 +A 4" PORT=4000 SOURCE_REVISION=${SOURCE_REVISION}
WORKDIR /app
COPY --from=builder --chown=10002:10002 /app/_build/prod/rel/juegamuchachon ./
USER 10002:10002
EXPOSE 4000
HEALTHCHECK --interval=30s --timeout=5s --start-period=30s --retries=3 CMD curl --fail --silent --show-error http://127.0.0.1:${PORT}/health || exit 1
CMD ["/app/bin/server"]
