const ps = ["yellow", "green", "red", "blue"], hn = ["bomb", "super", "timer"], Eo = 32.92307692307692, G = {
  width: 428,
  diameter: Eo,
  radius: Eo / 2,
  screenTop: -925,
  cannonY: -70,
  dangerY: -145,
  startingLines: 10,
  maxBubbleIndex: 24,
  roundMs: 18e4,
  minHeterogeneity: 0.5,
  heterogeneityIncrement: 0.01,
  specialEvery: 3,
  specialChance: 0.01,
  blastRadius: 2,
  freezeMs: 5e3,
  scoreIncrement: 10,
  rowDurationMs: 3e3,
  urgentMinLines: 8,
  urgentRowMs: 150,
  flightMs: 260,
  minAngle: -Math.PI + 0.15,
  maxAngle: -0.15,
  muzzleOffset: 80,
  flightStep: 12,
  flightLimit: 512,
  snapLimit: 96
};
function Zs(i) {
  return hn.includes(i);
}
const Xn = (i) => i < 6e4 ? 1 : i < 12e4 ? 2 : 3, ph = (i) => i === 1 ? 3e3 : i === 2 ? 2500 : 2e3, hu = (i) => Math.max(0, ...i.balls.map((t) => t.j + 1));
function ln(i) {
  let t = i.seed;
  return t ^= t << 13, t ^= t >>> 17, t ^= t << 5, i.seed = t >>> 0, i.seed / 4294967296;
}
function _h(i, t, e) {
  let s = ln(i) * e - (t[ps[0]] ?? 0), r = 0;
  for (; r < ps.length - 1 && s > 0; )
    r++, s -= t[ps[r]] ?? 0;
  return ps[r];
}
function mh(i) {
  return Number.isFinite(i) ? Math.max(G.minAngle, Math.min(G.maxAngle, i)) : -Math.PI / 2;
}
function Je(i, t, e) {
  const s = i.pressureStarted ? i.rowElapsedMs / i.rowDurationMs - 1 : 0;
  return { x: -428 / 2 + (t + 1) * G.diameter / 2, y: G.screenTop + (e + s) * G.diameter };
}
function gh(i) {
  i.balls.forEach((t) => Object.assign(t, Je(i, t.i, t.j)));
}
function jn(i, t, e, s = 1) {
  return i.filter((r) => {
    const n = Math.abs(r.j - e), o = Math.abs(r.i - t);
    return n <= s && o <= s * 2 - n && (o !== 0 || n !== 0);
  }).sort((r, n) => r.j - n.j || r.i - n.i);
}
function yh(i, t, e, s) {
  return { id: i.nextId++, i: t, j: e, key: s, ...Je(i, t, e) };
}
function lu(i, t, e) {
  if (i.spawnCount++, i.spawnCount % G.specialEvery === 0 && ln(i) < G.specialChance)
    return hn[Math.floor(ln(i) * hn.length)];
  const s = Object.fromEntries(ps.map((n) => [n, i.heterogeneity]));
  let r = ps.length * i.heterogeneity;
  return jn(i.balls, t, e).forEach((n) => {
    s[n.key] = (s[n.key] ?? i.heterogeneity) + 1, r++;
  }), _h(i, s, r);
}
function xh(i) {
  i.balls.forEach((t) => t.j++), i.topParity = i.balls.length ? 1 - i.topParity : 0;
  for (let t = i.topParity; t <= G.maxBubbleIndex; t += 2) {
    const e = lu(i, t, 0);
    i.typeCounts[e] = (i.typeCounts[e] ?? 0) + 1, i.balls.push(yh(i, t, 0, e));
  }
  gh(i);
}
function bh(i) {
  i.rowPhase = Xn(i.elapsedMs), i.rowUrgent = hu(i) < G.urgentMinLines, i.rowDurationMs = i.rowUrgent ? G.urgentRowMs : ph(i.rowPhase), i.rowElapsedMs = 0, xh(i);
}
function Qs(i, t) {
  const e = { ...i.typeCounts };
  return t !== void 0 && (e[t] = 0), _h(
    i,
    e,
    Object.values(e).reduce((s, r) => s + r, 0)
  );
}
function Io(i = 2135587861) {
  const t = {
    balls: [],
    queue: ["yellow", "green", "red"],
    score: 0,
    elapsedMs: 0,
    remainingMs: G.roundMs,
    status: "playing",
    freezeMs: 0,
    dropGroup: 0,
    groupCounts: {},
    pressureStarted: !1,
    rowElapsedMs: 0,
    seed: i >>> 0 || 1,
    nextId: 1,
    topParity: 0,
    spawnCount: 0,
    heterogeneity: G.minHeterogeneity,
    angle: -Math.PI / 2,
    typeCounts: {},
    phase: 1,
    rowPhase: 1,
    rowDurationMs: G.rowDurationMs,
    rowUrgent: !1,
    pendingShot: null,
    nextShotId: 1,
    lostAt: null
  };
  for (let e = 0; e < G.startingLines; e++) xh(t);
  return t.queue[0] = Qs(t), t.queue[1] = Qs(t, t.queue[0]), t.queue[2] = Qs(t, t.queue[0]), t;
}
function Ro(i, t, e) {
  const s = [], r = /* @__PURE__ */ new Set(), n = [t];
  for (; n.length; ) {
    const o = n.pop();
    if (r.has(o.id)) continue;
    r.add(o.id);
    const a = Zs(o.key);
    if (!e || o.key === t.key || a) {
      if (s.push(o), e && a) continue;
      n.push(
        ...jn(i.balls, o.i, o.j).filter(
          (h) => !r.has(h.id) && (!e || !Zs(h.key) || o === t)
        )
      );
    }
  }
  return s;
}
function qn(i, t, e) {
  const s = Math.max(0, ...i.balls.map((n) => n.j)), r = (i.topParity + e) % 2;
  return Number.isInteger(t) && Number.isInteger(e) && e >= 0 && e <= s + 1 && t >= r && t <= G.maxBubbleIndex - r && t % 2 === r && !i.balls.some((n) => n.i === t && n.j === e);
}
function cn(i) {
  return i.balls.some((t) => t.y + G.radius > G.dangerY);
}
function cu(i, t, e, s, r, n = !0) {
  if (!qn(i, t, e)) return { state: i, action: null };
  const o = structuredClone(i), a = yh(o, t, e, s);
  o.balls.push(a);
  const h = {
    key: s,
    path: [],
    attached: { ...a },
    matched: [],
    detached: [],
    destroyed: [],
    powers: [],
    scoreDelta: 0,
    group: o.dropGroup,
    ...r
  }, l = Ro(o, a, !0), c = l.filter((_) => Zs(_.key)), u = l.length > 2;
  u && o.dropGroup++, h.group = o.dropGroup;
  const f = (_, p, m = !1) => {
    if (o.balls.some((g) => g.id === _.id))
      if (o.balls = o.balls.filter((g) => g.id !== _.id), p) {
        (m ? h.detached : h.matched).push({ ..._ });
        const g = (o.groupCounts[o.dropGroup] ?? 0) + 1;
        o.groupCounts[o.dropGroup] = g;
        const y = G.scoreIncrement * g;
        o.score += y, h.scoreDelta += y;
      } else h.destroyed.push({ ..._ });
  };
  l.forEach((_) => {
    c.length && _.id === a.id || !u && !c.length || f(_, !Zs(_.key));
  }), c.forEach((_) => {
    h.powers.push(_.key), _.key === "timer" ? o.freezeMs = G.freezeMs : _.key === "super" ? o.balls.filter((p) => p.j === _.j).forEach((p) => f(p, !Zs(p.key))) : jn(o.balls, _.i, _.j, G.blastRadius).forEach((p) => f(p, !0));
  });
  const d = /* @__PURE__ */ new Set();
  return [...o.balls].forEach((_) => {
    if (d.has(_.id)) return;
    const p = Ro(o, _, !1);
    p.forEach((m) => d.add(m.id)), p.some((m) => m.j === 0) || p.forEach((m) => f(m, !0, !0));
  }), n && (o.queue = [o.queue[1], o.queue[2], Qs(o, o.queue[1])]), cn(o) && o.remainingMs > 0 && (o.status = "lost", o.lostAt = o.elapsedMs), !o.pressureStarted && o.status === "playing" && o.remainingMs > 0 && (o.pressureStarted = !0, bh(o)), { state: o, action: h };
}
function uu(i, t, e) {
  const s = /* @__PURE__ */ new Set();
  let r = { i: t.i, j: t.j }, n;
  for (let o = 0; o < G.snapLimit; o++) {
    const a = `${r.i},${r.j}`;
    if (s.has(a)) return null;
    s.add(a);
    const h = [
      { i: r.i - 2, j: r.j },
      { i: r.i + 2, j: r.j },
      { i: r.i - 1, j: r.j + 1 },
      { i: r.i + 1, j: r.j + 1 },
      { i: r.i - 1, j: r.j - 1 },
      { i: r.i + 1, j: r.j - 1 }
    ].map((c) => ({ ...c, ...Je(i, c.i, c.j) })).filter((c) => n === void 0 || e.x < c.x === n).sort(
      (c, u) => Math.hypot(e.x - c.x, e.y - c.y) - Math.hypot(e.x - u.x, e.y - u.y)
    ), l = h.slice(0, 3).find((c) => qn(i, c.i, c.j));
    if (l) return l;
    if (!h.length) return null;
    n ??= e.x < Je(i, r.i, r.j).x, r = h[0];
  }
  return null;
}
function du(i, t) {
  if (i.status !== "playing" || i.remainingMs <= 0 || i.pendingShot || !Number.isFinite(t))
    return i;
  const e = structuredClone(i), s = Xn(i.elapsedMs);
  return e.pendingShot = {
    id: e.nextShotId++,
    angle: mh(t),
    key: i.queue[0],
    acceptedAt: i.elapsedMs,
    phase: s,
    ordinaryRowMs: ph(s),
    dueAt: Math.min(G.roundMs, i.elapsedMs + G.flightMs)
  }, e.queue = [e.queue[1], e.queue[2], Qs(e, e.queue[1])], e;
}
function fu(i) {
  const t = i.pendingShot;
  if (!t) return { state: i, action: null };
  const e = structuredClone(i);
  return e.pendingShot = null, i.status === "lost" || i.lostAt !== null ? { state: e, action: null } : pu(e, t);
}
function pu(i, t) {
  const e = t.angle;
  let s = Math.cos(e) * G.flightStep;
  const r = Math.sin(e) * G.flightStep;
  let n = { x: Math.cos(e) * G.muzzleOffset, y: G.cannonY + Math.sin(e) * G.muzzleOffset };
  const o = [{ ...n }];
  let a = null;
  for (let l = 0; l < G.flightLimit; l++) {
    const c = n;
    n = { x: n.x + s, y: n.y + r };
    const u = G.width / 2 - G.radius;
    (n.x < -u || n.x > u) && (n.x = Math.max(-u, Math.min(u, n.x)), s = -s), o.push({ ...n });
    const f = i.balls.find((_) => Math.hypot(n.x - _.x, n.y - _.y) < G.diameter * 0.9);
    if (f) {
      a = uu(i, f, c);
      break;
    }
    const d = Je(i, i.topParity, 0).y;
    if (n.y <= d) {
      const _ = Array.from({ length: 13 }, (p, m) => i.topParity + m * 2).filter((p) => qn(i, p, 0)).sort(
        (p, m) => Math.abs(Je(i, p, 0).x - n.x) - Math.abs(Je(i, m, 0).x - n.x)
      );
      _.length && (a = { i: _[0], j: 0 });
      break;
    }
  }
  if (!a) return { state: i, action: null };
  const h = cu(
    i,
    a.i,
    a.j,
    t.key,
    { phase: t.phase, acceptedAt: t.acceptedAt },
    !1
  );
  return h.action && (h.state.angle = e, h.action.path = [...o, { x: h.action.attached.x, y: h.action.attached.y }]), h;
}
function vr(i, t) {
  if (!Number.isFinite(t) || t < 0 || i.status === "finished") return i;
  const e = structuredClone(i);
  let s = Math.min(t, e.remainingMs);
  for (e.status === "playing" && cn(e) && (e.status = "lost", e.lostAt = e.elapsedMs); s > 0; ) {
    const r = e.status === "playing" && e.pressureStarted && e.freezeMs === 0, n = Math.min(
      s,
      e.freezeMs > 0 ? e.freezeMs : r ? e.rowDurationMs - e.rowElapsedMs : s
    );
    e.elapsedMs += n, s -= n, e.freezeMs > 0 ? e.freezeMs = Math.max(0, e.freezeMs - n) : r && (e.rowElapsedMs += n, gh(e), cn(e) ? (e.status = "lost", e.lostAt = e.elapsedMs) : e.rowElapsedMs >= e.rowDurationMs && e.elapsedMs < G.roundMs && (e.heterogeneity += G.heterogeneityIncrement, bh(e)));
  }
  return e.phase = Xn(e.elapsedMs), e.remainingMs = Math.max(0, G.roundMs - e.elapsedMs), e.remainingMs === 0 && (e.status = "finished"), e;
}
function _u(i, t) {
  let e = Io(t.seed()), s = "idle", r = !1, n = !1, o = 0, a = 0, h = -Math.PI / 2, l = "Pulsa Empezar práctica.", c = () => {
  };
  const u = () => t.change({ ...e, status: s, busy: r, message: l });
  function f() {
    if (n || !["playing", "lost", "ending"].includes(s)) return;
    const y = t.now(), x = Math.max(0, y - a);
    a = y;
    const b = e.pendingShot?.dueAt;
    if (b !== void 0 && e.elapsedMs + x >= b) {
      const A = Math.max(0, b - e.elapsedMs);
      e = vr(e, A);
      const w = structuredClone(e), v = fu(e);
      e = v.state, v.action ? m(v.action, w, o) : (r = !1, c()), e = vr(e, Math.max(0, x - A));
    } else e = vr(e, x);
    e.remainingMs === 0 ? (s = r ? "ending" : "ended", l = r ? "Terminando la jugada…" : `Práctica terminada · ${e.score} puntos.`) : e.status === "lost" && (s = "lost", l = `Tu juego terminó · ${e.score} puntos. Tu puntuación está fijada. El reloj sigue hasta 0:00.`), (!r || e.pendingShot) && i.draw(e), u();
  }
  function d() {
    n || (o++, i.cancel?.(), c(), e = Io(t.seed()), s = "playing", r = !1, a = t.now(), h = -Math.PI / 2, l = "Apunta y dispara para unir tres o más bolas iguales.", i.draw(e), i.aim(h), u());
  }
  function _(y) {
    n || s !== "playing" || r || !Number.isFinite(y) || (h = mh(y), i.aim(h));
  }
  async function p() {
    if (n || s !== "playing" || r || (f(), s !== "playing")) return;
    const y = du(e, h);
    y !== e && (e = y, r = !0, l = "Disparo en curso", o++, i.draw(e), u(), await new Promise((x) => {
      c = x;
    }));
  }
  async function m(y, x, b) {
    try {
      if (await i.animate(y, x), n || b !== o) return;
      r = !1, f(), i.draw(e), s === "playing" && (l = e.freezeMs > 0 ? "Descenso congelado. El reloj continúa." : y.scoreDelta > 0 ? `Jugada +${y.scoreDelta} puntos.` : "Bola colocada. Sigue apuntando."), u();
    } catch {
      if (n || b !== o) return;
      r = !1, s = "error", l = "La práctica se interrumpió. Vuelve a practicar.", u();
    } finally {
      b === o && c();
    }
  }
  function g() {
    n || (n = !0, o++, c(), r = !1, s = "disposed", i.destroy(), u());
  }
  return u(), { start: d, tick: f, aim: _, fire: p, dispose: g, snapshot: () => structuredClone(e), currentAngle: () => h };
}
const Ar = {
  yellow: "bola amarilla",
  green: "bola verde",
  red: "bola roja",
  blue: "bola azul"
};
async function wh(i, t = () => Promise.resolve().then(() => ay), e = {}) {
  if (i.bolasCleanup) return;
  const s = (w) => i.querySelector(`#bolas-${w}`), r = s("board"), n = s("start"), o = s("restart"), a = s("exit"), h = s("status"), l = s("menu"), c = s("left"), u = s("right"), f = s("fire"), d = new AbortController();
  i.dataset.status = "loading", n.disabled = !0, h.textContent = "Cargando ¡Qué Bolas!…";
  let _ = !1, p;
  const m = [], g = (w, v, T) => {
    w.addEventListener(v, T), m.push([w, v, T]);
  };
  function y(w) {
    if (_) return;
    i.dataset.status = w.status, i.dataset.busy = String(w.busy), s("score").textContent = String(w.score);
    const v = Math.ceil(w.remainingMs / 1e3);
    s("time").textContent = `${Math.floor(v / 60)}:${String(v % 60).padStart(2, "0")}`, s("phase").textContent = `Etapa ${w.phase} de 3 · descenso ${w.phase === 1 ? "3" : w.phase === 2 ? "2,5" : "2"} s`, s("pressure").textContent = w.rowUrgent ? "Relleno urgente del tablero · 0,15 s por fila." : "", h.textContent !== w.message && (h.textContent = w.message), s("preview").textContent = `Actual: ${Ar[w.queue[0]]}. Siguientes: 1, ${Ar[w.queue[1]]}; 2, ${Ar[w.queue[2]]}.`, s("freeze").textContent = w.freezeMs > 0 ? `❄ Descenso congelado · ${Math.ceil(w.freezeMs / 1e3)} s. El reloj continúa.` : "", n.hidden = !["idle", "error"].includes(w.status), o.disabled = w.status === "idle";
    const T = w.status !== "playing" || w.busy || l.open;
    for (const S of [c, u, f]) S.disabled = T;
    r.setAttribute("aria-disabled", String(T)), s("end").hidden = !["ended", "lost", "error"].includes(w.status);
  }
  function x() {
    _ || (_ = !0, d.abort(), m.forEach(([w, v, T]) => w.removeEventListener(v, T)), p?.dispose(), i.dataset.status = "disposed", delete i.bolasCleanup);
  }
  i.bolasCleanup = x, g(a, "click", x), g(window, "pagehide", x);
  const b = () => {
    l.open || p?.fire();
  }, A = (w) => {
    p && !l.open && p.aim(p.currentAngle() + w);
  };
  try {
    const { createBoardView: w } = await t();
    if (_) return;
    const v = await w(
      r,
      {
        aim: (P) => {
          l.open || p?.aim(P);
        },
        fire: b,
        tick: () => p?.tick()
      },
      { ...e, signal: d.signal }
    );
    if (_ || !i.isConnected) {
      v.destroy(), x();
      return;
    }
    p = _u(v, {
      now: () => performance.now(),
      seed: () => crypto.getRandomValues(new Uint32Array(1))[0],
      change: y
    }), v.draw(p.snapshot());
    const T = () => {
      l.open = !1, r.focus();
    };
    g(s("resume"), "click", T), g(l, "keydown", ((P) => {
      P.key === "Escape" && (P.preventDefault(), T());
    }));
    const S = () => {
      l.open = !1, p?.start(), r.focus();
    };
    g(n, "click", S), g(o, "click", S), g(c, "click", () => A(-0.07)), g(u, "click", () => A(0.07)), g(f, "click", b), g(l, "toggle", () => {
      p && y({
        ...p.snapshot(),
        status: i.dataset.status,
        busy: i.dataset.busy === "true",
        message: h.textContent || ""
      });
    }), g(r, "keydown", ((P) => {
      P.repeat || (P.key === "Escape" ? (P.preventDefault(), l.open = !1, r.focus()) : !l.open && ["ArrowLeft", "ArrowRight", "Enter", " "].includes(P.key) && (P.preventDefault(), P.key === "ArrowLeft" ? A(-0.07) : P.key === "ArrowRight" ? A(0.07) : b()));
    }));
    const C = s("audio");
    C.disabled = !1, g(C, "click", () => {
      const P = C.getAttribute("aria-pressed") !== "true";
      C.setAttribute("aria-pressed", String(P)), C.textContent = P ? "Silenciar sonido" : "Activar sonido", v.setAudioEnabled?.(P);
    }), n.textContent = "Empezar práctica", n.disabled = !1;
  } catch {
    if (_) return;
    p?.dispose(), i.dataset.status = "error", h.textContent = "No pudimos iniciar la práctica.", n.disabled = !1, n.hidden = !1, n.textContent = "Volver a intentar", g(n, "click", () => {
      x(), wh(i, t, e);
    });
  }
}
var F = /* @__PURE__ */ ((i) => (i.Application = "application", i.WebGLPipes = "webgl-pipes", i.WebGLPipesAdaptor = "webgl-pipes-adaptor", i.WebGLSystem = "webgl-system", i.WebGPUPipes = "webgpu-pipes", i.WebGPUPipesAdaptor = "webgpu-pipes-adaptor", i.WebGPUSystem = "webgpu-system", i.CanvasSystem = "canvas-system", i.CanvasPipesAdaptor = "canvas-pipes-adaptor", i.CanvasPipes = "canvas-pipes", i.Asset = "asset", i.LoadParser = "load-parser", i.ResolveParser = "resolve-parser", i.CacheParser = "cache-parser", i.DetectionParser = "detection-parser", i.MaskEffect = "mask-effect", i.BlendMode = "blend-mode", i.TextureSource = "texture-source", i.Environment = "environment", i.ShapeBuilder = "shape-builder", i.Batcher = "batcher", i))(F || {});
const un = (i) => {
  if (typeof i == "function" || typeof i == "object" && i.extension) {
    if (!i.extension)
      throw new Error("Extension class must have an extension object");
    i = { ...typeof i.extension != "object" ? { type: i.extension } : i.extension, ref: i };
  }
  if (typeof i == "object")
    i = { ...i };
  else
    throw new Error("Invalid extension type");
  return typeof i.type == "string" && (i.type = [i.type]), i;
}, Ti = (i, t) => un(i).priority ?? t, pt = {
  /** @ignore */
  _addHandlers: {},
  /** @ignore */
  _removeHandlers: {},
  /** @ignore */
  _queue: {},
  /**
   * Remove extensions from PixiJS.
   * @param extensions - Extensions to be removed. Can be:
   * - Extension class with static `extension` property
   * - Extension format object with `type` and `ref`
   * - Multiple extensions as separate arguments
   * @returns {extensions} this for chaining
   * @example
   * ```ts
   * // Remove a single extension
   * extensions.remove(MyRendererPlugin);
   *
   * // Remove multiple extensions
   * extensions.remove(
   *     MyRendererPlugin,
   *     MySystemPlugin
   * );
   * ```
   * @see {@link ExtensionType} For available extension types
   * @see {@link ExtensionFormat} For extension format details
   */
  remove(...i) {
    return i.map(un).forEach((t) => {
      t.type.forEach((e) => this._removeHandlers[e]?.(t));
    }), this;
  },
  /**
   * Register new extensions with PixiJS. Extensions can be registered in multiple formats:
   * - As a class with a static `extension` property
   * - As an extension format object
   * - As multiple extensions passed as separate arguments
   * @param extensions - Extensions to add to PixiJS. Each can be:
   * - A class with static `extension` property
   * - An extension format object with `type` and `ref`
   * - Multiple extensions as separate arguments
   * @returns This extensions instance for chaining
   * @example
   * ```ts
   * // Register a simple extension
   * extensions.add(MyRendererPlugin);
   *
   * // Register multiple extensions
   * extensions.add(
   *     MyRendererPlugin,
   *     MySystemPlugin,
   * });
   * ```
   * @see {@link ExtensionType} For available extension types
   * @see {@link ExtensionFormat} For extension format details
   * @see {@link extensions.remove} For removing registered extensions
   */
  add(...i) {
    return i.map(un).forEach((t) => {
      t.type.forEach((e) => {
        const s = this._addHandlers, r = this._queue;
        s[e] ? s[e]?.(t) : (r[e] = r[e] || [], r[e]?.push(t));
      });
    }), this;
  },
  /**
   * Internal method to handle extensions by name.
   * @param type - The extension type.
   * @param onAdd  - Function handler when extensions are added/registered {@link StrictExtensionFormat}.
   * @param onRemove  - Function handler when extensions are removed/unregistered {@link StrictExtensionFormat}.
   * @returns this for chaining.
   * @internal
   * @ignore
   */
  handle(i, t, e) {
    const s = this._addHandlers, r = this._removeHandlers;
    if (s[i] || r[i])
      throw new Error(`Extension type ${i} already has a handler`);
    s[i] = t, r[i] = e;
    const n = this._queue;
    return n[i] && (n[i]?.forEach((o) => t(o)), delete n[i]), this;
  },
  /**
   * Handle a type, but using a map by `name` property.
   * @param type - Type of extension to handle.
   * @param map - The object map of named extensions.
   * @returns this for chaining.
   * @ignore
   */
  handleByMap(i, t) {
    return this.handle(
      i,
      (e) => {
        e.name && (t[e.name] = e.ref);
      },
      (e) => {
        e.name && delete t[e.name];
      }
    );
  },
  /**
   * Handle a type, but using a list of extensions with a `name` property.
   * @param type - Type of extension to handle.
   * @param map - The array of named extensions.
   * @param defaultPriority - Fallback priority if none is defined.
   * @returns this for chaining.
   * @ignore
   */
  handleByNamedList(i, t, e = -1) {
    return this.handle(
      i,
      (s) => {
        t.findIndex((n) => n.name === s.name) >= 0 || (t.push({ name: s.name, value: s.ref }), t.sort((n, o) => Ti(o.value, e) - Ti(n.value, e)));
      },
      (s) => {
        const r = t.findIndex((n) => n.name === s.name);
        r !== -1 && t.splice(r, 1);
      }
    );
  },
  /**
   * Handle a type, but using a list of extensions.
   * @param type - Type of extension to handle.
   * @param list - The list of extensions.
   * @param defaultPriority - The default priority to use if none is specified.
   * @returns this for chaining.
   * @ignore
   */
  handleByList(i, t, e = -1) {
    return this.handle(
      i,
      (s) => {
        t.includes(s.ref) || (t.push(s.ref), t.sort((r, n) => Ti(n, e) - Ti(r, e)));
      },
      (s) => {
        const r = t.indexOf(s.ref);
        r !== -1 && t.splice(r, 1);
      }
    );
  },
  /**
   * Mixin the source object(s) properties into the target class's prototype.
   * Copies all property descriptors from source objects to the target's prototype.
   * @param Target - The target class to mix properties into
   * @param sources - One or more source objects containing properties to mix in
   * @example
   * ```ts
   * // Create a mixin with shared properties
   * const moveable = {
   *     x: 0,
   *     y: 0,
   *     move(x: number, y: number) {
   *         this.x += x;
   *         this.y += y;
   *     }
   * };
   *
   * // Create a mixin with computed properties
   * const scalable = {
   *     scale: 1,
   *     get scaled() {
   *         return this.scale > 1;
   *     }
   * };
   *
   * // Apply mixins to a class
   * extensions.mixin(Sprite, moveable, scalable);
   *
   * // Use mixed-in properties
   * const sprite = new Sprite();
   * sprite.move(10, 20);
   * console.log(sprite.x, sprite.y); // 10, 20
   * ```
   * @remarks
   * - Copies all properties including getters/setters
   * - Does not modify source objects
   * - Preserves property descriptors
   * @see {@link Object.defineProperties} For details on property descriptors
   * @see {@link Object.getOwnPropertyDescriptors} For details on property copying
   */
  mixin(i, ...t) {
    for (const e of t)
      Object.defineProperties(i.prototype, Object.getOwnPropertyDescriptors(e));
  }
}, mu = {
  extension: {
    type: F.Environment,
    name: "browser",
    priority: -1
  },
  test: () => !0,
  load: async () => {
    await import("./browserAll-Bn_eq72a.js");
  }
}, gu = {
  extension: {
    type: F.Environment,
    name: "webworker",
    priority: 0
  },
  test: () => typeof self < "u" && self.WorkerGlobalScope !== void 0,
  load: async () => {
    await import("./webworkerAll-Ec6Wu3Wo.js");
  }
};
class et {
  /**
   * Creates a new `ObservablePoint`
   * @param observer - Observer to pass to listen for change events.
   * @param {number} [x=0] - position of the point on the x axis
   * @param {number} [y=0] - position of the point on the y axis
   */
  constructor(t, e, s) {
    this._x = e || 0, this._y = s || 0, this._observer = t;
  }
  /**
   * Creates a clone of this point.
   * @example
   * ```ts
   * // Basic cloning
   * const point = new ObservablePoint(observer, 100, 200);
   * const copy = point.clone();
   *
   * // Clone with new observer
   * const newObserver = {
   *     _onUpdate: (p) => console.log(`Clone updated: (${p.x}, ${p.y})`)
   * };
   * const watched = point.clone(newObserver);
   *
   * // Verify independence
   * watched.set(300, 400); // Only triggers new observer
   * ```
   * @param observer - Optional observer to pass to the new observable point
   * @returns A copy of this observable point
   * @see {@link ObservablePoint.copyFrom} For copying into existing point
   * @see {@link Observer} For observer interface details
   */
  clone(t) {
    return new et(t ?? this._observer, this._x, this._y);
  }
  /**
   * Sets the point to a new x and y position.
   *
   * If y is omitted, both x and y will be set to x.
   * @example
   * ```ts
   * // Basic position setting
   * const point = new ObservablePoint(observer);
   * point.set(100, 200);
   *
   * // Set both x and y to same value
   * point.set(50); // x=50, y=50
   * ```
   * @param x - Position on the x axis
   * @param y - Position on the y axis, defaults to x
   * @returns The point instance itself
   * @see {@link ObservablePoint.copyFrom} For copying from another point
   * @see {@link ObservablePoint.equals} For comparing positions
   */
  set(t = 0, e = t) {
    return (this._x !== t || this._y !== e) && (this._x = t, this._y = e, this._observer._onUpdate(this)), this;
  }
  /**
   * Copies x and y from the given point into this point.
   * @example
   * ```ts
   * // Basic copying
   * const source = new ObservablePoint(observer, 100, 200);
   * const target = new ObservablePoint();
   * target.copyFrom(source);
   *
   * // Copy and chain operations
   * const point = new ObservablePoint()
   *     .copyFrom(source)
   *     .set(x + 50, y + 50);
   *
   * // Copy from any PointData
   * const data = { x: 10, y: 20 };
   * point.copyFrom(data);
   * ```
   * @param p - The point to copy from
   * @returns The point instance itself
   * @see {@link ObservablePoint.copyTo} For copying to another point
   * @see {@link ObservablePoint.clone} For creating new point copy
   */
  copyFrom(t) {
    return (this._x !== t.x || this._y !== t.y) && (this._x = t.x, this._y = t.y, this._observer._onUpdate(this)), this;
  }
  /**
   * Copies this point's x and y into the given point.
   * @example
   * ```ts
   * // Basic copying
   * const source = new ObservablePoint(100, 200);
   * const target = new ObservablePoint();
   * source.copyTo(target);
   * ```
   * @param p - The point to copy to. Can be any type that is or extends `PointLike`
   * @returns The point (`p`) with values updated
   * @see {@link ObservablePoint.copyFrom} For copying from another point
   * @see {@link ObservablePoint.clone} For creating new point copy
   */
  copyTo(t) {
    return t.set(this._x, this._y), t;
  }
  /**
   * Checks if another point is equal to this point.
   *
   * Compares x and y values using strict equality.
   * @example
   * ```ts
   * // Basic equality check
   * const p1 = new ObservablePoint(100, 200);
   * const p2 = new ObservablePoint(100, 200);
   * console.log(p1.equals(p2)); // true
   *
   * // Compare with PointData
   * const data = { x: 100, y: 200 };
   * console.log(p1.equals(data)); // true
   *
   * // Check different points
   * const p3 = new ObservablePoint(200, 300);
   * console.log(p1.equals(p3)); // false
   * ```
   * @param p - The point to check
   * @returns `true` if both `x` and `y` are equal
   * @see {@link ObservablePoint.copyFrom} For making points equal
   * @see {@link PointData} For point data interface
   */
  equals(t) {
    return t.x === this._x && t.y === this._y;
  }
  toString() {
    return `[pixi.js/math:ObservablePoint x=${this._x} y=${this._y} scope=${this._observer}]`;
  }
  /**
   * Position of the observable point on the x axis.
   * Triggers observer callback when value changes.
   * @example
   * ```ts
   * // Basic x position
   * const point = new ObservablePoint(observer);
   * point.x = 100; // Triggers observer
   *
   * // Use in calculations
   * const width = rightPoint.x - leftPoint.x;
   * ```
   * @default 0
   */
  get x() {
    return this._x;
  }
  set x(t) {
    this._x !== t && (this._x = t, this._observer._onUpdate(this));
  }
  /**
   * Position of the observable point on the y axis.
   * Triggers observer callback when value changes.
   * @example
   * ```ts
   * // Basic y position
   * const point = new ObservablePoint(observer);
   * point.y = 200; // Triggers observer
   *
   * // Use in calculations
   * const height = bottomPoint.y - topPoint.y;
   * ```
   * @default 0
   */
  get y() {
    return this._y;
  }
  set y(t) {
    this._y !== t && (this._y = t, this._observer._onUpdate(this));
  }
}
function vh(i) {
  return i && i.__esModule && Object.prototype.hasOwnProperty.call(i, "default") ? i.default : i;
}
var Sr = { exports: {} }, Bo;
function yu() {
  return Bo || (Bo = 1, (function(i) {
    var t = Object.prototype.hasOwnProperty, e = "~";
    function s() {
    }
    Object.create && (s.prototype = /* @__PURE__ */ Object.create(null), new s().__proto__ || (e = !1));
    function r(h, l, c) {
      this.fn = h, this.context = l, this.once = c || !1;
    }
    function n(h, l, c, u, f) {
      if (typeof c != "function")
        throw new TypeError("The listener must be a function");
      var d = new r(c, u || h, f), _ = e ? e + l : l;
      return h._events[_] ? h._events[_].fn ? h._events[_] = [h._events[_], d] : h._events[_].push(d) : (h._events[_] = d, h._eventsCount++), h;
    }
    function o(h, l) {
      --h._eventsCount === 0 ? h._events = new s() : delete h._events[l];
    }
    function a() {
      this._events = new s(), this._eventsCount = 0;
    }
    a.prototype.eventNames = function() {
      var l = [], c, u;
      if (this._eventsCount === 0) return l;
      for (u in c = this._events)
        t.call(c, u) && l.push(e ? u.slice(1) : u);
      return Object.getOwnPropertySymbols ? l.concat(Object.getOwnPropertySymbols(c)) : l;
    }, a.prototype.listeners = function(l) {
      var c = e ? e + l : l, u = this._events[c];
      if (!u) return [];
      if (u.fn) return [u.fn];
      for (var f = 0, d = u.length, _ = new Array(d); f < d; f++)
        _[f] = u[f].fn;
      return _;
    }, a.prototype.listenerCount = function(l) {
      var c = e ? e + l : l, u = this._events[c];
      return u ? u.fn ? 1 : u.length : 0;
    }, a.prototype.emit = function(l, c, u, f, d, _) {
      var p = e ? e + l : l;
      if (!this._events[p]) return !1;
      var m = this._events[p], g = arguments.length, y, x;
      if (m.fn) {
        switch (m.once && this.removeListener(l, m.fn, void 0, !0), g) {
          case 1:
            return m.fn.call(m.context), !0;
          case 2:
            return m.fn.call(m.context, c), !0;
          case 3:
            return m.fn.call(m.context, c, u), !0;
          case 4:
            return m.fn.call(m.context, c, u, f), !0;
          case 5:
            return m.fn.call(m.context, c, u, f, d), !0;
          case 6:
            return m.fn.call(m.context, c, u, f, d, _), !0;
        }
        for (x = 1, y = new Array(g - 1); x < g; x++)
          y[x - 1] = arguments[x];
        m.fn.apply(m.context, y);
      } else {
        var b = m.length, A;
        for (x = 0; x < b; x++)
          switch (m[x].once && this.removeListener(l, m[x].fn, void 0, !0), g) {
            case 1:
              m[x].fn.call(m[x].context);
              break;
            case 2:
              m[x].fn.call(m[x].context, c);
              break;
            case 3:
              m[x].fn.call(m[x].context, c, u);
              break;
            case 4:
              m[x].fn.call(m[x].context, c, u, f);
              break;
            default:
              if (!y) for (A = 1, y = new Array(g - 1); A < g; A++)
                y[A - 1] = arguments[A];
              m[x].fn.apply(m[x].context, y);
          }
      }
      return !0;
    }, a.prototype.on = function(l, c, u) {
      return n(this, l, c, u, !1);
    }, a.prototype.once = function(l, c, u) {
      return n(this, l, c, u, !0);
    }, a.prototype.removeListener = function(l, c, u, f) {
      var d = e ? e + l : l;
      if (!this._events[d]) return this;
      if (!c)
        return o(this, d), this;
      var _ = this._events[d];
      if (_.fn)
        _.fn === c && (!f || _.once) && (!u || _.context === u) && o(this, d);
      else {
        for (var p = 0, m = [], g = _.length; p < g; p++)
          (_[p].fn !== c || f && !_[p].once || u && _[p].context !== u) && m.push(_[p]);
        m.length ? this._events[d] = m.length === 1 ? m[0] : m : o(this, d);
      }
      return this;
    }, a.prototype.removeAllListeners = function(l) {
      var c;
      return l ? (c = e ? e + l : l, this._events[c] && o(this, c)) : (this._events = new s(), this._eventsCount = 0), this;
    }, a.prototype.off = a.prototype.removeListener, a.prototype.addListener = a.prototype.on, a.prefixed = e, a.EventEmitter = a, i.exports = a;
  })(Sr)), Sr.exports;
}
var xu = yu();
const Pt = /* @__PURE__ */ vh(xu), bu = Math.PI * 2, wu = 180 / Math.PI, vu = Math.PI / 180;
class Tt {
  /**
   * Creates a new `Point`
   * @param {number} [x=0] - position of the point on the x axis
   * @param {number} [y=0] - position of the point on the y axis
   */
  constructor(t = 0, e = 0) {
    this.x = 0, this.y = 0, this.x = t, this.y = e;
  }
  /**
   * Creates a clone of this point, which is a new instance with the same `x` and `y` values.
   * @example
   * ```ts
   * // Basic point cloning
   * const original = new Point(100, 200);
   * const copy = original.clone();
   *
   * // Clone and modify
   * const modified = original.clone();
   * modified.set(300, 400);
   *
   * // Verify independence
   * console.log(original); // Point(100, 200)
   * console.log(modified); // Point(300, 400)
   * ```
   * @remarks
   * - Creates new Point instance
   * - Deep copies x and y values
   * - Independent from original
   * - Useful for preserving values
   * @returns A clone of this point
   * @see {@link Point.copyFrom} For copying into existing point
   * @see {@link Point.copyTo} For copying to existing point
   */
  clone() {
    return new Tt(this.x, this.y);
  }
  /**
   * Copies x and y from the given point into this point.
   * @example
   * ```ts
   * // Basic copying
   * const source = new Point(100, 200);
   * const target = new Point();
   * target.copyFrom(source);
   *
   * // Copy and chain operations
   * const point = new Point()
   *     .copyFrom(source)
   *     .set(x + 50, y + 50);
   *
   * // Copy from any PointData
   * const data = { x: 10, y: 20 };
   * point.copyFrom(data);
   * ```
   * @param p - The point to copy from
   * @returns The point instance itself
   * @see {@link Point.copyTo} For copying to another point
   * @see {@link Point.clone} For creating new point copy
   */
  copyFrom(t) {
    return this.set(t.x, t.y), this;
  }
  /**
   * Copies this point's x and y into the given point.
   * @example
   * ```ts
   * // Basic copying
   * const source = new Point(100, 200);
   * const target = new Point();
   * source.copyTo(target);
   * ```
   * @param p - The point to copy to. Can be any type that is or extends `PointLike`
   * @returns The point (`p`) with values updated
   * @see {@link Point.copyFrom} For copying from another point
   * @see {@link Point.clone} For creating new point copy
   */
  copyTo(t) {
    return t.set(this.x, this.y), t;
  }
  /**
   * Checks if another point is equal to this point.
   *
   * Compares x and y values using strict equality.
   * @example
   * ```ts
   * // Basic equality check
   * const p1 = new Point(100, 200);
   * const p2 = new Point(100, 200);
   * console.log(p1.equals(p2)); // true
   *
   * // Compare with PointData
   * const data = { x: 100, y: 200 };
   * console.log(p1.equals(data)); // true
   *
   * // Check different points
   * const p3 = new Point(200, 300);
   * console.log(p1.equals(p3)); // false
   * ```
   * @param p - The point to check
   * @returns `true` if both `x` and `y` are equal
   * @see {@link Point.copyFrom} For making points equal
   * @see {@link PointData} For point data interface
   */
  equals(t) {
    return t.x === this.x && t.y === this.y;
  }
  /**
   * Sets the point to a new x and y position.
   *
   * If y is omitted, both x and y will be set to x.
   * @example
   * ```ts
   * // Basic position setting
   * const point = new Point();
   * point.set(100, 200);
   *
   * // Set both x and y to same value
   * point.set(50); // x=50, y=50
   *
   * // Chain with other operations
   * point
   *     .set(10, 20)
   *     .copyTo(otherPoint);
   * ```
   * @param x - Position on the x axis
   * @param y - Position on the y axis, defaults to x
   * @returns The point instance itself
   * @see {@link Point.copyFrom} For copying from another point
   * @see {@link Point.equals} For comparing positions
   */
  set(t = 0, e = t) {
    return this.x = t, this.y = e, this;
  }
  toString() {
    return `[pixi.js/math:Point x=${this.x} y=${this.y}]`;
  }
  /**
   * A static Point object with `x` and `y` values of `0`.
   *
   * This shared instance is reset to zero values when accessed.
   *
   * > [!IMPORTANT] This point is shared and temporary. Do not store references to it.
   * @example
   * ```ts
   * // Use for temporary calculations
   * const tempPoint = Point.shared;
   * tempPoint.set(100, 200);
   * matrix.apply(tempPoint);
   *
   * // Will be reset to (0,0) on next access
   * const fresh = Point.shared; // x=0, y=0
   * ```
   * @readonly
   * @returns A fresh zeroed point for temporary use
   * @see {@link Point.constructor} For creating new points
   * @see {@link PointData} For basic point interface
   */
  static get shared() {
    return Tr.x = 0, Tr.y = 0, Tr;
  }
}
const Tr = new Tt();
class z {
  /**
   * @param a - x scale
   * @param b - y skew
   * @param c - x skew
   * @param d - y scale
   * @param tx - x translation
   * @param ty - y translation
   */
  constructor(t = 1, e = 0, s = 0, r = 1, n = 0, o = 0) {
    this.array = null, this.a = t, this.b = e, this.c = s, this.d = r, this.tx = n, this.ty = o;
  }
  /**
   * Creates a Matrix object based on the given array.
   * Populates matrix components from a flat array in column-major order.
   *
   * > [!NOTE] Array mapping order:
   * > ```
   * > array[0] = a  (x scale)
   * > array[1] = b  (y skew)
   * > array[2] = tx (x translation)
   * > array[3] = c  (x skew)
   * > array[4] = d  (y scale)
   * > array[5] = ty (y translation)
   * > ```
   * @example
   * ```ts
   * // Create matrix from array
   * const matrix = new Matrix();
   * matrix.fromArray([
   *     2, 0,  100,  // a, b, tx
   *     0, 2,  100   // c, d, ty
   * ]);
   *
   * // Create matrix from typed array
   * const float32Array = new Float32Array([
   *     1, 0, 0,     // Scale x1, no skew
   *     0, 1, 0      // No skew, scale x1
   * ]);
   * matrix.fromArray(float32Array);
   * ```
   * @param array - The array to populate the matrix from
   * @see {@link Matrix.toArray} For converting matrix to array
   * @see {@link Matrix.set} For setting values directly
   */
  fromArray(t) {
    this.a = t[0], this.b = t[1], this.c = t[3], this.d = t[4], this.tx = t[2], this.ty = t[5];
  }
  /**
   * Sets the matrix properties directly.
   * All matrix components can be set in one call.
   * @example
   * ```ts
   * // Set to identity matrix
   * matrix.set(1, 0, 0, 1, 0, 0);
   *
   * // Set to scale matrix
   * matrix.set(2, 0, 0, 2, 0, 0); // Scale 2x
   *
   * // Set to translation matrix
   * matrix.set(1, 0, 0, 1, 100, 50); // Move 100,50
   * ```
   * @param a - Scale on x axis
   * @param b - Shear on y axis
   * @param c - Shear on x axis
   * @param d - Scale on y axis
   * @param tx - Translation on x axis
   * @param ty - Translation on y axis
   * @returns This matrix. Good for chaining method calls.
   * @see {@link Matrix.identity} For resetting to identity
   * @see {@link Matrix.fromArray} For setting from array
   */
  set(t, e, s, r, n, o) {
    return this.a = t, this.b = e, this.c = s, this.d = r, this.tx = n, this.ty = o, this;
  }
  /**
   * Creates an array from the current Matrix object.
   *
   * > [!NOTE] The array format is:
   * > ```
   * > Non-transposed:
   * > [a, c, tx,
   * > b, d, ty,
   * > 0, 0, 1]
   * >
   * > Transposed:
   * > [a, b, 0,
   * > c, d, 0,
   * > tx,ty,1]
   * > ```
   * @example
   * ```ts
   * // Basic array conversion
   * const matrix = new Matrix(2, 0, 0, 2, 100, 100);
   * const array = matrix.toArray();
   *
   * // Using existing array
   * const float32Array = new Float32Array(9);
   * matrix.toArray(false, float32Array);
   *
   * // Get transposed array
   * const transposed = matrix.toArray(true);
   * ```
   * @param transpose - Whether to transpose the matrix
   * @param out - Optional Float32Array to store the result
   * @returns The array containing the matrix values
   * @see {@link Matrix.fromArray} For creating matrix from array
   * @see {@link Matrix.array} For cached array storage
   */
  toArray(t, e) {
    this.array || (this.array = new Float32Array(9));
    const s = e || this.array;
    return t ? (s[0] = this.a, s[1] = this.b, s[2] = 0, s[3] = this.c, s[4] = this.d, s[5] = 0, s[6] = this.tx, s[7] = this.ty, s[8] = 1) : (s[0] = this.a, s[1] = this.c, s[2] = this.tx, s[3] = this.b, s[4] = this.d, s[5] = this.ty, s[6] = 0, s[7] = 0, s[8] = 1), s;
  }
  /**
   * Get a new position with the current transformation applied.
   *
   * Can be used to go from a child's coordinate space to the world coordinate space. (e.g. rendering)
   * @example
   * ```ts
   * // Basic point transformation
   * const matrix = new Matrix().translate(100, 50).rotate(Math.PI / 4);
   * const point = new Point(10, 20);
   * const transformed = matrix.apply(point);
   *
   * // Reuse existing point
   * const output = new Point();
   * matrix.apply(point, output);
   * ```
   * @param pos - The origin point to transform
   * @param newPos - Optional point to store the result
   * @returns The transformed point
   * @see {@link Matrix.applyInverse} For inverse transformation
   * @see {@link Point} For point operations
   */
  apply(t, e) {
    e = e || new Tt();
    const s = t.x, r = t.y;
    return e.x = this.a * s + this.c * r + this.tx, e.y = this.b * s + this.d * r + this.ty, e;
  }
  /**
   * Get a new position with the inverse of the current transformation applied.
   *
   * Can be used to go from the world coordinate space to a child's coordinate space. (e.g. input)
   * @example
   * ```ts
   * // Basic inverse transformation
   * const matrix = new Matrix().translate(100, 50).rotate(Math.PI / 4);
   * const worldPoint = new Point(150, 100);
   * const localPoint = matrix.applyInverse(worldPoint);
   *
   * // Reuse existing point
   * const output = new Point();
   * matrix.applyInverse(worldPoint, output);
   *
   * // Convert mouse position to local space
   * const mousePoint = new Point(mouseX, mouseY);
   * const localMouse = matrix.applyInverse(mousePoint);
   * ```
   * @param pos - The origin point to inverse-transform
   * @param newPos - Optional point to store the result
   * @returns The inverse-transformed point
   * @see {@link Matrix.apply} For forward transformation
   * @see {@link Matrix.invert} For getting inverse matrix
   */
  applyInverse(t, e) {
    e = e || new Tt();
    const s = this.a, r = this.b, n = this.c, o = this.d, a = this.tx, h = this.ty, l = 1 / (s * o + n * -r), c = t.x, u = t.y;
    return e.x = o * l * c + -n * l * u + (h * n - a * o) * l, e.y = s * l * u + -r * l * c + (-h * s + a * r) * l, e;
  }
  /**
   * Translates the matrix on the x and y axes.
   * Adds to the position values while preserving scale, rotation and skew.
   * @example
   * ```ts
   * // Basic translation
   * const matrix = new Matrix();
   * matrix.translate(100, 50); // Move right 100, down 50
   *
   * // Chain with other transformations
   * matrix
   *     .scale(2, 2)
   *     .translate(100, 0)
   *     .rotate(Math.PI / 4);
   * ```
   * @param x - How much to translate on the x axis
   * @param y - How much to translate on the y axis
   * @returns This matrix. Good for chaining method calls.
   * @see {@link Matrix.set} For setting position directly
   * @see {@link Matrix.setTransform} For complete transform setup
   */
  translate(t, e) {
    return this.tx += t, this.ty += e, this;
  }
  /**
   * Applies a scale transformation to the matrix.
   * Multiplies the scale values with existing matrix components.
   * @example
   * ```ts
   * // Basic scaling
   * const matrix = new Matrix();
   * matrix.scale(2, 3); // Scale 2x horizontally, 3x vertically
   *
   * // Chain with other transformations
   * matrix
   *     .translate(100, 100)
   *     .scale(2, 2)     // Scales after translation
   *     .rotate(Math.PI / 4);
   * ```
   * @param x - The amount to scale horizontally
   * @param y - The amount to scale vertically
   * @returns This matrix. Good for chaining method calls.
   * @see {@link Matrix.setTransform} For setting scale directly
   * @see {@link Matrix.append} For combining transformations
   */
  scale(t, e) {
    return this.a *= t, this.d *= e, this.c *= t, this.b *= e, this.tx *= t, this.ty *= e, this;
  }
  /**
   * Applies a rotation transformation to the matrix.
   *
   * Rotates around the origin (0,0) by the given angle in radians.
   * @example
   * ```ts
   * // Basic rotation
   * const matrix = new Matrix();
   * matrix.rotate(Math.PI / 4); // Rotate 45 degrees
   *
   * // Chain with other transformations
   * matrix
   *     .translate(100, 100) // Move to rotation center
   *     .rotate(Math.PI)     // Rotate 180 degrees
   *     .scale(2, 2);        // Scale after rotation
   *
   * // Common angles
   * matrix.rotate(Math.PI / 2);  // 90 degrees
   * matrix.rotate(Math.PI);      // 180 degrees
   * matrix.rotate(Math.PI * 2);  // 360 degrees
   * ```
   * @remarks
   * - Rotates around origin point (0,0)
   * - Affects position if translation was set
   * - Uses counter-clockwise rotation
   * - Order of operations matters when chaining
   * @param angle - The angle in radians
   * @returns This matrix. Good for chaining method calls.
   * @see {@link Matrix.setTransform} For setting rotation directly
   * @see {@link Matrix.append} For combining transformations
   */
  rotate(t) {
    const e = Math.cos(t), s = Math.sin(t), r = this.a, n = this.c, o = this.tx;
    return this.a = r * e - this.b * s, this.b = r * s + this.b * e, this.c = n * e - this.d * s, this.d = n * s + this.d * e, this.tx = o * e - this.ty * s, this.ty = o * s + this.ty * e, this;
  }
  /**
   * Appends the given Matrix to this Matrix.
   * Combines two matrices by multiplying them together: this = this * matrix
   * @example
   * ```ts
   * // Basic matrix combination
   * const matrix = new Matrix();
   * const other = new Matrix().translate(100, 0).rotate(Math.PI / 4);
   * matrix.append(other);
   * ```
   * @remarks
   * - Order matters: A.append(B) !== B.append(A)
   * - Modifies current matrix
   * - Preserves transformation order
   * - Commonly used for combining transforms
   * @param matrix - The matrix to append
   * @returns This matrix. Good for chaining method calls.
   * @see {@link Matrix.prepend} For prepending transformations
   * @see {@link Matrix.appendFrom} For appending two external matrices
   */
  append(t) {
    const e = this.a, s = this.b, r = this.c, n = this.d;
    return this.a = t.a * e + t.b * r, this.b = t.a * s + t.b * n, this.c = t.c * e + t.d * r, this.d = t.c * s + t.d * n, this.tx = t.tx * e + t.ty * r + this.tx, this.ty = t.tx * s + t.ty * n + this.ty, this;
  }
  /**
   * Appends two matrices and sets the result to this matrix.
   * Performs matrix multiplication: this = A * B
   * @example
   * ```ts
   * // Basic matrix multiplication
   * const result = new Matrix();
   * const matrixA = new Matrix().scale(2, 2);
   * const matrixB = new Matrix().rotate(Math.PI / 4);
   * result.appendFrom(matrixA, matrixB);
   * ```
   * @remarks
   * - Order matters: A * B !== B * A
   * - Creates a new transformation from two others
   * - More efficient than append() for multiple operations
   * - Does not modify input matrices
   * @param a - The first matrix to multiply
   * @param b - The second matrix to multiply
   * @returns This matrix. Good for chaining method calls.
   * @see {@link Matrix.append} For single matrix combination
   * @see {@link Matrix.prepend} For reverse order multiplication
   */
  appendFrom(t, e) {
    const s = t.a, r = t.b, n = t.c, o = t.d, a = t.tx, h = t.ty, l = e.a, c = e.b, u = e.c, f = e.d;
    return this.a = s * l + r * u, this.b = s * c + r * f, this.c = n * l + o * u, this.d = n * c + o * f, this.tx = a * l + h * u + e.tx, this.ty = a * c + h * f + e.ty, this;
  }
  /**
   * Sets the matrix based on all the available properties.
   * Combines position, scale, rotation, skew and pivot in a single operation.
   * @example
   * ```ts
   * // Basic transform setup
   * const matrix = new Matrix();
   * matrix.setTransform(
   *     100, 100,    // position
   *     0, 0,        // pivot
   *     2, 2,        // scale
   *     Math.PI / 4, // rotation (45 degrees)
   *     0, 0         // skew
   * );
   * ```
   * @remarks
   * - Updates all matrix components at once
   * - More efficient than separate transform calls
   * - Uses radians for rotation and skew
   * - Pivot affects rotation center
   * @param x - Position on the x axis
   * @param y - Position on the y axis
   * @param pivotX - Pivot on the x axis
   * @param pivotY - Pivot on the y axis
   * @param scaleX - Scale on the x axis
   * @param scaleY - Scale on the y axis
   * @param rotation - Rotation in radians
   * @param skewX - Skew on the x axis
   * @param skewY - Skew on the y axis
   * @returns This matrix. Good for chaining method calls.
   * @see {@link Matrix.decompose} For extracting transform properties
   * @see {@link TransformableObject} For transform data structure
   */
  setTransform(t, e, s, r, n, o, a, h, l) {
    return this.a = Math.cos(a + l) * n, this.b = Math.sin(a + l) * n, this.c = -Math.sin(a - h) * o, this.d = Math.cos(a - h) * o, this.tx = t - (s * this.a + r * this.c), this.ty = e - (s * this.b + r * this.d), this;
  }
  /**
   * Prepends the given Matrix to this Matrix.
   * Combines two matrices by multiplying them together: this = matrix * this
   * @example
   * ```ts
   * // Basic matrix prepend
   * const matrix = new Matrix().scale(2, 2);
   * const other = new Matrix().translate(100, 0);
   * matrix.prepend(other); // Translation happens before scaling
   * ```
   * @remarks
   * - Order matters: A.prepend(B) !== B.prepend(A)
   * - Modifies current matrix
   * - Reverses transformation order compared to append()
   * @param matrix - The matrix to prepend
   * @returns This matrix. Good for chaining method calls.
   * @see {@link Matrix.append} For appending transformations
   * @see {@link Matrix.appendFrom} For combining external matrices
   */
  prepend(t) {
    const e = this.tx;
    if (t.a !== 1 || t.b !== 0 || t.c !== 0 || t.d !== 1) {
      const s = this.a, r = this.c;
      this.a = s * t.a + this.b * t.c, this.b = s * t.b + this.b * t.d, this.c = r * t.a + this.d * t.c, this.d = r * t.b + this.d * t.d;
    }
    return this.tx = e * t.a + this.ty * t.c + t.tx, this.ty = e * t.b + this.ty * t.d + t.ty, this;
  }
  /**
   * Decomposes the matrix into its individual transform components.
   * Extracts position, scale, rotation and skew values from the matrix.
   * @example
   * ```ts
   * // Basic decomposition
   * const matrix = new Matrix()
   *     .translate(100, 100)
   *     .rotate(Math.PI / 4)
   *     .scale(2, 2);
   *
   * const transform = {
   *     position: new Point(),
   *     scale: new Point(),
   *     pivot: new Point(),
   *     skew: new Point(),
   *     rotation: 0
   * };
   *
   * matrix.decompose(transform);
   * console.log(transform.position); // Point(100, 100)
   * console.log(transform.rotation); // ~0.785 (PI/4)
   * console.log(transform.scale); // Point(2, 2)
   * ```
   * @remarks
   * - Handles combined transformations
   * - Accounts for pivot points
   * - Chooses between rotation/skew based on transform type
   * - Uses radians for rotation and skew
   * @param transform - The transform object to store the decomposed values
   * @returns The transform with the newly applied properties
   * @see {@link Matrix.setTransform} For composing from components
   * @see {@link TransformableObject} For transform structure
   */
  decompose(t) {
    const e = this.a, s = this.b, r = this.c, n = this.d, o = t.pivot, a = -Math.atan2(-r, n), h = Math.atan2(s, e), l = Math.abs(a + h);
    return l < 1e-5 || Math.abs(bu - l) < 1e-5 ? (t.rotation = h, t.skew.x = t.skew.y = 0) : (t.rotation = 0, t.skew.x = a, t.skew.y = h), t.scale.x = Math.sqrt(e * e + s * s), t.scale.y = Math.sqrt(r * r + n * n), t.position.x = this.tx + (o.x * e + o.y * r), t.position.y = this.ty + (o.x * s + o.y * n), t;
  }
  /**
   * Inverts this matrix.
   * Creates the matrix that when multiplied with this matrix results in an identity matrix.
   * @example
   * ```ts
   * // Basic matrix inversion
   * const matrix = new Matrix()
   *     .translate(100, 50)
   *     .scale(2, 2);
   *
   * matrix.invert(); // Now transforms in opposite direction
   *
   * // Verify inversion
   * const point = new Point(50, 50);
   * const transformed = matrix.apply(point);
   * const original = matrix.invert().apply(transformed);
   * // original ≈ point
   * ```
   * @remarks
   * - Modifies the current matrix
   * - Useful for reversing transformations
   * - Cannot invert matrices with zero determinant
   * @returns This matrix. Good for chaining method calls.
   * @see {@link Matrix.identity} For resetting to identity
   * @see {@link Matrix.applyInverse} For inverse transformations
   */
  invert() {
    const t = this.a, e = this.b, s = this.c, r = this.d, n = this.tx, o = t * r - e * s;
    return this.a = r / o, this.b = -e / o, this.c = -s / o, this.d = t / o, this.tx = (s * this.ty - r * n) / o, this.ty = -(t * this.ty - e * n) / o, this;
  }
  /**
   * Checks if this matrix is an identity matrix.
   *
   * An identity matrix has no transformations applied (default state).
   * @example
   * ```ts
   * // Check if matrix is identity
   * const matrix = new Matrix();
   * console.log(matrix.isIdentity()); // true
   *
   * // Check after transformations
   * matrix.translate(100, 0);
   * console.log(matrix.isIdentity()); // false
   *
   * // Reset and verify
   * matrix.identity();
   * console.log(matrix.isIdentity()); // true
   * ```
   * @remarks
   * - Verifies a = 1, d = 1 (no scale)
   * - Verifies b = 0, c = 0 (no skew)
   * - Verifies tx = 0, ty = 0 (no translation)
   * @returns True if matrix has no transformations
   * @see {@link Matrix.identity} For resetting to identity
   * @see {@link Matrix.IDENTITY} For constant identity matrix
   */
  isIdentity() {
    return this.a === 1 && this.b === 0 && this.c === 0 && this.d === 1 && this.tx === 0 && this.ty === 0;
  }
  /**
   * Resets this Matrix to an identity (default) matrix.
   * Sets all components to their default values: scale=1, no skew, no translation.
   * @example
   * ```ts
   * // Reset transformed matrix
   * const matrix = new Matrix()
   *     .scale(2, 2)
   *     .rotate(Math.PI / 4);
   * matrix.identity(); // Back to default state
   *
   * // Chain after reset
   * matrix
   *     .identity()
   *     .translate(100, 100)
   *     .scale(2, 2);
   *
   * // Compare with identity constant
   * const isDefault = matrix.equals(Matrix.IDENTITY);
   * ```
   * @remarks
   * - Sets a=1, d=1 (default scale)
   * - Sets b=0, c=0 (no skew)
   * - Sets tx=0, ty=0 (no translation)
   * @returns This matrix. Good for chaining method calls.
   * @see {@link Matrix.IDENTITY} For constant identity matrix
   * @see {@link Matrix.isIdentity} For checking identity state
   */
  identity() {
    return this.a = 1, this.b = 0, this.c = 0, this.d = 1, this.tx = 0, this.ty = 0, this;
  }
  /**
   * Creates a new Matrix object with the same values as this one.
   * @returns A copy of this matrix. Good for chaining method calls.
   */
  clone() {
    const t = new z();
    return t.a = this.a, t.b = this.b, t.c = this.c, t.d = this.d, t.tx = this.tx, t.ty = this.ty, t;
  }
  /**
   * Creates a new Matrix object with the same values as this one.
   * @param matrix
   * @example
   * ```ts
   * // Basic matrix cloning
   * const matrix = new Matrix()
   *     .translate(100, 100)
   *     .rotate(Math.PI / 4);
   * const copy = matrix.clone();
   *
   * // Clone and modify
   * const modified = matrix.clone()
   *     .scale(2, 2);
   *
   * // Compare matrices
   * console.log(matrix.equals(copy));     // true
   * console.log(matrix.equals(modified)); // false
   * ```
   * @returns A copy of this matrix. Good for chaining method calls.
   * @see {@link Matrix.copyTo} For copying to existing matrix
   * @see {@link Matrix.copyFrom} For copying from another matrix
   */
  copyTo(t) {
    return t.a = this.a, t.b = this.b, t.c = this.c, t.d = this.d, t.tx = this.tx, t.ty = this.ty, t;
  }
  /**
   * Changes the values of the matrix to be the same as the ones in given matrix.
   * @example
   * ```ts
   * // Basic matrix copying
   * const source = new Matrix()
   *     .translate(100, 100)
   *     .rotate(Math.PI / 4);
   * const target = new Matrix();
   * target.copyFrom(source);
   * ```
   * @param matrix - The matrix to copy from
   * @returns This matrix. Good for chaining method calls.
   * @see {@link Matrix.clone} For creating new matrix copy
   * @see {@link Matrix.copyTo} For copying to another matrix
   */
  copyFrom(t) {
    return this.a = t.a, this.b = t.b, this.c = t.c, this.d = t.d, this.tx = t.tx, this.ty = t.ty, this;
  }
  /**
   * Checks if this matrix equals another matrix.
   * Compares all components for exact equality.
   * @example
   * ```ts
   * // Basic equality check
   * const m1 = new Matrix();
   * const m2 = new Matrix();
   * console.log(m1.equals(m2)); // true
   *
   * // Compare transformed matrices
   * const transform = new Matrix()
   *     .translate(100, 100)
   * const clone = new Matrix()
   *     .scale(2, 2);
   * console.log(transform.equals(clone)); // false
   * ```
   * @param matrix - The matrix to compare to
   * @returns True if matrices are identical
   * @see {@link Matrix.copyFrom} For copying matrix values
   * @see {@link Matrix.isIdentity} For identity comparison
   */
  equals(t) {
    return t.a === this.a && t.b === this.b && t.c === this.c && t.d === this.d && t.tx === this.tx && t.ty === this.ty;
  }
  toString() {
    return `[pixi.js:Matrix a=${this.a} b=${this.b} c=${this.c} d=${this.d} tx=${this.tx} ty=${this.ty}]`;
  }
  /**
   * A default (identity) matrix with no transformations applied.
   *
   * > [!IMPORTANT] This is a shared read-only object. Create a new Matrix if you need to modify it.
   * @example
   * ```ts
   * // Get identity matrix reference
   * const identity = Matrix.IDENTITY;
   * console.log(identity.isIdentity()); // true
   *
   * // Compare with identity
   * const matrix = new Matrix();
   * console.log(matrix.equals(Matrix.IDENTITY)); // true
   *
   * // Create new matrix instead of modifying IDENTITY
   * const transform = new Matrix()
   *     .copyFrom(Matrix.IDENTITY)
   *     .translate(100, 100);
   * ```
   * @readonly
   * @returns A read-only identity matrix
   * @see {@link Matrix.shared} For temporary calculations
   * @see {@link Matrix.identity} For resetting matrices
   */
  static get IDENTITY() {
    return Su.identity();
  }
  /**
   * A static Matrix that can be used to avoid creating new objects.
   * Will always ensure the matrix is reset to identity when requested.
   *
   * > [!IMPORTANT] This matrix is shared and temporary. Do not store references to it.
   * @example
   * ```ts
   * // Use for temporary calculations
   * const tempMatrix = Matrix.shared;
   * tempMatrix.translate(100, 100).rotate(Math.PI / 4);
   * const point = tempMatrix.apply({ x: 10, y: 20 });
   *
   * // Will be reset to identity on next access
   * const fresh = Matrix.shared; // Back to identity
   * ```
   * @remarks
   * - Always returns identity matrix
   * - Safe to modify temporarily
   * - Not safe to store references
   * - Useful for one-off calculations
   * @readonly
   * @returns A fresh identity matrix for temporary use
   * @see {@link Matrix.IDENTITY} For immutable identity matrix
   * @see {@link Matrix.identity} For resetting matrices
   */
  static get shared() {
    return Au.identity();
  }
}
const Au = new z(), Su = new z(), $e = [1, 1, 0, -1, -1, -1, 0, 1, 1, 1, 0, -1, -1, -1, 0, 1], Ye = [0, 1, 1, 1, 0, -1, -1, -1, 0, 1, 1, 1, 0, -1, -1, -1], Xe = [0, -1, -1, -1, 0, 1, 1, 1, 0, 1, 1, 1, 0, -1, -1, -1], je = [1, 1, 0, -1, -1, -1, 0, 1, -1, -1, 0, 1, 1, 1, 0, -1], dn = [], Ah = [], Ci = Math.sign;
function Tu() {
  for (let i = 0; i < 16; i++) {
    const t = [];
    dn.push(t);
    for (let e = 0; e < 16; e++) {
      const s = Ci($e[i] * $e[e] + Xe[i] * Ye[e]), r = Ci(Ye[i] * $e[e] + je[i] * Ye[e]), n = Ci($e[i] * Xe[e] + Xe[i] * je[e]), o = Ci(Ye[i] * Xe[e] + je[i] * je[e]);
      for (let a = 0; a < 16; a++)
        if ($e[a] === s && Ye[a] === r && Xe[a] === n && je[a] === o) {
          t.push(a);
          break;
        }
    }
  }
  for (let i = 0; i < 16; i++) {
    const t = new z();
    t.set($e[i], Ye[i], Xe[i], je[i], 0, 0), Ah.push(t);
  }
}
Tu();
const $ = {
  /**
   * | Rotation | Direction |
   * |----------|-----------|
   * | 0°       | East      |
   * @group groupD8
   * @type {GD8Symmetry}
   */
  E: 0,
  /**
   * | Rotation | Direction |
   * |----------|-----------|
   * | 45°↻     | Southeast |
   * @group groupD8
   * @type {GD8Symmetry}
   */
  SE: 1,
  /**
   * | Rotation | Direction |
   * |----------|-----------|
   * | 90°↻     | South     |
   * @group groupD8
   * @type {GD8Symmetry}
   */
  S: 2,
  /**
   * | Rotation | Direction |
   * |----------|-----------|
   * | 135°↻    | Southwest |
   * @group groupD8
   * @type {GD8Symmetry}
   */
  SW: 3,
  /**
   * | Rotation | Direction |
   * |----------|-----------|
   * | 180°     | West      |
   * @group groupD8
   * @type {GD8Symmetry}
   */
  W: 4,
  /**
   * | Rotation    | Direction    |
   * |-------------|--------------|
   * | -135°/225°↻ | Northwest    |
   * @group groupD8
   * @type {GD8Symmetry}
   */
  NW: 5,
  /**
   * | Rotation    | Direction    |
   * |-------------|--------------|
   * | -90°/270°↻  | North        |
   * @group groupD8
   * @type {GD8Symmetry}
   */
  N: 6,
  /**
   * | Rotation    | Direction    |
   * |-------------|--------------|
   * | -45°/315°↻  | Northeast    |
   * @group groupD8
   * @type {GD8Symmetry}
   */
  NE: 7,
  /**
   * Reflection about Y-axis.
   * @group groupD8
   * @type {GD8Symmetry}
   */
  MIRROR_VERTICAL: 8,
  /**
   * Reflection about the main diagonal.
   * @group groupD8
   * @type {GD8Symmetry}
   */
  MAIN_DIAGONAL: 10,
  /**
   * Reflection about X-axis.
   * @group groupD8
   * @type {GD8Symmetry}
   */
  MIRROR_HORIZONTAL: 12,
  /**
   * Reflection about reverse diagonal.
   * @group groupD8
   * @type {GD8Symmetry}
   */
  REVERSE_DIAGONAL: 14,
  /**
   * @group groupD8
   * @param {GD8Symmetry} ind - sprite rotation angle.
   * @returns {GD8Symmetry} The X-component of the U-axis
   *    after rotating the axes.
   */
  uX: (i) => $e[i],
  /**
   * @group groupD8
   * @param {GD8Symmetry} ind - sprite rotation angle.
   * @returns {GD8Symmetry} The Y-component of the U-axis
   *    after rotating the axes.
   */
  uY: (i) => Ye[i],
  /**
   * @group groupD8
   * @param {GD8Symmetry} ind - sprite rotation angle.
   * @returns {GD8Symmetry} The X-component of the V-axis
   *    after rotating the axes.
   */
  vX: (i) => Xe[i],
  /**
   * @group groupD8
   * @param {GD8Symmetry} ind - sprite rotation angle.
   * @returns {GD8Symmetry} The Y-component of the V-axis
   *    after rotating the axes.
   */
  vY: (i) => je[i],
  /**
   * @group groupD8
   * @param {GD8Symmetry} rotation - symmetry whose opposite
   *   is needed. Only rotations have opposite symmetries while
   *   reflections don't.
   * @returns {GD8Symmetry} The opposite symmetry of `rotation`
   */
  inv: (i) => i & 8 ? i & 15 : -i & 7,
  /**
   * Composes the two D8 operations.
   *
   * Taking `^` as reflection:
   *
   * |       | E=0 | S=2 | W=4 | N=6 | E^=8 | S^=10 | W^=12 | N^=14 |
   * |-------|-----|-----|-----|-----|------|-------|-------|-------|
   * | E=0   | E   | S   | W   | N   | E^   | S^    | W^    | N^    |
   * | S=2   | S   | W   | N   | E   | S^   | W^    | N^    | E^    |
   * | W=4   | W   | N   | E   | S   | W^   | N^    | E^    | S^    |
   * | N=6   | N   | E   | S   | W   | N^   | E^    | S^    | W^    |
   * | E^=8  | E^  | N^  | W^  | S^  | E    | N     | W     | S     |
   * | S^=10 | S^  | E^  | N^  | W^  | S    | E     | N     | W     |
   * | W^=12 | W^  | S^  | E^  | N^  | W    | S     | E     | N     |
   * | N^=14 | N^  | W^  | S^  | E^  | N    | W     | S     | E     |
   *
   * [This is a Cayley table]{@link https://en.wikipedia.org/wiki/Cayley_table}
   * @group groupD8
   * @param {GD8Symmetry} rotationSecond - Second operation, which
   *   is the row in the above cayley table.
   * @param {GD8Symmetry} rotationFirst - First operation, which
   *   is the column in the above cayley table.
   * @returns {GD8Symmetry} Composed operation
   */
  add: (i, t) => dn[i][t],
  /**
   * Reverse of `add`.
   * @group groupD8
   * @param {GD8Symmetry} rotationSecond - Second operation
   * @param {GD8Symmetry} rotationFirst - First operation
   * @returns {GD8Symmetry} Result
   */
  sub: (i, t) => dn[i][$.inv(t)],
  /**
   * Adds 180 degrees to rotation, which is a commutative
   * operation.
   * @group groupD8
   * @param {number} rotation - The number to rotate.
   * @returns {number} Rotated number
   */
  rotate180: (i) => i ^ 4,
  /**
   * Checks if the rotation angle is vertical, i.e. south
   * or north. It doesn't work for reflections.
   * @group groupD8
   * @param {GD8Symmetry} rotation - The number to check.
   * @returns {boolean} Whether or not the direction is vertical
   */
  isVertical: (i) => (i & 3) === 2,
  // rotation % 4 === 2
  /**
   * Approximates the vector `V(dx,dy)` into one of the
   * eight directions provided by `groupD8`.
   * @group groupD8
   * @param {number} dx - X-component of the vector
   * @param {number} dy - Y-component of the vector
   * @returns {GD8Symmetry} Approximation of the vector into
   *  one of the eight symmetries.
   */
  byDirection: (i, t) => Math.abs(i) * 2 <= Math.abs(t) ? t >= 0 ? $.S : $.N : Math.abs(t) * 2 <= Math.abs(i) ? i > 0 ? $.E : $.W : t > 0 ? i > 0 ? $.SE : $.SW : i > 0 ? $.NE : $.NW,
  /**
   * Helps sprite to compensate texture packer rotation.
   * @group groupD8
   * @param {Matrix} matrix - sprite world matrix
   * @param {GD8Symmetry} rotation - The rotation factor to use.
   * @param {number} tx - sprite anchoring
   * @param {number} ty - sprite anchoring
   */
  matrixAppendRotationInv: (i, t, e = 0, s = 0) => {
    const r = Ah[$.inv(t)];
    r.tx = e, r.ty = s, i.append(r);
  },
  /**
   * Transforms rectangle coordinates based on texture packer rotation.
   * Used when texture atlas pages are rotated and coordinates need to be adjusted.
   * @group groupD8
   * @param {RectangleLike} rect - Rectangle with original coordinates to transform
   * @param {RectangleLike} sourceFrame - Source texture frame (includes offset and dimensions)
   * @param {GD8Symmetry} rotation - The groupD8 rotation value
   * @param {Rectangle} out - Rectangle to store the result
   * @returns {Rectangle} Transformed coordinates (includes source frame offset)
   */
  transformRectCoords: (i, t, e, s) => {
    const { x: r, y: n, width: o, height: a } = i, { x: h, y: l, width: c, height: u } = t;
    return e === $.E ? (s.set(r + h, n + l, o, a), s) : e === $.S ? s.set(
      c - n - a + h,
      r + l,
      a,
      o
    ) : e === $.W ? s.set(
      c - r - o + h,
      u - n - a + l,
      o,
      a
    ) : e === $.N ? s.set(
      n + h,
      u - r - o + l,
      a,
      o
    ) : s.set(r + h, n + l, o, a);
  }
}, Pi = [new Tt(), new Tt(), new Tt(), new Tt()];
class tt {
  /**
   * @param x - The X coordinate of the upper-left corner of the rectangle
   * @param y - The Y coordinate of the upper-left corner of the rectangle
   * @param width - The overall width of the rectangle
   * @param height - The overall height of the rectangle
   */
  constructor(t = 0, e = 0, s = 0, r = 0) {
    this.type = "rectangle", this.x = Number(t), this.y = Number(e), this.width = Number(s), this.height = Number(r);
  }
  /**
   * Returns the left edge (x-coordinate) of the rectangle.
   * @example
   * ```ts
   * // Get left edge position
   * const rect = new Rectangle(100, 100, 200, 150);
   * console.log(rect.left); // 100
   *
   * // Use in alignment calculations
   * sprite.x = rect.left + padding;
   *
   * // Compare positions
   * if (point.x > rect.left) {
   *     console.log('Point is right of rectangle');
   * }
   * ```
   * @readonly
   * @returns The x-coordinate of the left edge
   * @see {@link Rectangle.right} For right edge position
   * @see {@link Rectangle.x} For direct x-coordinate access
   */
  get left() {
    return this.x;
  }
  /**
   * Returns the right edge (x + width) of the rectangle.
   * @example
   * ```ts
   * // Get right edge position
   * const rect = new Rectangle(100, 100, 200, 150);
   * console.log(rect.right); // 300
   *
   * // Align to right edge
   * sprite.x = rect.right - sprite.width;
   *
   * // Check boundaries
   * if (point.x < rect.right) {
   *     console.log('Point is inside right bound');
   * }
   * ```
   * @readonly
   * @returns The x-coordinate of the right edge
   * @see {@link Rectangle.left} For left edge position
   * @see {@link Rectangle.width} For width value
   */
  get right() {
    return this.x + this.width;
  }
  /**
   * Returns the top edge (y-coordinate) of the rectangle.
   * @example
   * ```ts
   * // Get top edge position
   * const rect = new Rectangle(100, 100, 200, 150);
   * console.log(rect.top); // 100
   *
   * // Position above rectangle
   * sprite.y = rect.top - sprite.height;
   *
   * // Check vertical position
   * if (point.y > rect.top) {
   *     console.log('Point is below top edge');
   * }
   * ```
   * @readonly
   * @returns The y-coordinate of the top edge
   * @see {@link Rectangle.bottom} For bottom edge position
   * @see {@link Rectangle.y} For direct y-coordinate access
   */
  get top() {
    return this.y;
  }
  /**
   * Returns the bottom edge (y + height) of the rectangle.
   * @example
   * ```ts
   * // Get bottom edge position
   * const rect = new Rectangle(100, 100, 200, 150);
   * console.log(rect.bottom); // 250
   *
   * // Stack below rectangle
   * sprite.y = rect.bottom + margin;
   *
   * // Check vertical bounds
   * if (point.y < rect.bottom) {
   *     console.log('Point is above bottom edge');
   * }
   * ```
   * @readonly
   * @returns The y-coordinate of the bottom edge
   * @see {@link Rectangle.top} For top edge position
   * @see {@link Rectangle.height} For height value
   */
  get bottom() {
    return this.y + this.height;
  }
  /**
   * Determines whether the Rectangle is empty (has no area).
   * @example
   * ```ts
   * // Check zero dimensions
   * const rect = new Rectangle(100, 100, 0, 50);
   * console.log(rect.isEmpty()); // true
   * ```
   * @returns True if the rectangle has no area
   * @see {@link Rectangle.width} For width value
   * @see {@link Rectangle.height} For height value
   */
  isEmpty() {
    return this.left === this.right || this.top === this.bottom;
  }
  /**
   * A constant empty rectangle. This is a new object every time the property is accessed.
   * @example
   * ```ts
   * // Get fresh empty rectangle
   * const empty = Rectangle.EMPTY;
   * console.log(empty.isEmpty()); // true
   * ```
   * @returns A new empty rectangle instance
   * @see {@link Rectangle.isEmpty} For empty state testing
   */
  static get EMPTY() {
    return new tt(0, 0, 0, 0);
  }
  /**
   * Creates a clone of this Rectangle
   * @example
   * ```ts
   * // Basic cloning
   * const original = new Rectangle(100, 100, 200, 150);
   * const copy = original.clone();
   *
   * // Clone and modify
   * const modified = original.clone();
   * modified.width *= 2;
   * modified.height += 50;
   *
   * // Verify independence
   * console.log(original.width);  // 200
   * console.log(modified.width);  // 400
   * ```
   * @returns A copy of the rectangle
   * @see {@link Rectangle.copyFrom} For copying into existing rectangle
   * @see {@link Rectangle.copyTo} For copying to another rectangle
   */
  clone() {
    return new tt(this.x, this.y, this.width, this.height);
  }
  /**
   * Converts a Bounds object to a Rectangle object.
   * @example
   * ```ts
   * // Convert bounds to rectangle
   * const bounds = container.getBounds();
   * const rect = new Rectangle().copyFromBounds(bounds);
   * ```
   * @param bounds - The bounds to copy and convert to a rectangle
   * @returns Returns itself
   * @see {@link Bounds} For bounds object structure
   * @see {@link Rectangle.getBounds} For getting rectangle bounds
   */
  copyFromBounds(t) {
    return this.x = t.minX, this.y = t.minY, this.width = t.maxX - t.minX, this.height = t.maxY - t.minY, this;
  }
  /**
   * Copies another rectangle to this one.
   * @example
   * ```ts
   * // Basic copying
   * const source = new Rectangle(100, 100, 200, 150);
   * const target = new Rectangle();
   * target.copyFrom(source);
   *
   * // Chain with other operations
   * const rect = new Rectangle()
   *     .copyFrom(source)
   *     .pad(10);
   * ```
   * @param rectangle - The rectangle to copy from
   * @returns Returns itself
   * @see {@link Rectangle.copyTo} For copying to another rectangle
   * @see {@link Rectangle.clone} For creating new rectangle copy
   */
  copyFrom(t) {
    return this.x = t.x, this.y = t.y, this.width = t.width, this.height = t.height, this;
  }
  /**
   * Copies this rectangle to another one.
   * @example
   * ```ts
   * // Basic copying
   * const source = new Rectangle(100, 100, 200, 150);
   * const target = new Rectangle();
   * source.copyTo(target);
   *
   * // Chain with other operations
   * const result = source
   *     .copyTo(new Rectangle())
   *     .getBounds();
   * ```
   * @param rectangle - The rectangle to copy to
   * @returns Returns given parameter
   * @see {@link Rectangle.copyFrom} For copying from another rectangle
   * @see {@link Rectangle.clone} For creating new rectangle copy
   */
  copyTo(t) {
    return t.copyFrom(this), t;
  }
  /**
   * Checks whether the x and y coordinates given are contained within this Rectangle
   * @example
   * ```ts
   * // Basic containment check
   * const rect = new Rectangle(100, 100, 200, 150);
   * const isInside = rect.contains(150, 125); // true
   * // Check edge cases
   * console.log(rect.contains(100, 100)); // true (on edge)
   * console.log(rect.contains(300, 250)); // false (outside)
   * ```
   * @param x - The X coordinate of the point to test
   * @param y - The Y coordinate of the point to test
   * @returns Whether the x/y coordinates are within this Rectangle
   * @see {@link Rectangle.containsRect} For rectangle containment
   * @see {@link Rectangle.strokeContains} For checking stroke intersection
   */
  contains(t, e) {
    return this.width <= 0 || this.height <= 0 ? !1 : t >= this.x && t < this.x + this.width && e >= this.y && e < this.y + this.height;
  }
  /**
   * Checks whether the x and y coordinates given are contained within this rectangle including the stroke.
   * @example
   * ```ts
   * // Basic stroke check
   * const rect = new Rectangle(100, 100, 200, 150);
   * const isOnStroke = rect.strokeContains(150, 100, 4); // 4px line width
   *
   * // Check with different alignments
   * const innerStroke = rect.strokeContains(150, 100, 4, 1);   // Inside
   * const centerStroke = rect.strokeContains(150, 100, 4, 0.5); // Centered
   * const outerStroke = rect.strokeContains(150, 100, 4, 0);   // Outside
   * ```
   * @param x - The X coordinate of the point to test
   * @param y - The Y coordinate of the point to test
   * @param strokeWidth - The width of the line to check
   * @param alignment - The alignment of the stroke (1 = inner, 0.5 = centered, 0 = outer)
   * @returns Whether the x/y coordinates are within this rectangle's stroke
   * @see {@link Rectangle.contains} For checking fill containment
   * @see {@link Rectangle.getBounds} For getting stroke bounds
   */
  strokeContains(t, e, s, r = 0.5) {
    const { width: n, height: o } = this;
    if (n <= 0 || o <= 0)
      return !1;
    const a = this.x, h = this.y, l = s * (1 - r), c = s - l, u = a - l, f = a + n + l, d = h - l, _ = h + o + l, p = a + c, m = a + n - c, g = h + c, y = h + o - c;
    return t >= u && t <= f && e >= d && e <= _ && !(t > p && t < m && e > g && e < y);
  }
  /**
   * Determines whether the `other` Rectangle transformed by `transform` intersects with `this` Rectangle object.
   * Returns true only if the area of the intersection is >0, this means that Rectangles
   * sharing a side are not overlapping. Another side effect is that an arealess rectangle
   * (width or height equal to zero) can't intersect any other rectangle.
   * @param {Rectangle} other - The Rectangle to intersect with `this`.
   * @param {Matrix} transform - The transformation matrix of `other`.
   * @returns {boolean} A value of `true` if the transformed `other` Rectangle intersects with `this`; otherwise `false`.
   */
  /**
   * Determines whether the `other` Rectangle transformed by `transform` intersects with `this` Rectangle object.
   *
   * Returns true only if the area of the intersection is greater than 0.
   * This means that rectangles sharing only a side are not considered intersecting.
   * @example
   * ```ts
   * // Basic intersection check
   * const rect1 = new Rectangle(0, 0, 100, 100);
   * const rect2 = new Rectangle(50, 50, 100, 100);
   * console.log(rect1.intersects(rect2)); // true
   *
   * // With transformation matrix
   * const matrix = new Matrix();
   * matrix.rotate(Math.PI / 4); // 45 degrees
   * console.log(rect1.intersects(rect2, matrix)); // Checks with rotation
   *
   * // Edge cases
   * const zeroWidth = new Rectangle(0, 0, 0, 100);
   * console.log(rect1.intersects(zeroWidth)); // false (no area)
   * ```
   * @remarks
   * - Returns true only if intersection area is > 0
   * - Rectangles sharing only a side are not intersecting
   * - Zero-area rectangles cannot intersect anything
   * - Supports optional transformation matrix
   * @param other - The Rectangle to intersect with `this`
   * @param transform - Optional transformation matrix of `other`
   * @returns True if the transformed `other` Rectangle intersects with `this`
   * @see {@link Rectangle.containsRect} For containment testing
   * @see {@link Rectangle.contains} For point testing
   */
  intersects(t, e) {
    if (!e) {
      const T = this.x < t.x ? t.x : this.x;
      if ((this.right > t.right ? t.right : this.right) <= T)
        return !1;
      const C = this.y < t.y ? t.y : this.y;
      return (this.bottom > t.bottom ? t.bottom : this.bottom) > C;
    }
    const s = this.left, r = this.right, n = this.top, o = this.bottom;
    if (r <= s || o <= n)
      return !1;
    const a = Pi[0].set(t.left, t.top), h = Pi[1].set(t.left, t.bottom), l = Pi[2].set(t.right, t.top), c = Pi[3].set(t.right, t.bottom);
    if (l.x <= a.x || h.y <= a.y)
      return !1;
    const u = Math.sign(e.a * e.d - e.b * e.c);
    if (u === 0 || (e.apply(a, a), e.apply(h, h), e.apply(l, l), e.apply(c, c), Math.max(a.x, h.x, l.x, c.x) <= s || Math.min(a.x, h.x, l.x, c.x) >= r || Math.max(a.y, h.y, l.y, c.y) <= n || Math.min(a.y, h.y, l.y, c.y) >= o))
      return !1;
    const f = u * (h.y - a.y), d = u * (a.x - h.x), _ = f * s + d * n, p = f * r + d * n, m = f * s + d * o, g = f * r + d * o;
    if (Math.max(_, p, m, g) <= f * a.x + d * a.y || Math.min(_, p, m, g) >= f * c.x + d * c.y)
      return !1;
    const y = u * (a.y - l.y), x = u * (l.x - a.x), b = y * s + x * n, A = y * r + x * n, w = y * s + x * o, v = y * r + x * o;
    return !(Math.max(b, A, w, v) <= y * a.x + x * a.y || Math.min(b, A, w, v) >= y * c.x + x * c.y);
  }
  /**
   * Pads the rectangle making it grow in all directions.
   *
   * If paddingY is omitted, both paddingX and paddingY will be set to paddingX.
   * @example
   * ```ts
   * // Basic padding
   * const rect = new Rectangle(100, 100, 200, 150);
   * rect.pad(10); // Adds 10px padding on all sides
   *
   * // Different horizontal and vertical padding
   * const uiRect = new Rectangle(0, 0, 100, 50);
   * uiRect.pad(20, 10); // 20px horizontal, 10px vertical
   * ```
   * @remarks
   * - Adjusts x/y by subtracting padding
   * - Increases width/height by padding * 2
   * - Common in UI layout calculations
   * - Chainable with other methods
   * @param paddingX - The horizontal padding amount
   * @param paddingY - The vertical padding amount
   * @returns Returns itself
   * @see {@link Rectangle.enlarge} For growing to include another rectangle
   * @see {@link Rectangle.fit} For shrinking to fit within another rectangle
   */
  pad(t = 0, e = t) {
    return this.x -= t, this.y -= e, this.width += t * 2, this.height += e * 2, this;
  }
  /**
   * Fits this rectangle around the passed one.
   * @example
   * ```ts
   * // Basic fitting
   * const container = new Rectangle(0, 0, 100, 100);
   * const content = new Rectangle(25, 25, 200, 200);
   * content.fit(container); // Clips to container bounds
   * ```
   * @param rectangle - The rectangle to fit around
   * @returns Returns itself
   * @see {@link Rectangle.enlarge} For growing to include another rectangle
   * @see {@link Rectangle.pad} For adding padding around the rectangle
   */
  fit(t) {
    const e = Math.max(this.x, t.x), s = Math.min(this.x + this.width, t.x + t.width), r = Math.max(this.y, t.y), n = Math.min(this.y + this.height, t.y + t.height);
    return this.x = e, this.width = Math.max(s - e, 0), this.y = r, this.height = Math.max(n - r, 0), this;
  }
  /**
   * Enlarges rectangle so that its corners lie on a grid defined by resolution.
   * @example
   * ```ts
   * // Basic grid alignment
   * const rect = new Rectangle(10.2, 10.6, 100.8, 100.4);
   * rect.ceil(); // Aligns to whole pixels
   *
   * // Custom resolution grid
   * const uiRect = new Rectangle(5.3, 5.7, 50.2, 50.8);
   * uiRect.ceil(0.5); // Aligns to half pixels
   *
   * // Use with precision value
   * const preciseRect = new Rectangle(20.001, 20.999, 100.001, 100.999);
   * preciseRect.ceil(1, 0.01); // Handles small decimal variations
   * ```
   * @param resolution - The grid size to align to (1 = whole pixels)
   * @param eps - Small number to prevent floating point errors
   * @returns Returns itself
   * @see {@link Rectangle.fit} For constraining to bounds
   * @see {@link Rectangle.enlarge} For growing dimensions
   */
  ceil(t = 1, e = 1e-3) {
    const s = Math.ceil((this.x + this.width - e) * t) / t, r = Math.ceil((this.y + this.height - e) * t) / t;
    return this.x = Math.floor((this.x + e) * t) / t, this.y = Math.floor((this.y + e) * t) / t, this.width = s - this.x, this.height = r - this.y, this;
  }
  /**
   * Scales the rectangle's dimensions and position by the specified factors.
   * @example
   * ```ts
   * const rect = new Rectangle(50, 50, 100, 100);
   *
   * // Scale uniformly
   * rect.scale(0.5, 0.5);
   * // rect is now: x=25, y=25, width=50, height=50
   *
   * // non-uniformly
   * rect.scale(0.5, 1);
   * // rect is now: x=25, y=50, width=50, height=100
   * ```
   * @param x - The factor by which to scale the horizontal properties (x, width).
   * @param y - The factor by which to scale the vertical properties (y, height).
   * @returns Returns itself
   */
  scale(t, e = t) {
    return this.x *= t, this.y *= e, this.width *= t, this.height *= e, this;
  }
  /**
   * Enlarges this rectangle to include the passed rectangle.
   * @example
   * ```ts
   * // Basic enlargement
   * const rect = new Rectangle(50, 50, 100, 100);
   * const other = new Rectangle(0, 0, 200, 75);
   * rect.enlarge(other);
   * // rect is now: x=0, y=0, width=200, height=150
   *
   * // Use for bounding box calculation
   * const bounds = new Rectangle();
   * objects.forEach((obj) => {
   *     bounds.enlarge(obj.getBounds());
   * });
   * ```
   * @param rectangle - The rectangle to include
   * @returns Returns itself
   * @see {@link Rectangle.fit} For shrinking to fit within another rectangle
   * @see {@link Rectangle.pad} For adding padding around the rectangle
   */
  enlarge(t) {
    const e = Math.min(this.x, t.x), s = Math.max(this.x + this.width, t.x + t.width), r = Math.min(this.y, t.y), n = Math.max(this.y + this.height, t.y + t.height);
    return this.x = e, this.width = s - e, this.y = r, this.height = n - r, this;
  }
  /**
   * Returns the framing rectangle of the rectangle as a Rectangle object
   * @example
   * ```ts
   * // Basic bounds retrieval
   * const rect = new Rectangle(100, 100, 200, 150);
   * const bounds = rect.getBounds();
   *
   * // Reuse existing rectangle
   * const out = new Rectangle();
   * rect.getBounds(out);
   * ```
   * @param out - Optional rectangle to store the result
   * @returns The framing rectangle
   * @see {@link Rectangle.copyFrom} For direct copying
   * @see {@link Rectangle.clone} For creating new copy
   */
  getBounds(t) {
    return t || (t = new tt()), t.copyFrom(this), t;
  }
  /**
   * Determines whether another Rectangle is fully contained within this Rectangle.
   *
   * Rectangles that occupy the same space are considered to be containing each other.
   *
   * Rectangles without area (width or height equal to zero) can't contain anything,
   * not even other arealess rectangles.
   * @example
   * ```ts
   * // Check if one rectangle contains another
   * const container = new Rectangle(0, 0, 100, 100);
   * const inner = new Rectangle(25, 25, 50, 50);
   *
   * console.log(container.containsRect(inner)); // true
   *
   * // Check overlapping rectangles
   * const partial = new Rectangle(75, 75, 50, 50);
   * console.log(container.containsRect(partial)); // false
   *
   * // Zero-area rectangles
   * const empty = new Rectangle(0, 0, 0, 100);
   * console.log(container.containsRect(empty)); // false
   * ```
   * @param other - The Rectangle to check for containment
   * @returns True if other is fully contained within this Rectangle
   * @see {@link Rectangle.contains} For point containment
   * @see {@link Rectangle.intersects} For overlap testing
   */
  containsRect(t) {
    if (this.width <= 0 || this.height <= 0)
      return !1;
    const e = t.x, s = t.y, r = t.x + t.width, n = t.y + t.height;
    return e >= this.x && e < this.x + this.width && s >= this.y && s < this.y + this.height && r >= this.x && r < this.x + this.width && n >= this.y && n < this.y + this.height;
  }
  /**
   * Sets the position and dimensions of the rectangle.
   * @example
   * ```ts
   * // Basic usage
   * const rect = new Rectangle();
   * rect.set(100, 100, 200, 150);
   *
   * // Chain with other operations
   * const bounds = new Rectangle()
   *     .set(0, 0, 100, 100)
   *     .pad(10);
   * ```
   * @param x - The X coordinate of the upper-left corner of the rectangle
   * @param y - The Y coordinate of the upper-left corner of the rectangle
   * @param width - The overall width of the rectangle
   * @param height - The overall height of the rectangle
   * @returns Returns itself for method chaining
   * @see {@link Rectangle.copyFrom} For copying from another rectangle
   * @see {@link Rectangle.clone} For creating a new copy
   */
  set(t, e, s, r) {
    return this.x = t, this.y = e, this.width = s, this.height = r, this;
  }
  toString() {
    return `[pixi.js/math:Rectangle x=${this.x} y=${this.y} width=${this.width} height=${this.height}]`;
  }
}
const Cr = {
  default: -1
};
function ot(i = "default") {
  return Cr[i] === void 0 && (Cr[i] = -1), ++Cr[i];
}
const Fo = /* @__PURE__ */ new Set(), Z = "8.0.0", Cu = "8.3.4", _s = {
  quiet: !1,
  noColor: !1
}, W = (i, t, e = 3) => {
  if (_s.quiet || Fo.has(t))
    return;
  let s = new Error().stack;
  const r = `${t}
Deprecated since v${i}`, n = typeof console.groupCollapsed == "function" && !_s.noColor;
  typeof s > "u" ? console.warn("PixiJS Deprecation Warning: ", r) : (s = s.split(`
`).splice(e).join(`
`), n ? (console.groupCollapsed(
    "%cPixiJS Deprecation Warning: %c%s",
    "color:#614108;background:#fffbe6",
    "font-weight:normal;color:#614108;background:#fffbe6",
    r
  ), console.warn(s), console.groupEnd()) : (console.warn("PixiJS Deprecation Warning: ", r), console.warn(s))), Fo.add(t);
};
Object.defineProperties(W, {
  quiet: {
    get: () => _s.quiet,
    set: (i) => {
      _s.quiet = i;
    },
    enumerable: !0,
    configurable: !1
  },
  noColor: {
    get: () => _s.noColor,
    set: (i) => {
      _s.noColor = i;
    },
    enumerable: !0,
    configurable: !1
  }
});
const Sh = () => {
};
function Ss(i) {
  return i += i === 0 ? 1 : 0, --i, i |= i >>> 1, i |= i >>> 2, i |= i >>> 4, i |= i >>> 8, i |= i >>> 16, i + 1;
}
function Oo(i) {
  return !(i & i - 1) && !!i;
}
function Th(i) {
  const t = {};
  for (const e in i)
    i[e] !== void 0 && (t[e] = i[e]);
  return t;
}
const Lo = /* @__PURE__ */ Object.create(null);
function Pu(i) {
  const t = Lo[i];
  return t === void 0 && (Lo[i] = ot("resource")), t;
}
const Ch = class Ph extends Pt {
  /**
   * @param options - options for the style
   */
  constructor(t = {}) {
    super(), this._resourceType = "textureSampler", this._touched = 0, this._maxAnisotropy = 1, this.destroyed = !1, t = { ...Ph.defaultOptions, ...t }, this.addressMode = t.addressMode, this.addressModeU = t.addressModeU ?? this.addressModeU, this.addressModeV = t.addressModeV ?? this.addressModeV, this.addressModeW = t.addressModeW ?? this.addressModeW, this.scaleMode = t.scaleMode, this.magFilter = t.magFilter ?? this.magFilter, this.minFilter = t.minFilter ?? this.minFilter, this.mipmapFilter = t.mipmapFilter ?? this.mipmapFilter, this.lodMinClamp = t.lodMinClamp, this.lodMaxClamp = t.lodMaxClamp, this.compare = t.compare, this.maxAnisotropy = t.maxAnisotropy ?? 1;
  }
  set addressMode(t) {
    this.addressModeU = t, this.addressModeV = t, this.addressModeW = t;
  }
  /** setting this will set wrapModeU,wrapModeV and wrapModeW all at once! */
  get addressMode() {
    return this.addressModeU;
  }
  set wrapMode(t) {
    W(Z, "TextureStyle.wrapMode is now TextureStyle.addressMode"), this.addressMode = t;
  }
  get wrapMode() {
    return this.addressMode;
  }
  set scaleMode(t) {
    this.magFilter = t, this.minFilter = t, this.mipmapFilter = t;
  }
  /** setting this will set magFilter,minFilter and mipmapFilter all at once!  */
  get scaleMode() {
    return this.magFilter;
  }
  /** Specifies the maximum anisotropy value clamp used by the sampler. */
  set maxAnisotropy(t) {
    this._maxAnisotropy = Math.min(t, 16), this._maxAnisotropy > 1 && (this.scaleMode = "linear");
  }
  get maxAnisotropy() {
    return this._maxAnisotropy;
  }
  // TODO - move this to WebGL?
  get _resourceId() {
    return this._sharedResourceId || this._generateResourceId();
  }
  update() {
    this.emit("change", this), this._sharedResourceId = null;
  }
  _generateResourceId() {
    const t = `${this.addressModeU}-${this.addressModeV}-${this.addressModeW}-${this.magFilter}-${this.minFilter}-${this.mipmapFilter}-${this.lodMinClamp}-${this.lodMaxClamp}-${this.compare}-${this._maxAnisotropy}`;
    return this._sharedResourceId = Pu(t), this._resourceId;
  }
  /** Destroys the style */
  destroy() {
    this.destroyed = !0, this.emit("destroy", this), this.emit("change", this), this.removeAllListeners();
  }
};
Ch.defaultOptions = {
  addressMode: "clamp-to-edge",
  scaleMode: "linear"
};
let Ts = Ch;
const Mh = class kh extends Pt {
  /**
   * @param options - options for creating a new TextureSource
   */
  constructor(t = {}) {
    super(), this.options = t, this.uid = ot("textureSource"), this._resourceType = "textureSource", this._resourceId = ot("resource"), this.uploadMethodId = "unknown", this._resolution = 1, this.pixelWidth = 1, this.pixelHeight = 1, this.width = 1, this.height = 1, this.sampleCount = 1, this.mipLevelCount = 1, this.autoGenerateMipmaps = !1, this.format = "rgba8unorm", this.dimension = "2d", this.antialias = !1, this._touched = 0, this._batchTick = -1, this._textureBindLocation = -1, t = { ...kh.defaultOptions, ...t }, this.label = t.label ?? "", this.resource = t.resource, this.autoGarbageCollect = t.autoGarbageCollect, this._resolution = t.resolution, t.width ? this.pixelWidth = t.width * this._resolution : this.pixelWidth = this.resource ? this.resourceWidth ?? 1 : 1, t.height ? this.pixelHeight = t.height * this._resolution : this.pixelHeight = this.resource ? this.resourceHeight ?? 1 : 1, this.width = this.pixelWidth / this._resolution, this.height = this.pixelHeight / this._resolution, this.format = t.format, this.dimension = t.dimensions, this.mipLevelCount = t.mipLevelCount, this.autoGenerateMipmaps = t.autoGenerateMipmaps, this.sampleCount = t.sampleCount, this.antialias = t.antialias, this.alphaMode = t.alphaMode, this.style = new Ts(Th(t)), this.destroyed = !1, this._refreshPOT();
  }
  /** returns itself */
  get source() {
    return this;
  }
  /** the style of the texture */
  get style() {
    return this._style;
  }
  set style(t) {
    this.style !== t && (this._style?.off("change", this._onStyleChange, this), this._style = t, this._style?.on("change", this._onStyleChange, this), this._onStyleChange());
  }
  /** Specifies the maximum anisotropy value clamp used by the sampler. */
  set maxAnisotropy(t) {
    this._style.maxAnisotropy = t;
  }
  get maxAnisotropy() {
    return this._style.maxAnisotropy;
  }
  /** setting this will set wrapModeU, wrapModeV and wrapModeW all at once! */
  get addressMode() {
    return this._style.addressMode;
  }
  set addressMode(t) {
    this._style.addressMode = t;
  }
  /** setting this will set wrapModeU, wrapModeV and wrapModeW all at once! */
  get repeatMode() {
    return this._style.addressMode;
  }
  set repeatMode(t) {
    this._style.addressMode = t;
  }
  /** Specifies the sampling behavior when the sample footprint is smaller than or equal to one texel. */
  get magFilter() {
    return this._style.magFilter;
  }
  set magFilter(t) {
    this._style.magFilter = t;
  }
  /** Specifies the sampling behavior when the sample footprint is larger than one texel. */
  get minFilter() {
    return this._style.minFilter;
  }
  set minFilter(t) {
    this._style.minFilter = t;
  }
  /** Specifies behavior for sampling between mipmap levels. */
  get mipmapFilter() {
    return this._style.mipmapFilter;
  }
  set mipmapFilter(t) {
    this._style.mipmapFilter = t;
  }
  /** Specifies the minimum and maximum levels of detail, respectively, used internally when sampling a texture. */
  get lodMinClamp() {
    return this._style.lodMinClamp;
  }
  set lodMinClamp(t) {
    this._style.lodMinClamp = t;
  }
  /** Specifies the minimum and maximum levels of detail, respectively, used internally when sampling a texture. */
  get lodMaxClamp() {
    return this._style.lodMaxClamp;
  }
  set lodMaxClamp(t) {
    this._style.lodMaxClamp = t;
  }
  _onStyleChange() {
    this.emit("styleChange", this);
  }
  /** call this if you have modified the texture outside of the constructor */
  update() {
    if (this.resource) {
      const t = this._resolution;
      if (this.resize(this.resourceWidth / t, this.resourceHeight / t))
        return;
    }
    this.emit("update", this);
  }
  /** Destroys this texture source */
  destroy() {
    this.destroyed = !0, this.emit("destroy", this), this.emit("change", this), this._style && (this._style.destroy(), this._style = null), this.uploadMethodId = null, this.resource = null, this.removeAllListeners();
  }
  /**
   * This will unload the Texture source from the GPU. This will free up the GPU memory
   * As soon as it is required fore rendering, it will be re-uploaded.
   */
  unload() {
    this._resourceId = ot("resource"), this.emit("change", this), this.emit("unload", this);
  }
  /** the width of the resource. This is the REAL pure number, not accounting resolution   */
  get resourceWidth() {
    const { resource: t } = this;
    return t.naturalWidth || t.videoWidth || t.displayWidth || t.width;
  }
  /** the height of the resource. This is the REAL pure number, not accounting resolution */
  get resourceHeight() {
    const { resource: t } = this;
    return t.naturalHeight || t.videoHeight || t.displayHeight || t.height;
  }
  /**
   * the resolution of the texture. Changing this number, will not change the number of pixels in the actual texture
   * but will the size of the texture when rendered.
   *
   * changing the resolution of this texture to 2 for example will make it appear twice as small when rendered (as pixel
   * density will have increased)
   */
  get resolution() {
    return this._resolution;
  }
  set resolution(t) {
    this._resolution !== t && (this._resolution = t, this.width = this.pixelWidth / t, this.height = this.pixelHeight / t);
  }
  /**
   * Resize the texture, this is handy if you want to use the texture as a render texture
   * @param width - the new width of the texture
   * @param height - the new height of the texture
   * @param resolution - the new resolution of the texture
   * @returns - if the texture was resized
   */
  resize(t, e, s) {
    s || (s = this._resolution), t || (t = this.width), e || (e = this.height);
    const r = Math.round(t * s), n = Math.round(e * s);
    return this.width = r / s, this.height = n / s, this._resolution = s, this.pixelWidth === r && this.pixelHeight === n ? !1 : (this._refreshPOT(), this.pixelWidth = r, this.pixelHeight = n, this.emit("resize", this), this._resourceId = ot("resource"), this.emit("change", this), !0);
  }
  /**
   * Lets the renderer know that this texture has been updated and its mipmaps should be re-generated.
   * This is only important for RenderTexture instances, as standard Texture instances will have their
   * mipmaps generated on upload. You should call this method after you make any change to the texture
   *
   * The reason for this is is can be quite expensive to update mipmaps for a texture. So by default,
   * We want you, the developer to specify when this action should happen.
   *
   * Generally you don't want to have mipmaps generated on Render targets that are changed every frame,
   */
  updateMipmaps() {
    this.autoGenerateMipmaps && this.mipLevelCount > 1 && this.emit("updateMipmaps", this);
  }
  set wrapMode(t) {
    this._style.wrapMode = t;
  }
  get wrapMode() {
    return this._style.wrapMode;
  }
  set scaleMode(t) {
    this._style.scaleMode = t;
  }
  /** setting this will set magFilter,minFilter and mipmapFilter all at once!  */
  get scaleMode() {
    return this._style.scaleMode;
  }
  /**
   * Refresh check for isPowerOfTwo texture based on size
   * @private
   */
  _refreshPOT() {
    this.isPowerOfTwo = Oo(this.pixelWidth) && Oo(this.pixelHeight);
  }
  static test(t) {
    throw new Error("Unimplemented");
  }
};
Mh.defaultOptions = {
  resolution: 1,
  format: "bgra8unorm",
  alphaMode: "premultiply-alpha-on-upload",
  dimensions: "2d",
  mipLevelCount: 1,
  autoGenerateMipmaps: !1,
  sampleCount: 1,
  antialias: !1,
  autoGarbageCollect: !1
};
let he = Mh;
class Kn extends he {
  constructor(t) {
    const e = t.resource || new Float32Array(t.width * t.height * 4);
    let s = t.format;
    s || (e instanceof Float32Array ? s = "rgba32float" : e instanceof Int32Array || e instanceof Uint32Array ? s = "rgba32uint" : e instanceof Int16Array || e instanceof Uint16Array ? s = "rgba16uint" : (e instanceof Int8Array, s = "bgra8unorm")), super({
      ...t,
      resource: e,
      format: s
    }), this.uploadMethodId = "buffer";
  }
  static test(t) {
    return t instanceof Int8Array || t instanceof Uint8Array || t instanceof Uint8ClampedArray || t instanceof Int16Array || t instanceof Uint16Array || t instanceof Int32Array || t instanceof Uint32Array || t instanceof Float32Array;
  }
}
Kn.extension = F.TextureSource;
const Do = new z();
class Mu {
  /**
   * @param texture - observed texture
   * @param clampMargin - Changes frame clamping, 0.5 by default. Use -0.5 for extra border.
   */
  constructor(t, e) {
    this.mapCoord = new z(), this.uClampFrame = new Float32Array(4), this.uClampOffset = new Float32Array(2), this._textureID = -1, this._updateID = 0, this.clampOffset = 0, typeof e > "u" ? this.clampMargin = t.width < 10 ? 0 : 0.5 : this.clampMargin = e, this.isSimple = !1, this.texture = t;
  }
  /** Texture property. */
  get texture() {
    return this._texture;
  }
  set texture(t) {
    this.texture !== t && (this._texture?.removeListener("update", this.update, this), this._texture = t, this._texture.addListener("update", this.update, this), this.update());
  }
  /**
   * Multiplies uvs array to transform
   * @param uvs - mesh uvs
   * @param [out=uvs] - output
   * @returns - output
   */
  multiplyUvs(t, e) {
    e === void 0 && (e = t);
    const s = this.mapCoord;
    for (let r = 0; r < t.length; r += 2) {
      const n = t[r], o = t[r + 1];
      e[r] = n * s.a + o * s.c + s.tx, e[r + 1] = n * s.b + o * s.d + s.ty;
    }
    return e;
  }
  /**
   * Updates matrices if texture was changed
   * @returns - whether or not it was updated
   */
  update() {
    const t = this._texture;
    this._updateID++;
    const e = t.uvs;
    this.mapCoord.set(e.x1 - e.x0, e.y1 - e.y0, e.x3 - e.x0, e.y3 - e.y0, e.x0, e.y0);
    const s = t.orig, r = t.trim;
    r && (Do.set(
      s.width / r.width,
      0,
      0,
      s.height / r.height,
      -r.x / r.width,
      -r.y / r.height
    ), this.mapCoord.append(Do));
    const n = t.source, o = this.uClampFrame, a = this.clampMargin / n._resolution, h = this.clampOffset / n._resolution;
    return o[0] = (t.frame.x + a + h) / n.width, o[1] = (t.frame.y + a + h) / n.height, o[2] = (t.frame.x + t.frame.width - a + h) / n.width, o[3] = (t.frame.y + t.frame.height - a + h) / n.height, this.uClampOffset[0] = this.clampOffset / n.pixelWidth, this.uClampOffset[1] = this.clampOffset / n.pixelHeight, this.isSimple = t.frame.width === n.width && t.frame.height === n.height && t.rotate === 0, !0;
  }
}
class O extends Pt {
  /**
   * @param {TextureOptions} options - Options for the texture
   */
  constructor({
    source: t,
    label: e,
    frame: s,
    orig: r,
    trim: n,
    defaultAnchor: o,
    defaultBorders: a,
    rotate: h,
    dynamic: l
  } = {}) {
    if (super(), this.uid = ot("texture"), this.uvs = { x0: 0, y0: 0, x1: 0, y1: 0, x2: 0, y2: 0, x3: 0, y3: 0 }, this.frame = new tt(), this.noFrame = !1, this.dynamic = !1, this.isTexture = !0, this.label = e, this.source = t?.source ?? new he(), this.noFrame = !s, s)
      this.frame.copyFrom(s);
    else {
      const { width: c, height: u } = this._source;
      this.frame.width = c, this.frame.height = u;
    }
    this.orig = r || this.frame, this.trim = n, this.rotate = h ?? 0, this.defaultAnchor = o, this.defaultBorders = a, this.destroyed = !1, this.dynamic = l || !1, this.updateUvs();
  }
  set source(t) {
    this._source && this._source.off("resize", this.update, this), this._source = t, t.on("resize", this.update, this), this.emit("update", this);
  }
  /** the underlying source of the texture (equivalent of baseTexture in v7) */
  get source() {
    return this._source;
  }
  /** returns a TextureMatrix instance for this texture. By default, that object is not created because its heavy. */
  get textureMatrix() {
    return this._textureMatrix || (this._textureMatrix = new Mu(this)), this._textureMatrix;
  }
  /** The width of the Texture in pixels. */
  get width() {
    return this.orig.width;
  }
  /** The height of the Texture in pixels. */
  get height() {
    return this.orig.height;
  }
  /** Call this function when you have modified the frame of this texture. */
  updateUvs() {
    const { uvs: t, frame: e } = this, { width: s, height: r } = this._source, n = e.x / s, o = e.y / r, a = e.width / s, h = e.height / r;
    let l = this.rotate;
    if (l) {
      const c = a / 2, u = h / 2, f = n + c, d = o + u;
      l = $.add(l, $.NW), t.x0 = f + c * $.uX(l), t.y0 = d + u * $.uY(l), l = $.add(l, 2), t.x1 = f + c * $.uX(l), t.y1 = d + u * $.uY(l), l = $.add(l, 2), t.x2 = f + c * $.uX(l), t.y2 = d + u * $.uY(l), l = $.add(l, 2), t.x3 = f + c * $.uX(l), t.y3 = d + u * $.uY(l);
    } else
      t.x0 = n, t.y0 = o, t.x1 = n + a, t.y1 = o, t.x2 = n + a, t.y2 = o + h, t.x3 = n, t.y3 = o + h;
  }
  /**
   * Destroys this texture
   * @param destroySource - Destroy the source when the texture is destroyed.
   */
  destroy(t = !1) {
    this._source && t && (this._source.destroy(), this._source = null), this._textureMatrix = null, this.destroyed = !0, this.emit("destroy", this), this.removeAllListeners();
  }
  /**
   * Call this if you have modified the `texture outside` of the constructor.
   *
   * If you have modified this texture's source, you must separately call `texture.source.update()` to see those changes.
   */
  update() {
    this.noFrame && (this.frame.width = this._source.width, this.frame.height = this._source.height), this.updateUvs(), this.emit("update", this);
  }
  /** @deprecated since 8.0.0 */
  get baseTexture() {
    return W(Z, "Texture.baseTexture is now Texture.source"), this._source;
  }
}
O.EMPTY = new O({
  label: "EMPTY",
  source: new he({
    label: "EMPTY"
  })
});
O.EMPTY.destroy = Sh;
O.WHITE = new O({
  source: new Kn({
    resource: new Uint8Array([255, 255, 255, 255]),
    width: 1,
    height: 1,
    alphaMode: "premultiply-alpha-on-upload",
    label: "WHITE"
  }),
  label: "WHITE"
});
O.WHITE.destroy = Sh;
function ku(i, t, e) {
  const { width: s, height: r } = e.orig, n = e.trim;
  if (n) {
    const o = n.width, a = n.height;
    i.minX = n.x - t._x * s, i.maxX = i.minX + o, i.minY = n.y - t._y * r, i.maxY = i.minY + a;
  } else
    i.minX = -t._x * s, i.maxX = i.minX + s, i.minY = -t._y * r, i.maxY = i.minY + r;
}
const zo = new z();
class ae {
  /**
   * Creates a new Bounds object.
   * @param minX - The minimum X coordinate of the bounds.
   * @param minY - The minimum Y coordinate of the bounds.
   * @param maxX - The maximum X coordinate of the bounds.
   * @param maxY - The maximum Y coordinate of the bounds.
   */
  constructor(t = 1 / 0, e = 1 / 0, s = -1 / 0, r = -1 / 0) {
    this.minX = 1 / 0, this.minY = 1 / 0, this.maxX = -1 / 0, this.maxY = -1 / 0, this.matrix = zo, this.minX = t, this.minY = e, this.maxX = s, this.maxY = r;
  }
  /**
   * Checks if bounds are empty, meaning either width or height is zero or negative.
   * Empty bounds occur when min values exceed max values on either axis.
   * @example
   * ```ts
   * const bounds = new Bounds();
   *
   * // Check if newly created bounds are empty
   * console.log(bounds.isEmpty()); // true, default bounds are empty
   *
   * // Add frame and check again
   * bounds.addFrame(0, 0, 100, 100);
   * console.log(bounds.isEmpty()); // false, bounds now have area
   *
   * // Clear bounds
   * bounds.clear();
   * console.log(bounds.isEmpty()); // true, bounds are empty again
   * ```
   * @returns True if bounds are empty (have no area)
   * @see {@link Bounds#clear} For resetting bounds
   * @see {@link Bounds#isValid} For checking validity
   */
  isEmpty() {
    return this.minX > this.maxX || this.minY > this.maxY;
  }
  /**
   * The bounding rectangle representation of these bounds.
   * Lazily creates and updates a Rectangle instance based on the current bounds.
   * @example
   * ```ts
   * const bounds = new Bounds(0, 0, 100, 100);
   *
   * // Get rectangle representation
   * const rect = bounds.rectangle;
   * console.log(rect.x, rect.y, rect.width, rect.height);
   *
   * // Use for hit testing
   * if (bounds.rectangle.contains(mouseX, mouseY)) {
   *     console.log('Mouse is inside bounds!');
   * }
   * ```
   * @see {@link Rectangle} For rectangle methods
   * @see {@link Bounds.isEmpty} For bounds validation
   */
  get rectangle() {
    this._rectangle || (this._rectangle = new tt());
    const t = this._rectangle;
    return this.minX > this.maxX || this.minY > this.maxY ? (t.x = 0, t.y = 0, t.width = 0, t.height = 0) : t.copyFromBounds(this), t;
  }
  /**
   * Clears the bounds and resets all coordinates to their default values.
   * Resets the transformation matrix back to identity.
   * @example
   * ```ts
   * const bounds = new Bounds(0, 0, 100, 100);
   * console.log(bounds.isEmpty()); // false
   * // Clear the bounds
   * bounds.clear();
   * console.log(bounds.isEmpty()); // true
   * ```
   * @returns This bounds object for chaining
   */
  clear() {
    return this.minX = 1 / 0, this.minY = 1 / 0, this.maxX = -1 / 0, this.maxY = -1 / 0, this.matrix = zo, this;
  }
  /**
   * Sets the bounds directly using coordinate values.
   * Provides a way to set all bounds values at once.
   * @example
   * ```ts
   * const bounds = new Bounds();
   * bounds.set(0, 0, 100, 100);
   * ```
   * @param x0 - Left X coordinate of frame
   * @param y0 - Top Y coordinate of frame
   * @param x1 - Right X coordinate of frame
   * @param y1 - Bottom Y coordinate of frame
   * @see {@link Bounds#addFrame} For matrix-aware bounds setting
   * @see {@link Bounds#clear} For resetting bounds
   */
  set(t, e, s, r) {
    this.minX = t, this.minY = e, this.maxX = s, this.maxY = r;
  }
  /**
   * Adds a rectangular frame to the bounds, optionally transformed by a matrix.
   * Updates the bounds to encompass the new frame coordinates.
   * @example
   * ```ts
   * const bounds = new Bounds();
   * bounds.addFrame(0, 0, 100, 100);
   *
   * // Add transformed frame
   * const matrix = new Matrix()
   *     .translate(50, 50)
   *     .rotate(Math.PI / 4);
   * bounds.addFrame(0, 0, 100, 100, matrix);
   * ```
   * @param x0 - Left X coordinate of frame
   * @param y0 - Top Y coordinate of frame
   * @param x1 - Right X coordinate of frame
   * @param y1 - Bottom Y coordinate of frame
   * @param matrix - Optional transformation matrix
   * @see {@link Bounds#addRect} For adding Rectangle objects
   * @see {@link Bounds#addBounds} For adding other Bounds
   */
  addFrame(t, e, s, r, n) {
    n || (n = this.matrix);
    const o = n.a, a = n.b, h = n.c, l = n.d, c = n.tx, u = n.ty;
    let f = this.minX, d = this.minY, _ = this.maxX, p = this.maxY, m = o * t + h * e + c, g = a * t + l * e + u;
    m < f && (f = m), g < d && (d = g), m > _ && (_ = m), g > p && (p = g), m = o * s + h * e + c, g = a * s + l * e + u, m < f && (f = m), g < d && (d = g), m > _ && (_ = m), g > p && (p = g), m = o * t + h * r + c, g = a * t + l * r + u, m < f && (f = m), g < d && (d = g), m > _ && (_ = m), g > p && (p = g), m = o * s + h * r + c, g = a * s + l * r + u, m < f && (f = m), g < d && (d = g), m > _ && (_ = m), g > p && (p = g), this.minX = f, this.minY = d, this.maxX = _, this.maxY = p;
  }
  /**
   * Adds a rectangle to the bounds, optionally transformed by a matrix.
   * Updates the bounds to encompass the given rectangle.
   * @example
   * ```ts
   * const bounds = new Bounds();
   * // Add simple rectangle
   * const rect = new Rectangle(0, 0, 100, 100);
   * bounds.addRect(rect);
   *
   * // Add transformed rectangle
   * const matrix = new Matrix()
   *     .translate(50, 50)
   *     .rotate(Math.PI / 4);
   * bounds.addRect(rect, matrix);
   * ```
   * @param rect - The rectangle to be added
   * @param matrix - Optional transformation matrix
   * @see {@link Bounds#addFrame} For adding raw coordinates
   * @see {@link Bounds#addBounds} For adding other bounds
   */
  addRect(t, e) {
    this.addFrame(t.x, t.y, t.x + t.width, t.y + t.height, e);
  }
  /**
   * Adds another bounds object to this one, optionally transformed by a matrix.
   * Expands the bounds to include the given bounds' area.
   * @example
   * ```ts
   * const bounds = new Bounds();
   *
   * // Add child bounds
   * const childBounds = sprite.getBounds();
   * bounds.addBounds(childBounds);
   *
   * // Add transformed bounds
   * const matrix = new Matrix()
   *     .scale(2, 2);
   * bounds.addBounds(childBounds, matrix);
   * ```
   * @param bounds - The bounds to be added
   * @param matrix - Optional transformation matrix
   * @see {@link Bounds#addFrame} For adding raw coordinates
   * @see {@link Bounds#addRect} For adding rectangles
   */
  addBounds(t, e) {
    this.addFrame(t.minX, t.minY, t.maxX, t.maxY, e);
  }
  /**
   * Adds other Bounds as a mask, creating an intersection of the two bounds.
   * Only keeps the overlapping region between current bounds and mask bounds.
   * @example
   * ```ts
   * const bounds = new Bounds(0, 0, 100, 100);
   * // Create mask bounds
   * const mask = new Bounds();
   * mask.addFrame(50, 50, 150, 150);
   * // Apply mask - results in bounds of (50,50,100,100)
   * bounds.addBoundsMask(mask);
   * ```
   * @param mask - The Bounds to use as a mask
   * @see {@link Bounds#addBounds} For union operation
   * @see {@link Bounds#fit} For fitting to rectangle
   */
  addBoundsMask(t) {
    this.minX = this.minX > t.minX ? this.minX : t.minX, this.minY = this.minY > t.minY ? this.minY : t.minY, this.maxX = this.maxX < t.maxX ? this.maxX : t.maxX, this.maxY = this.maxY < t.maxY ? this.maxY : t.maxY;
  }
  /**
   * Applies a transformation matrix to the bounds, updating its coordinates.
   * Transforms all corners of the bounds using the given matrix.
   * @example
   * ```ts
   * const bounds = new Bounds(0, 0, 100, 100);
   * // Apply translation
   * const translateMatrix = new Matrix()
   *     .translate(50, 50);
   * bounds.applyMatrix(translateMatrix);
   * ```
   * @param matrix - The matrix to apply to the bounds
   * @see {@link Matrix} For matrix operations
   * @see {@link Bounds#addFrame} For adding transformed frames
   */
  applyMatrix(t) {
    const e = this.minX, s = this.minY, r = this.maxX, n = this.maxY, { a: o, b: a, c: h, d: l, tx: c, ty: u } = t;
    let f = o * e + h * s + c, d = a * e + l * s + u;
    this.minX = f, this.minY = d, this.maxX = f, this.maxY = d, f = o * r + h * s + c, d = a * r + l * s + u, this.minX = f < this.minX ? f : this.minX, this.minY = d < this.minY ? d : this.minY, this.maxX = f > this.maxX ? f : this.maxX, this.maxY = d > this.maxY ? d : this.maxY, f = o * e + h * n + c, d = a * e + l * n + u, this.minX = f < this.minX ? f : this.minX, this.minY = d < this.minY ? d : this.minY, this.maxX = f > this.maxX ? f : this.maxX, this.maxY = d > this.maxY ? d : this.maxY, f = o * r + h * n + c, d = a * r + l * n + u, this.minX = f < this.minX ? f : this.minX, this.minY = d < this.minY ? d : this.minY, this.maxX = f > this.maxX ? f : this.maxX, this.maxY = d > this.maxY ? d : this.maxY;
  }
  /**
   * Resizes the bounds object to fit within the given rectangle.
   * Clips the bounds if they extend beyond the rectangle's edges.
   * @example
   * ```ts
   * const bounds = new Bounds(0, 0, 200, 200);
   * // Fit within viewport
   * const viewport = new Rectangle(50, 50, 100, 100);
   * bounds.fit(viewport);
   * // bounds are now (50, 50, 150, 150)
   * ```
   * @param rect - The rectangle to fit within
   * @returns This bounds object for chaining
   * @see {@link Bounds#addBoundsMask} For intersection
   * @see {@link Bounds#pad} For expanding bounds
   */
  fit(t) {
    return this.minX < t.left && (this.minX = t.left), this.maxX > t.right && (this.maxX = t.right), this.minY < t.top && (this.minY = t.top), this.maxY > t.bottom && (this.maxY = t.bottom), this;
  }
  /**
   * Resizes the bounds object to include the given bounds.
   * Similar to fit() but works with raw coordinate values instead of a Rectangle.
   * @example
   * ```ts
   * const bounds = new Bounds(0, 0, 200, 200);
   * // Fit to specific coordinates
   * bounds.fitBounds(50, 150, 50, 150);
   * // bounds are now (50, 50, 150, 150)
   * ```
   * @param left - The left value of the bounds
   * @param right - The right value of the bounds
   * @param top - The top value of the bounds
   * @param bottom - The bottom value of the bounds
   * @returns This bounds object for chaining
   * @see {@link Bounds#fit} For fitting to Rectangle
   * @see {@link Bounds#addBoundsMask} For intersection
   */
  fitBounds(t, e, s, r) {
    return this.minX < t && (this.minX = t), this.maxX > e && (this.maxX = e), this.minY < s && (this.minY = s), this.maxY > r && (this.maxY = r), this;
  }
  /**
   * Pads bounds object, making it grow in all directions.
   * If paddingY is omitted, both paddingX and paddingY will be set to paddingX.
   * @example
   * ```ts
   * const bounds = new Bounds(0, 0, 100, 100);
   *
   * // Add equal padding
   * bounds.pad(10);
   * // bounds are now (-10, -10, 110, 110)
   *
   * // Add different padding for x and y
   * bounds.pad(20, 10);
   * // bounds are now (-30, -20, 130, 120)
   * ```
   * @param paddingX - The horizontal padding amount
   * @param paddingY - The vertical padding amount
   * @returns This bounds object for chaining
   * @see {@link Bounds#fit} For constraining bounds
   * @see {@link Bounds#scale} For uniform scaling
   */
  pad(t, e = t) {
    return this.minX -= t, this.maxX += t, this.minY -= e, this.maxY += e, this;
  }
  /**
   * Ceils the bounds by rounding up max values and rounding down min values.
   * Useful for pixel-perfect calculations and avoiding fractional pixels.
   * @example
   * ```ts
   * const bounds = new Bounds();
   * bounds.set(10.2, 10.9, 50.1, 50.8);
   *
   * // Round to whole pixels
   * bounds.ceil();
   * // bounds are now (10, 10, 51, 51)
   * ```
   * @returns This bounds object for chaining
   * @see {@link Bounds#scale} For size adjustments
   * @see {@link Bounds#fit} For constraining bounds
   */
  ceil() {
    return this.minX = Math.floor(this.minX), this.minY = Math.floor(this.minY), this.maxX = Math.ceil(this.maxX), this.maxY = Math.ceil(this.maxY), this;
  }
  /**
   * Creates a new Bounds instance with the same values.
   * @example
   * ```ts
   * const bounds = new Bounds(0, 0, 100, 100);
   *
   * // Create a copy
   * const copy = bounds.clone();
   *
   * // Original and copy are independent
   * bounds.pad(10);
   * console.log(copy.width === bounds.width); // false
   * ```
   * @returns A new Bounds instance with the same values
   * @see {@link Bounds#copyFrom} For reusing existing bounds
   */
  clone() {
    return new ae(this.minX, this.minY, this.maxX, this.maxY);
  }
  /**
   * Scales the bounds by the given values, adjusting all edges proportionally.
   * @example
   * ```ts
   * const bounds = new Bounds(0, 0, 100, 100);
   *
   * // Scale uniformly
   * bounds.scale(2);
   * // bounds are now (0, 0, 200, 200)
   *
   * // Scale non-uniformly
   * bounds.scale(0.5, 2);
   * // bounds are now (0, 0, 100, 400)
   * ```
   * @param x - The X value to scale by
   * @param y - The Y value to scale by (defaults to x)
   * @returns This bounds object for chaining
   * @see {@link Bounds#pad} For adding padding
   * @see {@link Bounds#fit} For constraining size
   */
  scale(t, e = t) {
    return this.minX *= t, this.minY *= e, this.maxX *= t, this.maxY *= e, this;
  }
  /**
   * The x position of the bounds in local space.
   * Setting this value will move the bounds while maintaining its width.
   * @example
   * ```ts
   * const bounds = new Bounds(0, 0, 100, 100);
   * // Get x position
   * console.log(bounds.x); // 0
   *
   * // Move bounds horizontally
   * bounds.x = 50;
   * console.log(bounds.minX, bounds.maxX); // 50, 150
   *
   * // Width stays the same
   * console.log(bounds.width); // Still 100
   * ```
   */
  get x() {
    return this.minX;
  }
  set x(t) {
    const e = this.maxX - this.minX;
    this.minX = t, this.maxX = t + e;
  }
  /**
   * The y position of the bounds in local space.
   * Setting this value will move the bounds while maintaining its height.
   * @example
   * ```ts
   * const bounds = new Bounds(0, 0, 100, 100);
   * // Get y position
   * console.log(bounds.y); // 0
   *
   * // Move bounds vertically
   * bounds.y = 50;
   * console.log(bounds.minY, bounds.maxY); // 50, 150
   *
   * // Height stays the same
   * console.log(bounds.height); // Still 100
   * ```
   */
  get y() {
    return this.minY;
  }
  set y(t) {
    const e = this.maxY - this.minY;
    this.minY = t, this.maxY = t + e;
  }
  /**
   * The width value of the bounds.
   * Represents the distance between minX and maxX coordinates.
   * @example
   * ```ts
   * const bounds = new Bounds(0, 0, 100, 100);
   * // Get width
   * console.log(bounds.width); // 100
   * // Resize width
   * bounds.width = 200;
   * console.log(bounds.maxX - bounds.minX); // 200
   * ```
   */
  get width() {
    return this.maxX - this.minX;
  }
  set width(t) {
    this.maxX = this.minX + t;
  }
  /**
   * The height value of the bounds.
   * Represents the distance between minY and maxY coordinates.
   * @example
   * ```ts
   * const bounds = new Bounds(0, 0, 100, 100);
   * // Get height
   * console.log(bounds.height); // 100
   * // Resize height
   * bounds.height = 150;
   * console.log(bounds.maxY - bounds.minY); // 150
   * ```
   */
  get height() {
    return this.maxY - this.minY;
  }
  set height(t) {
    this.maxY = this.minY + t;
  }
  /**
   * The left edge coordinate of the bounds.
   * Alias for minX.
   * @example
   * ```ts
   * const bounds = new Bounds(50, 0, 150, 100);
   * console.log(bounds.left); // 50
   * console.log(bounds.left === bounds.minX); // true
   * ```
   * @readonly
   */
  get left() {
    return this.minX;
  }
  /**
   * The right edge coordinate of the bounds.
   * Alias for maxX.
   * @example
   * ```ts
   * const bounds = new Bounds(0, 0, 100, 100);
   * console.log(bounds.right); // 100
   * console.log(bounds.right === bounds.maxX); // true
   * ```
   * @readonly
   */
  get right() {
    return this.maxX;
  }
  /**
   * The top edge coordinate of the bounds.
   * Alias for minY.
   * @example
   * ```ts
   * const bounds = new Bounds(0, 25, 100, 125);
   * console.log(bounds.top); // 25
   * console.log(bounds.top === bounds.minY); // true
   * ```
   * @readonly
   */
  get top() {
    return this.minY;
  }
  /**
   * The bottom edge coordinate of the bounds.
   * Alias for maxY.
   * @example
   * ```ts
   * const bounds = new Bounds(0, 0, 100, 200);
   * console.log(bounds.bottom); // 200
   * console.log(bounds.bottom === bounds.maxY); // true
   * ```
   * @readonly
   */
  get bottom() {
    return this.maxY;
  }
  /**
   * Whether the bounds has positive width and height.
   * Checks if both dimensions are greater than zero.
   * @example
   * ```ts
   * const bounds = new Bounds(0, 0, 100, 100);
   * // Check if bounds are positive
   * console.log(bounds.isPositive); // true
   *
   * // Negative bounds
   * bounds.maxX = bounds.minX;
   * console.log(bounds.isPositive); // false, width is 0
   * ```
   * @readonly
   * @see {@link Bounds#isEmpty} For checking empty state
   * @see {@link Bounds#isValid} For checking validity
   */
  get isPositive() {
    return this.maxX - this.minX > 0 && this.maxY - this.minY > 0;
  }
  /**
   * Whether the bounds has valid coordinates.
   * Checks if the bounds has been initialized with real values.
   * @example
   * ```ts
   * const bounds = new Bounds();
   * console.log(bounds.isValid); // false, default state
   *
   * // Set valid bounds
   * bounds.addFrame(0, 0, 100, 100);
   * console.log(bounds.isValid); // true
   * ```
   * @readonly
   * @see {@link Bounds#isEmpty} For checking empty state
   * @see {@link Bounds#isPositive} For checking dimensions
   */
  get isValid() {
    return this.minX + this.minY !== 1 / 0;
  }
  /**
   * Adds vertices from a Float32Array to the bounds, optionally transformed by a matrix.
   * Used for efficiently updating bounds from raw vertex data.
   * @example
   * ```ts
   * const bounds = new Bounds();
   *
   * // Add vertices from geometry
   * const vertices = new Float32Array([
   *     0, 0,    // Vertex 1
   *     100, 0,  // Vertex 2
   *     100, 100 // Vertex 3
   * ]);
   * bounds.addVertexData(vertices, 0, 6);
   *
   * // Add transformed vertices
   * const matrix = new Matrix()
   *     .translate(50, 50)
   *     .rotate(Math.PI / 4);
   * bounds.addVertexData(vertices, 0, 6, matrix);
   *
   * // Add subset of vertices
   * bounds.addVertexData(vertices, 2, 4); // Only second vertex
   * ```
   * @param vertexData - The array of vertices to add
   * @param beginOffset - Starting index in the vertex array
   * @param endOffset - Ending index in the vertex array (excluded)
   * @param matrix - Optional transformation matrix
   * @see {@link Bounds#addFrame} For adding rectangular frames
   * @see {@link Matrix} For transformation details
   */
  addVertexData(t, e, s, r) {
    let n = this.minX, o = this.minY, a = this.maxX, h = this.maxY;
    r || (r = this.matrix);
    const l = r.a, c = r.b, u = r.c, f = r.d, d = r.tx, _ = r.ty;
    for (let p = e; p < s; p += 2) {
      const m = t[p], g = t[p + 1], y = l * m + u * g + d, x = c * m + f * g + _;
      n = y < n ? y : n, o = x < o ? x : o, a = y > a ? y : a, h = x > h ? x : h;
    }
    this.minX = n, this.minY = o, this.maxX = a, this.maxY = h;
  }
  /**
   * Checks if a point is contained within the bounds.
   * Returns true if the point's coordinates fall within the bounds' area.
   * @example
   * ```ts
   * const bounds = new Bounds(0, 0, 100, 100);
   * // Basic point check
   * console.log(bounds.containsPoint(50, 50)); // true
   * console.log(bounds.containsPoint(150, 150)); // false
   *
   * // Check edges
   * console.log(bounds.containsPoint(0, 0));   // true, includes edges
   * console.log(bounds.containsPoint(100, 100)); // true, includes edges
   * ```
   * @param x - x coordinate to check
   * @param y - y coordinate to check
   * @returns True if the point is inside the bounds
   * @see {@link Bounds#isPositive} For valid bounds check
   * @see {@link Bounds#rectangle} For Rectangle representation
   */
  containsPoint(t, e) {
    return this.minX <= t && this.minY <= e && this.maxX >= t && this.maxY >= e;
  }
  /**
   * Returns a string representation of the bounds.
   * Useful for debugging and logging bounds information.
   * @example
   * ```ts
   * const bounds = new Bounds(0, 0, 100, 100);
   * console.log(bounds.toString()); // "[pixi.js:Bounds minX=0 minY=0 maxX=100 maxY=100 width=100 height=100]"
   * ```
   * @returns A string describing the bounds
   * @see {@link Bounds#copyFrom} For copying bounds
   * @see {@link Bounds#clone} For creating a new instance
   */
  toString() {
    return `[pixi.js:Bounds minX=${this.minX} minY=${this.minY} maxX=${this.maxX} maxY=${this.maxY} width=${this.width} height=${this.height}]`;
  }
  /**
   * Copies the bounds from another bounds object.
   * Useful for reusing bounds objects and avoiding allocations.
   * @example
   * ```ts
   * const sourceBounds = new Bounds(0, 0, 100, 100);
   * // Copy bounds
   * const targetBounds = new Bounds();
   * targetBounds.copyFrom(sourceBounds);
   * ```
   * @param bounds - The bounds to copy from
   * @returns This bounds object for chaining
   * @see {@link Bounds#clone} For creating new instances
   */
  copyFrom(t) {
    return this.minX = t.minX, this.minY = t.minY, this.maxX = t.maxX, this.maxY = t.maxY, this;
  }
}
var Eu = { grad: 0.9, turn: 360, rad: 360 / (2 * Math.PI) }, ye = function(i) {
  return typeof i == "string" ? i.length > 0 : typeof i == "number";
}, yt = function(i, t, e) {
  return t === void 0 && (t = 0), e === void 0 && (e = Math.pow(10, t)), Math.round(e * i) / e + 0;
}, Jt = function(i, t, e) {
  return t === void 0 && (t = 0), e === void 0 && (e = 1), i > e ? e : i > t ? i : t;
}, Eh = function(i) {
  return (i = isFinite(i) ? i % 360 : 0) > 0 ? i : i + 360;
}, Go = function(i) {
  return { r: Jt(i.r, 0, 255), g: Jt(i.g, 0, 255), b: Jt(i.b, 0, 255), a: Jt(i.a) };
}, Pr = function(i) {
  return { r: yt(i.r), g: yt(i.g), b: yt(i.b), a: yt(i.a, 3) };
}, Iu = /^#([0-9a-f]{3,8})$/i, Mi = function(i) {
  var t = i.toString(16);
  return t.length < 2 ? "0" + t : t;
}, Ih = function(i) {
  var t = i.r, e = i.g, s = i.b, r = i.a, n = Math.max(t, e, s), o = n - Math.min(t, e, s), a = o ? n === t ? (e - s) / o : n === e ? 2 + (s - t) / o : 4 + (t - e) / o : 0;
  return { h: 60 * (a < 0 ? a + 6 : a), s: n ? o / n * 100 : 0, v: n / 255 * 100, a: r };
}, Rh = function(i) {
  var t = i.h, e = i.s, s = i.v, r = i.a;
  t = t / 360 * 6, e /= 100, s /= 100;
  var n = Math.floor(t), o = s * (1 - e), a = s * (1 - (t - n) * e), h = s * (1 - (1 - t + n) * e), l = n % 6;
  return { r: 255 * [s, a, o, o, h, s][l], g: 255 * [h, s, s, a, o, o][l], b: 255 * [o, o, h, s, s, a][l], a: r };
}, Uo = function(i) {
  return { h: Eh(i.h), s: Jt(i.s, 0, 100), l: Jt(i.l, 0, 100), a: Jt(i.a) };
}, Wo = function(i) {
  return { h: yt(i.h), s: yt(i.s), l: yt(i.l), a: yt(i.a, 3) };
}, Vo = function(i) {
  return Rh((e = (t = i).s, { h: t.h, s: (e *= ((s = t.l) < 50 ? s : 100 - s) / 100) > 0 ? 2 * e / (s + e) * 100 : 0, v: s + e, a: t.a }));
  var t, e, s;
}, Js = function(i) {
  return { h: (t = Ih(i)).h, s: (r = (200 - (e = t.s)) * (s = t.v) / 100) > 0 && r < 200 ? e * s / 100 / (r <= 100 ? r : 200 - r) * 100 : 0, l: r / 2, a: t.a };
  var t, e, s, r;
}, Ru = /^hsla?\(\s*([+-]?\d*\.?\d+)(deg|rad|grad|turn)?\s*,\s*([+-]?\d*\.?\d+)%\s*,\s*([+-]?\d*\.?\d+)%\s*(?:,\s*([+-]?\d*\.?\d+)(%)?\s*)?\)$/i, Bu = /^hsla?\(\s*([+-]?\d*\.?\d+)(deg|rad|grad|turn)?\s+([+-]?\d*\.?\d+)%\s+([+-]?\d*\.?\d+)%\s*(?:\/\s*([+-]?\d*\.?\d+)(%)?\s*)?\)$/i, Fu = /^rgba?\(\s*([+-]?\d*\.?\d+)(%)?\s*,\s*([+-]?\d*\.?\d+)(%)?\s*,\s*([+-]?\d*\.?\d+)(%)?\s*(?:,\s*([+-]?\d*\.?\d+)(%)?\s*)?\)$/i, Ou = /^rgba?\(\s*([+-]?\d*\.?\d+)(%)?\s+([+-]?\d*\.?\d+)(%)?\s+([+-]?\d*\.?\d+)(%)?\s*(?:\/\s*([+-]?\d*\.?\d+)(%)?\s*)?\)$/i, fn = { string: [[function(i) {
  var t = Iu.exec(i);
  return t ? (i = t[1]).length <= 4 ? { r: parseInt(i[0] + i[0], 16), g: parseInt(i[1] + i[1], 16), b: parseInt(i[2] + i[2], 16), a: i.length === 4 ? yt(parseInt(i[3] + i[3], 16) / 255, 2) : 1 } : i.length === 6 || i.length === 8 ? { r: parseInt(i.substr(0, 2), 16), g: parseInt(i.substr(2, 2), 16), b: parseInt(i.substr(4, 2), 16), a: i.length === 8 ? yt(parseInt(i.substr(6, 2), 16) / 255, 2) : 1 } : null : null;
}, "hex"], [function(i) {
  var t = Fu.exec(i) || Ou.exec(i);
  return t ? t[2] !== t[4] || t[4] !== t[6] ? null : Go({ r: Number(t[1]) / (t[2] ? 100 / 255 : 1), g: Number(t[3]) / (t[4] ? 100 / 255 : 1), b: Number(t[5]) / (t[6] ? 100 / 255 : 1), a: t[7] === void 0 ? 1 : Number(t[7]) / (t[8] ? 100 : 1) }) : null;
}, "rgb"], [function(i) {
  var t = Ru.exec(i) || Bu.exec(i);
  if (!t) return null;
  var e, s, r = Uo({ h: (e = t[1], s = t[2], s === void 0 && (s = "deg"), Number(e) * (Eu[s] || 1)), s: Number(t[3]), l: Number(t[4]), a: t[5] === void 0 ? 1 : Number(t[5]) / (t[6] ? 100 : 1) });
  return Vo(r);
}, "hsl"]], object: [[function(i) {
  var t = i.r, e = i.g, s = i.b, r = i.a, n = r === void 0 ? 1 : r;
  return ye(t) && ye(e) && ye(s) ? Go({ r: Number(t), g: Number(e), b: Number(s), a: Number(n) }) : null;
}, "rgb"], [function(i) {
  var t = i.h, e = i.s, s = i.l, r = i.a, n = r === void 0 ? 1 : r;
  if (!ye(t) || !ye(e) || !ye(s)) return null;
  var o = Uo({ h: Number(t), s: Number(e), l: Number(s), a: Number(n) });
  return Vo(o);
}, "hsl"], [function(i) {
  var t = i.h, e = i.s, s = i.v, r = i.a, n = r === void 0 ? 1 : r;
  if (!ye(t) || !ye(e) || !ye(s)) return null;
  var o = (function(a) {
    return { h: Eh(a.h), s: Jt(a.s, 0, 100), v: Jt(a.v, 0, 100), a: Jt(a.a) };
  })({ h: Number(t), s: Number(e), v: Number(s), a: Number(n) });
  return Rh(o);
}, "hsv"]] }, No = function(i, t) {
  for (var e = 0; e < t.length; e++) {
    var s = t[e][0](i);
    if (s) return [s, t[e][1]];
  }
  return [null, void 0];
}, Lu = function(i) {
  return typeof i == "string" ? No(i.trim(), fn.string) : typeof i == "object" && i !== null ? No(i, fn.object) : [null, void 0];
}, Mr = function(i, t) {
  var e = Js(i);
  return { h: e.h, s: Jt(e.s + 100 * t, 0, 100), l: e.l, a: e.a };
}, kr = function(i) {
  return (299 * i.r + 587 * i.g + 114 * i.b) / 1e3 / 255;
}, Ho = function(i, t) {
  var e = Js(i);
  return { h: e.h, s: e.s, l: Jt(e.l + 100 * t, 0, 100), a: e.a };
}, pn = (function() {
  function i(t) {
    this.parsed = Lu(t)[0], this.rgba = this.parsed || { r: 0, g: 0, b: 0, a: 1 };
  }
  return i.prototype.isValid = function() {
    return this.parsed !== null;
  }, i.prototype.brightness = function() {
    return yt(kr(this.rgba), 2);
  }, i.prototype.isDark = function() {
    return kr(this.rgba) < 0.5;
  }, i.prototype.isLight = function() {
    return kr(this.rgba) >= 0.5;
  }, i.prototype.toHex = function() {
    return t = Pr(this.rgba), e = t.r, s = t.g, r = t.b, o = (n = t.a) < 1 ? Mi(yt(255 * n)) : "", "#" + Mi(e) + Mi(s) + Mi(r) + o;
    var t, e, s, r, n, o;
  }, i.prototype.toRgb = function() {
    return Pr(this.rgba);
  }, i.prototype.toRgbString = function() {
    return t = Pr(this.rgba), e = t.r, s = t.g, r = t.b, (n = t.a) < 1 ? "rgba(" + e + ", " + s + ", " + r + ", " + n + ")" : "rgb(" + e + ", " + s + ", " + r + ")";
    var t, e, s, r, n;
  }, i.prototype.toHsl = function() {
    return Wo(Js(this.rgba));
  }, i.prototype.toHslString = function() {
    return t = Wo(Js(this.rgba)), e = t.h, s = t.s, r = t.l, (n = t.a) < 1 ? "hsla(" + e + ", " + s + "%, " + r + "%, " + n + ")" : "hsl(" + e + ", " + s + "%, " + r + "%)";
    var t, e, s, r, n;
  }, i.prototype.toHsv = function() {
    return t = Ih(this.rgba), { h: yt(t.h), s: yt(t.s), v: yt(t.v), a: yt(t.a, 3) };
    var t;
  }, i.prototype.invert = function() {
    return ue({ r: 255 - (t = this.rgba).r, g: 255 - t.g, b: 255 - t.b, a: t.a });
    var t;
  }, i.prototype.saturate = function(t) {
    return t === void 0 && (t = 0.1), ue(Mr(this.rgba, t));
  }, i.prototype.desaturate = function(t) {
    return t === void 0 && (t = 0.1), ue(Mr(this.rgba, -t));
  }, i.prototype.grayscale = function() {
    return ue(Mr(this.rgba, -1));
  }, i.prototype.lighten = function(t) {
    return t === void 0 && (t = 0.1), ue(Ho(this.rgba, t));
  }, i.prototype.darken = function(t) {
    return t === void 0 && (t = 0.1), ue(Ho(this.rgba, -t));
  }, i.prototype.rotate = function(t) {
    return t === void 0 && (t = 15), this.hue(this.hue() + t);
  }, i.prototype.alpha = function(t) {
    return typeof t == "number" ? ue({ r: (e = this.rgba).r, g: e.g, b: e.b, a: t }) : yt(this.rgba.a, 3);
    var e;
  }, i.prototype.hue = function(t) {
    var e = Js(this.rgba);
    return typeof t == "number" ? ue({ h: t, s: e.s, l: e.l, a: e.a }) : yt(e.h);
  }, i.prototype.isEqual = function(t) {
    return this.toHex() === ue(t).toHex();
  }, i;
})(), ue = function(i) {
  return i instanceof pn ? i : new pn(i);
}, $o = [], Du = function(i) {
  i.forEach(function(t) {
    $o.indexOf(t) < 0 && (t(pn, fn), $o.push(t));
  });
};
function zu(i, t) {
  var e = { white: "#ffffff", bisque: "#ffe4c4", blue: "#0000ff", cadetblue: "#5f9ea0", chartreuse: "#7fff00", chocolate: "#d2691e", coral: "#ff7f50", antiquewhite: "#faebd7", aqua: "#00ffff", azure: "#f0ffff", whitesmoke: "#f5f5f5", papayawhip: "#ffefd5", plum: "#dda0dd", blanchedalmond: "#ffebcd", black: "#000000", gold: "#ffd700", goldenrod: "#daa520", gainsboro: "#dcdcdc", cornsilk: "#fff8dc", cornflowerblue: "#6495ed", burlywood: "#deb887", aquamarine: "#7fffd4", beige: "#f5f5dc", crimson: "#dc143c", cyan: "#00ffff", darkblue: "#00008b", darkcyan: "#008b8b", darkgoldenrod: "#b8860b", darkkhaki: "#bdb76b", darkgray: "#a9a9a9", darkgreen: "#006400", darkgrey: "#a9a9a9", peachpuff: "#ffdab9", darkmagenta: "#8b008b", darkred: "#8b0000", darkorchid: "#9932cc", darkorange: "#ff8c00", darkslateblue: "#483d8b", gray: "#808080", darkslategray: "#2f4f4f", darkslategrey: "#2f4f4f", deeppink: "#ff1493", deepskyblue: "#00bfff", wheat: "#f5deb3", firebrick: "#b22222", floralwhite: "#fffaf0", ghostwhite: "#f8f8ff", darkviolet: "#9400d3", magenta: "#ff00ff", green: "#008000", dodgerblue: "#1e90ff", grey: "#808080", honeydew: "#f0fff0", hotpink: "#ff69b4", blueviolet: "#8a2be2", forestgreen: "#228b22", lawngreen: "#7cfc00", indianred: "#cd5c5c", indigo: "#4b0082", fuchsia: "#ff00ff", brown: "#a52a2a", maroon: "#800000", mediumblue: "#0000cd", lightcoral: "#f08080", darkturquoise: "#00ced1", lightcyan: "#e0ffff", ivory: "#fffff0", lightyellow: "#ffffe0", lightsalmon: "#ffa07a", lightseagreen: "#20b2aa", linen: "#faf0e6", mediumaquamarine: "#66cdaa", lemonchiffon: "#fffacd", lime: "#00ff00", khaki: "#f0e68c", mediumseagreen: "#3cb371", limegreen: "#32cd32", mediumspringgreen: "#00fa9a", lightskyblue: "#87cefa", lightblue: "#add8e6", midnightblue: "#191970", lightpink: "#ffb6c1", mistyrose: "#ffe4e1", moccasin: "#ffe4b5", mintcream: "#f5fffa", lightslategray: "#778899", lightslategrey: "#778899", navajowhite: "#ffdead", navy: "#000080", mediumvioletred: "#c71585", powderblue: "#b0e0e6", palegoldenrod: "#eee8aa", oldlace: "#fdf5e6", paleturquoise: "#afeeee", mediumturquoise: "#48d1cc", mediumorchid: "#ba55d3", rebeccapurple: "#663399", lightsteelblue: "#b0c4de", mediumslateblue: "#7b68ee", thistle: "#d8bfd8", tan: "#d2b48c", orchid: "#da70d6", mediumpurple: "#9370db", purple: "#800080", pink: "#ffc0cb", skyblue: "#87ceeb", springgreen: "#00ff7f", palegreen: "#98fb98", red: "#ff0000", yellow: "#ffff00", slateblue: "#6a5acd", lavenderblush: "#fff0f5", peru: "#cd853f", palevioletred: "#db7093", violet: "#ee82ee", teal: "#008080", slategray: "#708090", slategrey: "#708090", aliceblue: "#f0f8ff", darkseagreen: "#8fbc8f", darkolivegreen: "#556b2f", greenyellow: "#adff2f", seagreen: "#2e8b57", seashell: "#fff5ee", tomato: "#ff6347", silver: "#c0c0c0", sienna: "#a0522d", lavender: "#e6e6fa", lightgreen: "#90ee90", orange: "#ffa500", orangered: "#ff4500", steelblue: "#4682b4", royalblue: "#4169e1", turquoise: "#40e0d0", yellowgreen: "#9acd32", salmon: "#fa8072", saddlebrown: "#8b4513", sandybrown: "#f4a460", rosybrown: "#bc8f8f", darksalmon: "#e9967a", lightgoldenrodyellow: "#fafad2", snow: "#fffafa", lightgrey: "#d3d3d3", lightgray: "#d3d3d3", dimgray: "#696969", dimgrey: "#696969", olivedrab: "#6b8e23", olive: "#808000" }, s = {};
  for (var r in e) s[e[r]] = r;
  var n = {};
  i.prototype.toName = function(o) {
    if (!(this.rgba.a || this.rgba.r || this.rgba.g || this.rgba.b)) return "transparent";
    var a, h, l = s[this.toHex()];
    if (l) return l;
    if (o?.closest) {
      var c = this.toRgb(), u = 1 / 0, f = "black";
      if (!n.length) for (var d in e) n[d] = new i(e[d]).toRgb();
      for (var _ in e) {
        var p = (a = c, h = n[_], Math.pow(a.r - h.r, 2) + Math.pow(a.g - h.g, 2) + Math.pow(a.b - h.b, 2));
        p < u && (u = p, f = _);
      }
      return f;
    }
  }, t.string.push([function(o) {
    var a = o.toLowerCase(), h = a === "transparent" ? "#0000" : e[a];
    return h ? new i(h).toRgb() : null;
  }, "name"]);
}
Du([zu]);
const Cs = class $s {
  /**
   * @param {ColorSource} value - Optional value to use, if not provided, white is used.
   */
  constructor(t = 16777215) {
    this._value = null, this._components = new Float32Array(4), this._components.fill(1), this._int = 16777215, this.value = t;
  }
  /**
   * Get the red component of the color, normalized between 0 and 1.
   * @example
   * ```ts
   * const color = new Color('red');
   * console.log(color.red); // 1
   *
   * const green = new Color('#00ff00');
   * console.log(green.red); // 0
   * ```
   */
  get red() {
    return this._components[0];
  }
  /**
   * Get the green component of the color, normalized between 0 and 1.
   * @example
   * ```ts
   * const color = new Color('lime');
   * console.log(color.green); // 1
   *
   * const red = new Color('#ff0000');
   * console.log(red.green); // 0
   * ```
   */
  get green() {
    return this._components[1];
  }
  /**
   * Get the blue component of the color, normalized between 0 and 1.
   * @example
   * ```ts
   * const color = new Color('blue');
   * console.log(color.blue); // 1
   *
   * const yellow = new Color('#ffff00');
   * console.log(yellow.blue); // 0
   * ```
   */
  get blue() {
    return this._components[2];
  }
  /**
   * Get the alpha component of the color, normalized between 0 and 1.
   * @example
   * ```ts
   * const color = new Color('red');
   * console.log(color.alpha); // 1 (fully opaque)
   *
   * const transparent = new Color('rgba(255, 0, 0, 0.5)');
   * console.log(transparent.alpha); // 0.5 (semi-transparent)
   * ```
   */
  get alpha() {
    return this._components[3];
  }
  /**
   * Sets the color value and returns the instance for chaining.
   *
   * This is a chainable version of setting the `value` property.
   * @param value - The color to set. Accepts various formats:
   * - Hex strings/numbers (e.g., '#ff0000', 0xff0000)
   * - RGB/RGBA values (arrays, objects)
   * - CSS color names
   * - HSL/HSLA values
   * - HSV/HSVA values
   * @returns The Color instance for chaining
   * @example
   * ```ts
   * // Basic usage
   * const color = new Color();
   * color.setValue('#ff0000')
   *     .setAlpha(0.5)
   *     .premultiply(0.8);
   *
   * // Different formats
   * color.setValue(0xff0000);          // Hex number
   * color.setValue('#ff0000');         // Hex string
   * color.setValue([1, 0, 0]);         // RGB array
   * color.setValue([1, 0, 0, 0.5]);    // RGBA array
   * color.setValue({ r: 1, g: 0, b: 0 }); // RGB object
   *
   * // Copy from another color
   * const red = new Color('red');
   * color.setValue(red);
   * ```
   * @throws {Error} If the color value is invalid or null
   * @see {@link Color.value} For the underlying value property
   */
  setValue(t) {
    return this.value = t, this;
  }
  /**
   * The current color source. This property allows getting and setting the color value
   * while preserving the original format where possible.
   * @remarks
   * When setting:
   * - Setting to a `Color` instance copies its source and components
   * - Setting to other valid sources normalizes and stores the value
   * - Setting to `null` throws an Error
   * - The color remains unchanged if normalization fails
   *
   * When getting:
   * - Returns `null` if color was modified by {@link Color.multiply} or {@link Color.premultiply}
   * - Otherwise returns the original color source
   * @example
   * ```ts
   * // Setting different color formats
   * const color = new Color();
   *
   * color.value = 0xff0000;         // Hex number
   * color.value = '#ff0000';        // Hex string
   * color.value = [1, 0, 0];        // RGB array
   * color.value = [1, 0, 0, 0.5];   // RGBA array
   * color.value = { r: 1, g: 0, b: 0 }; // RGB object
   *
   * // Copying from another color
   * const red = new Color('red');
   * color.value = red;  // Copies red's components
   *
   * // Getting the value
   * console.log(color.value);  // Returns original format
   *
   * // After modifications
   * color.multiply([0.5, 0.5, 0.5]);
   * console.log(color.value);  // Returns null
   * ```
   * @throws {Error} When attempting to set `null`
   */
  set value(t) {
    if (t instanceof $s)
      this._value = this._cloneSource(t._value), this._int = t._int, this._components.set(t._components);
    else {
      if (t === null)
        throw new Error("Cannot set Color#value to null");
      (this._value === null || !this._isSourceEqual(this._value, t)) && (this._value = this._cloneSource(t), this._normalize(this._value));
    }
  }
  get value() {
    return this._value;
  }
  /**
   * Copy a color source internally.
   * @param value - Color source
   */
  _cloneSource(t) {
    return typeof t == "string" || typeof t == "number" || t instanceof Number || t === null ? t : Array.isArray(t) || ArrayBuffer.isView(t) ? t.slice(0) : typeof t == "object" && t !== null ? { ...t } : t;
  }
  /**
   * Equality check for color sources.
   * @param value1 - First color source
   * @param value2 - Second color source
   * @returns `true` if the color sources are equal, `false` otherwise.
   */
  _isSourceEqual(t, e) {
    const s = typeof t;
    if (s !== typeof e)
      return !1;
    if (s === "number" || s === "string" || t instanceof Number)
      return t === e;
    if (Array.isArray(t) && Array.isArray(e) || ArrayBuffer.isView(t) && ArrayBuffer.isView(e))
      return t.length !== e.length ? !1 : t.every((n, o) => n === e[o]);
    if (t !== null && e !== null) {
      const n = Object.keys(t), o = Object.keys(e);
      return n.length !== o.length ? !1 : n.every((a) => t[a] === e[a]);
    }
    return t === e;
  }
  /**
   * Convert to a RGBA color object with normalized components (0-1).
   * @example
   * ```ts
   * import { Color } from 'pixi.js';
   *
   * // Convert colors to RGBA objects
   * new Color('white').toRgba();     // returns { r: 1, g: 1, b: 1, a: 1 }
   * new Color('#ff0000').toRgba();   // returns { r: 1, g: 0, b: 0, a: 1 }
   *
   * // With transparency
   * new Color('rgba(255,0,0,0.5)').toRgba(); // returns { r: 1, g: 0, b: 0, a: 0.5 }
   * ```
   * @returns An RGBA object with normalized components
   */
  toRgba() {
    const [t, e, s, r] = this._components;
    return { r: t, g: e, b: s, a: r };
  }
  /**
   * Convert to a RGB color object with normalized components (0-1).
   *
   * Alpha component is omitted in the output.
   * @example
   * ```ts
   * import { Color } from 'pixi.js';
   *
   * // Convert colors to RGB objects
   * new Color('white').toRgb();     // returns { r: 1, g: 1, b: 1 }
   * new Color('#ff0000').toRgb();   // returns { r: 1, g: 0, b: 0 }
   *
   * // Alpha is ignored
   * new Color('rgba(255,0,0,0.5)').toRgb(); // returns { r: 1, g: 0, b: 0 }
   * ```
   * @returns An RGB object with normalized components
   */
  toRgb() {
    const [t, e, s] = this._components;
    return { r: t, g: e, b: s };
  }
  /**
   * Convert to a CSS-style rgba string representation.
   *
   * RGB components are scaled to 0-255 range, alpha remains 0-1.
   * @example
   * ```ts
   * import { Color } from 'pixi.js';
   *
   * // Convert colors to RGBA strings
   * new Color('white').toRgbaString();     // returns "rgba(255,255,255,1)"
   * new Color('#ff0000').toRgbaString();   // returns "rgba(255,0,0,1)"
   *
   * // With transparency
   * new Color([1, 0, 0, 0.5]).toRgbaString(); // returns "rgba(255,0,0,0.5)"
   * ```
   * @returns A CSS-compatible rgba string
   */
  toRgbaString() {
    const [t, e, s] = this.toUint8RgbArray();
    return `rgba(${t},${e},${s},${this.alpha})`;
  }
  /**
   * Convert to an [R, G, B] array of clamped uint8 values (0 to 255).
   * @param {number[]|Uint8Array|Uint8ClampedArray} [out] - Optional output array. If not provided,
   * a cached array will be used and returned.
   * @returns Array containing RGB components as integers between 0-255
   * @example
   * ```ts
   * // Basic usage
   * new Color('white').toUint8RgbArray(); // returns [255, 255, 255]
   * new Color('#ff0000').toUint8RgbArray(); // returns [255, 0, 0]
   *
   * // Using custom output array
   * const rgb = new Uint8Array(3);
   * new Color('blue').toUint8RgbArray(rgb); // rgb is now [0, 0, 255]
   *
   * // Using different array types
   * new Color('red').toUint8RgbArray(new Uint8ClampedArray(3)); // [255, 0, 0]
   * new Color('red').toUint8RgbArray([]); // [255, 0, 0]
   * ```
   * @remarks
   * - Output values are always clamped between 0-255
   * - Alpha component is not included in output
   * - Reuses internal cache array if no output array provided
   */
  toUint8RgbArray(t) {
    const [e, s, r] = this._components;
    return this._arrayRgb || (this._arrayRgb = []), t || (t = this._arrayRgb), t[0] = Math.round(e * 255), t[1] = Math.round(s * 255), t[2] = Math.round(r * 255), t;
  }
  /**
   * Convert to an [R, G, B, A] array of normalized floats (numbers from 0.0 to 1.0).
   * @param {number[]|Float32Array} [out] - Optional output array. If not provided,
   * a cached array will be used and returned.
   * @returns Array containing RGBA components as floats between 0-1
   * @example
   * ```ts
   * // Basic usage
   * new Color('white').toArray();  // returns [1, 1, 1, 1]
   * new Color('red').toArray();    // returns [1, 0, 0, 1]
   *
   * // With alpha
   * new Color('rgba(255,0,0,0.5)').toArray(); // returns [1, 0, 0, 0.5]
   *
   * // Using custom output array
   * const rgba = new Float32Array(4);
   * new Color('blue').toArray(rgba); // rgba is now [0, 0, 1, 1]
   * ```
   * @remarks
   * - Output values are normalized between 0-1
   * - Includes alpha component as the fourth value
   * - Reuses internal cache array if no output array provided
   */
  toArray(t) {
    this._arrayRgba || (this._arrayRgba = []), t || (t = this._arrayRgba);
    const [e, s, r, n] = this._components;
    return t[0] = e, t[1] = s, t[2] = r, t[3] = n, t;
  }
  /**
   * Convert to an [R, G, B] array of normalized floats (numbers from 0.0 to 1.0).
   * @param {number[]|Float32Array} [out] - Optional output array. If not provided,
   * a cached array will be used and returned.
   * @returns Array containing RGB components as floats between 0-1
   * @example
   * ```ts
   * // Basic usage
   * new Color('white').toRgbArray(); // returns [1, 1, 1]
   * new Color('red').toRgbArray();   // returns [1, 0, 0]
   *
   * // Using custom output array
   * const rgb = new Float32Array(3);
   * new Color('blue').toRgbArray(rgb); // rgb is now [0, 0, 1]
   * ```
   * @remarks
   * - Output values are normalized between 0-1
   * - Alpha component is omitted from output
   * - Reuses internal cache array if no output array provided
   */
  toRgbArray(t) {
    this._arrayRgb || (this._arrayRgb = []), t || (t = this._arrayRgb);
    const [e, s, r] = this._components;
    return t[0] = e, t[1] = s, t[2] = r, t;
  }
  /**
   * Convert to a hexadecimal number.
   * @returns The color as a 24-bit RGB integer
   * @example
   * ```ts
   * // Basic usage
   * new Color('white').toNumber(); // returns 0xffffff
   * new Color('red').toNumber();   // returns 0xff0000
   *
   * // Store as hex
   * const color = new Color('blue');
   * const hex = color.toNumber(); // 0x0000ff
   * ```
   */
  toNumber() {
    return this._int;
  }
  /**
   * Convert to a BGR number.
   *
   * Useful for platforms that expect colors in BGR format.
   * @returns The color as a 24-bit BGR integer
   * @example
   * ```ts
   * // Convert RGB to BGR
   * new Color(0xffcc99).toBgrNumber(); // returns 0x99ccff
   *
   * // Common use case: platform-specific color format
   * const color = new Color('orange');
   * const bgrColor = color.toBgrNumber(); // Color with swapped R/B channels
   * ```
   * @remarks
   * This swaps the red and blue channels compared to the normal RGB format:
   * - RGB 0xRRGGBB becomes BGR 0xBBGGRR
   */
  toBgrNumber() {
    const [t, e, s] = this.toUint8RgbArray();
    return (s << 16) + (e << 8) + t;
  }
  /**
   * Convert to a hexadecimal number in little endian format (e.g., BBGGRR).
   *
   * Useful for platforms that expect colors in little endian byte order.
   * @example
   * ```ts
   * import { Color } from 'pixi.js';
   *
   * // Convert RGB color to little endian format
   * new Color(0xffcc99).toLittleEndianNumber(); // returns 0x99ccff
   *
   * // Common use cases:
   * const color = new Color('orange');
   * const leColor = color.toLittleEndianNumber(); // Swaps byte order for LE systems
   *
   * // Multiple conversions
   * const colors = {
   *     normal: 0xffcc99,
   *     littleEndian: new Color(0xffcc99).toLittleEndianNumber(), // 0x99ccff
   *     backToNormal: new Color(0x99ccff).toLittleEndianNumber()  // 0xffcc99
   * };
   * ```
   * @remarks
   * - Swaps R and B channels in the color value
   * - RGB 0xRRGGBB becomes 0xBBGGRR
   * - Useful for systems that use little endian byte order
   * - Can be used to convert back and forth between formats
   * @returns The color as a number in little endian format (BBGGRR)
   * @see {@link Color.toBgrNumber} For BGR format without byte swapping
   */
  toLittleEndianNumber() {
    const t = this._int;
    return (t >> 16) + (t & 65280) + ((t & 255) << 16);
  }
  /**
   * Multiply with another color.
   *
   * This action is destructive and modifies the original color.
   * @param {ColorSource} value - The color to multiply by. Accepts any valid color format:
   * - Hex strings/numbers (e.g., '#ff0000', 0xff0000)
   * - RGB/RGBA arrays ([1, 0, 0], [1, 0, 0, 1])
   * - Color objects ({ r: 1, g: 0, b: 0 })
   * - CSS color names ('red', 'blue')
   * @returns this - The Color instance for chaining
   * @example
   * ```ts
   * // Basic multiplication
   * const color = new Color('#ff0000');
   * color.multiply(0x808080); // 50% darker red
   *
   * // With transparency
   * color.multiply([1, 1, 1, 0.5]); // 50% transparent
   *
   * // Chain operations
   * color
   *     .multiply('#808080')
   *     .multiply({ r: 1, g: 1, b: 1, a: 0.5 });
   * ```
   * @remarks
   * - Multiplies each RGB component and alpha separately
   * - Values are clamped between 0-1
   * - Original color format is lost (value becomes null)
   * - Operation cannot be undone
   */
  multiply(t) {
    const [e, s, r, n] = $s._temp.setValue(t)._components;
    return this._components[0] *= e, this._components[1] *= s, this._components[2] *= r, this._components[3] *= n, this._refreshInt(), this._value = null, this;
  }
  /**
   * Converts color to a premultiplied alpha format.
   *
   * This action is destructive and modifies the original color.
   * @param alpha - The alpha value to multiply by (0-1)
   * @param {boolean} [applyToRGB=true] - Whether to premultiply RGB channels
   * @returns {Color} The Color instance for chaining
   * @example
   * ```ts
   * // Basic premultiplication
   * const color = new Color('red');
   * color.premultiply(0.5); // 50% transparent red with premultiplied RGB
   *
   * // Alpha only (RGB unchanged)
   * color.premultiply(0.5, false); // 50% transparent, original RGB
   *
   * // Chain with other operations
   * color
   *     .multiply(0x808080)
   *     .premultiply(0.5)
   *     .toNumber();
   * ```
   * @remarks
   * - RGB channels are multiplied by alpha when applyToRGB is true
   * - Alpha is always set to the provided value
   * - Values are clamped between 0-1
   * - Original color format is lost (value becomes null)
   * - Operation cannot be undone
   */
  premultiply(t, e = !0) {
    return e && (this._components[0] *= t, this._components[1] *= t, this._components[2] *= t), this._components[3] = t, this._refreshInt(), this._value = null, this;
  }
  /**
   * Returns the color as a 32-bit premultiplied alpha integer.
   *
   * Format: 0xAARRGGBB
   * @param {number} alpha - The alpha value to multiply by (0-1)
   * @param {boolean} [applyToRGB=true] - Whether to premultiply RGB channels
   * @returns {number} The premultiplied color as a 32-bit integer
   * @example
   * ```ts
   * // Convert to premultiplied format
   * const color = new Color('red');
   *
   * // Full opacity (0xFFRRGGBB)
   * color.toPremultiplied(1.0); // 0xFFFF0000
   *
   * // 50% transparency with premultiplied RGB
   * color.toPremultiplied(0.5); // 0x7F7F0000
   *
   * // 50% transparency without RGB premultiplication
   * color.toPremultiplied(0.5, false); // 0x7FFF0000
   * ```
   * @remarks
   * - Returns full opacity (0xFF000000) when alpha is 1.0
   * - Returns 0 when alpha is 0.0 and applyToRGB is true
   * - RGB values are rounded during premultiplication
   */
  toPremultiplied(t, e = !0) {
    if (t === 1)
      return (255 << 24) + this._int;
    if (t === 0)
      return e ? 0 : this._int;
    let s = this._int >> 16 & 255, r = this._int >> 8 & 255, n = this._int & 255;
    return e && (s = s * t + 0.5 | 0, r = r * t + 0.5 | 0, n = n * t + 0.5 | 0), (t * 255 << 24) + (s << 16) + (r << 8) + n;
  }
  /**
   * Convert to a hexadecimal string (6 characters).
   * @returns A CSS-compatible hex color string (e.g., "#ff0000")
   * @example
   * ```ts
   * import { Color } from 'pixi.js';
   *
   * // Basic colors
   * new Color('red').toHex();    // returns "#ff0000"
   * new Color('white').toHex();  // returns "#ffffff"
   * new Color('black').toHex();  // returns "#000000"
   *
   * // From different formats
   * new Color(0xff0000).toHex(); // returns "#ff0000"
   * new Color([1, 0, 0]).toHex(); // returns "#ff0000"
   * new Color({ r: 1, g: 0, b: 0 }).toHex(); // returns "#ff0000"
   * ```
   * @remarks
   * - Always returns a 6-character hex string
   * - Includes leading "#" character
   * - Alpha channel is ignored
   * - Values are rounded to nearest hex value
   */
  toHex() {
    const t = this._int.toString(16);
    return `#${"000000".substring(0, 6 - t.length) + t}`;
  }
  /**
   * Convert to a hexadecimal string with alpha (8 characters).
   * @returns A CSS-compatible hex color string with alpha (e.g., "#ff0000ff")
   * @example
   * ```ts
   * import { Color } from 'pixi.js';
   *
   * // Fully opaque colors
   * new Color('red').toHexa();   // returns "#ff0000ff"
   * new Color('white').toHexa(); // returns "#ffffffff"
   *
   * // With transparency
   * new Color('rgba(255, 0, 0, 0.5)').toHexa(); // returns "#ff00007f"
   * new Color([1, 0, 0, 0]).toHexa(); // returns "#ff000000"
   * ```
   * @remarks
   * - Returns an 8-character hex string
   * - Includes leading "#" character
   * - Alpha is encoded in last two characters
   * - Values are rounded to nearest hex value
   */
  toHexa() {
    const e = Math.round(this._components[3] * 255).toString(16);
    return this.toHex() + "00".substring(0, 2 - e.length) + e;
  }
  /**
   * Set alpha (transparency) value while preserving color components.
   *
   * Provides a chainable interface for setting alpha.
   * @param alpha - Alpha value between 0 (fully transparent) and 1 (fully opaque)
   * @returns The Color instance for chaining
   * @example
   * ```ts
   * // Basic alpha setting
   * const color = new Color('red');
   * color.setAlpha(0.5);  // 50% transparent red
   *
   * // Chain with other operations
   * color
   *     .setValue('#ff0000')
   *     .setAlpha(0.8)    // 80% opaque
   *     .premultiply(0.5); // Further modify alpha
   *
   * // Reset to fully opaque
   * color.setAlpha(1);
   * ```
   * @remarks
   * - Alpha value is clamped between 0-1
   * - Can be chained with other color operations
   */
  setAlpha(t) {
    return this._components[3] = this._clamp(t), this;
  }
  /**
   * Normalize the input value into rgba
   * @param value - Input value
   */
  _normalize(t) {
    let e, s, r, n;
    if ((typeof t == "number" || t instanceof Number) && t >= 0 && t <= 16777215) {
      const o = t;
      e = (o >> 16 & 255) / 255, s = (o >> 8 & 255) / 255, r = (o & 255) / 255, n = 1;
    } else if ((Array.isArray(t) || t instanceof Float32Array) && t.length >= 3 && t.length <= 4)
      t = this._clamp(t), [e, s, r, n = 1] = t;
    else if ((t instanceof Uint8Array || t instanceof Uint8ClampedArray) && t.length >= 3 && t.length <= 4)
      t = this._clamp(t, 0, 255), [e, s, r, n = 255] = t, e /= 255, s /= 255, r /= 255, n /= 255;
    else if (typeof t == "string" || typeof t == "object") {
      if (typeof t == "string") {
        const a = $s.HEX_PATTERN.exec(t);
        a && (t = `#${a[2]}`);
      }
      const o = ue(t);
      o.isValid() && ({ r: e, g: s, b: r, a: n } = o.rgba, e /= 255, s /= 255, r /= 255);
    }
    if (e !== void 0)
      this._components[0] = e, this._components[1] = s, this._components[2] = r, this._components[3] = n, this._refreshInt();
    else
      throw new Error(`Unable to convert color ${t}`);
  }
  /** Refresh the internal color rgb number */
  _refreshInt() {
    this._clamp(this._components);
    const [t, e, s] = this._components;
    this._int = (t * 255 << 16) + (e * 255 << 8) + (s * 255 | 0);
  }
  /**
   * Clamps values to a range. Will override original values
   * @param value - Value(s) to clamp
   * @param min - Minimum value
   * @param max - Maximum value
   */
  _clamp(t, e = 0, s = 1) {
    return typeof t == "number" ? Math.min(Math.max(t, e), s) : (t.forEach((r, n) => {
      t[n] = Math.min(Math.max(r, e), s);
    }), t);
  }
  /**
   * Check if a value can be interpreted as a valid color format.
   * Supports all color formats that can be used with the Color class.
   * @param value - Value to check
   * @returns True if the value can be used as a color
   * @example
   * ```ts
   * import { Color } from 'pixi.js';
   *
   * // CSS colors and hex values
   * Color.isColorLike('red');          // true
   * Color.isColorLike('#ff0000');      // true
   * Color.isColorLike(0xff0000);       // true
   *
   * // Arrays (RGB/RGBA)
   * Color.isColorLike([1, 0, 0]);      // true
   * Color.isColorLike([1, 0, 0, 0.5]); // true
   *
   * // TypedArrays
   * Color.isColorLike(new Float32Array([1, 0, 0]));          // true
   * Color.isColorLike(new Uint8Array([255, 0, 0]));          // true
   * Color.isColorLike(new Uint8ClampedArray([255, 0, 0]));   // true
   *
   * // Object formats
   * Color.isColorLike({ r: 1, g: 0, b: 0 });            // true (RGB)
   * Color.isColorLike({ r: 1, g: 0, b: 0, a: 0.5 });    // true (RGBA)
   * Color.isColorLike({ h: 0, s: 100, l: 50 });         // true (HSL)
   * Color.isColorLike({ h: 0, s: 100, l: 50, a: 0.5 }); // true (HSLA)
   * Color.isColorLike({ h: 0, s: 100, v: 100 });        // true (HSV)
   * Color.isColorLike({ h: 0, s: 100, v: 100, a: 0.5 });// true (HSVA)
   *
   * // Color instances
   * Color.isColorLike(new Color('red')); // true
   *
   * // Invalid values
   * Color.isColorLike(null);           // false
   * Color.isColorLike(undefined);      // false
   * Color.isColorLike({});             // false
   * Color.isColorLike([]);             // false
   * Color.isColorLike('not-a-color');  // false
   * ```
   * @remarks
   * Checks for the following formats:
   * - Numbers (0x000000 to 0xffffff)
   * - CSS color strings
   * - RGB/RGBA arrays and objects
   * - HSL/HSLA objects
   * - HSV/HSVA objects
   * - TypedArrays (Float32Array, Uint8Array, Uint8ClampedArray)
   * - Color instances
   * @see {@link ColorSource} For supported color format types
   * @see {@link Color.setValue} For setting color values
   * @category utility
   */
  static isColorLike(t) {
    return typeof t == "number" || typeof t == "string" || t instanceof Number || t instanceof $s || Array.isArray(t) || t instanceof Uint8Array || t instanceof Uint8ClampedArray || t instanceof Float32Array || t.r !== void 0 && t.g !== void 0 && t.b !== void 0 || t.r !== void 0 && t.g !== void 0 && t.b !== void 0 && t.a !== void 0 || t.h !== void 0 && t.s !== void 0 && t.l !== void 0 || t.h !== void 0 && t.s !== void 0 && t.l !== void 0 && t.a !== void 0 || t.h !== void 0 && t.s !== void 0 && t.v !== void 0 || t.h !== void 0 && t.s !== void 0 && t.v !== void 0 && t.a !== void 0;
  }
};
Cs.shared = new Cs();
Cs._temp = new Cs();
Cs.HEX_PATTERN = /^(#|0x)?(([a-f0-9]{3}){1,2}([a-f0-9]{2})?)$/i;
let ft = Cs;
const Gu = {
  cullArea: null,
  cullable: !1,
  cullableChildren: !0
};
let Er = 0;
const Yo = 500;
function Q(...i) {
  Er !== Yo && (Er++, Er === Yo ? console.warn("PixiJS Warning: too many warnings, no more warnings will be reported to the console by PixiJS.") : console.warn("PixiJS Warning: ", ...i));
}
const vi = {
  /**
   * Set of registered pools and cleanable objects.
   * @private
   */
  _registeredResources: /* @__PURE__ */ new Set(),
  /**
   * Registers a pool or cleanable object for cleanup.
   * @param {Cleanable} pool - The pool or object to register.
   */
  register(i) {
    this._registeredResources.add(i);
  },
  /**
   * Unregisters a pool or cleanable object from cleanup.
   * @param {Cleanable} pool - The pool or object to unregister.
   */
  unregister(i) {
    this._registeredResources.delete(i);
  },
  /** Clears all registered pools and cleanable objects. This will call clear() on each registered item. */
  release() {
    this._registeredResources.forEach((i) => i.clear());
  },
  /**
   * Gets the number of registered pools and cleanable objects.
   * @returns {number} The count of registered items.
   */
  get registeredCount() {
    return this._registeredResources.size;
  },
  /**
   * Checks if a specific pool or cleanable object is registered.
   * @param {Cleanable} pool - The pool or object to check.
   * @returns {boolean} True if the item is registered, false otherwise.
   */
  isRegistered(i) {
    return this._registeredResources.has(i);
  },
  /**
   * Removes all registrations without clearing the pools.
   * Useful if you want to reset the collector without affecting the pools.
   */
  reset() {
    this._registeredResources.clear();
  }
};
class Uu {
  /**
   * Constructs a new Pool.
   * @param ClassType - The constructor of the items in the pool.
   * @param {number} [initialSize] - The initial size of the pool.
   */
  constructor(t, e) {
    this._pool = [], this._count = 0, this._index = 0, this._classType = t, e && this.prepopulate(e);
  }
  /**
   * Prepopulates the pool with a given number of items.
   * @param total - The number of items to add to the pool.
   */
  prepopulate(t) {
    for (let e = 0; e < t; e++)
      this._pool[this._index++] = new this._classType();
    this._count += t;
  }
  /**
   * Gets an item from the pool. Calls the item's `init` method if it exists.
   * If there are no items left in the pool, a new one will be created.
   * @param {unknown} [data] - Optional data to pass to the item's constructor.
   * @returns {T} The item from the pool.
   */
  get(t) {
    let e;
    return this._index > 0 ? e = this._pool[--this._index] : e = new this._classType(), e.init?.(t), e;
  }
  /**
   * Returns an item to the pool. Calls the item's `reset` method if it exists.
   * @param {T} item - The item to return to the pool.
   */
  return(t) {
    t.reset?.(), this._pool[this._index++] = t;
  }
  /**
   * Gets the number of items in the pool.
   * @readonly
   */
  get totalSize() {
    return this._count;
  }
  /**
   * Gets the number of items in the pool that are free to use without needing to create more.
   * @readonly
   */
  get totalFree() {
    return this._index;
  }
  /**
   * Gets the number of items in the pool that are currently in use.
   * @readonly
   */
  get totalUsed() {
    return this._count - this._index;
  }
  /** clears the pool */
  clear() {
    if (this._pool.length > 0 && this._pool[0].destroy)
      for (let t = 0; t < this._index; t++)
        this._pool[t].destroy();
    this._pool.length = 0, this._count = 0, this._index = 0;
  }
}
class Wu {
  constructor() {
    this._poolsByClass = /* @__PURE__ */ new Map();
  }
  /**
   * Prepopulates a specific pool with a given number of items.
   * @template T The type of items in the pool. Must extend PoolItem.
   * @param {PoolItemConstructor<T>} Class - The constructor of the items in the pool.
   * @param {number} total - The number of items to add to the pool.
   */
  prepopulate(t, e) {
    this.getPool(t).prepopulate(e);
  }
  /**
   * Gets an item from a specific pool.
   * @template T The type of items in the pool. Must extend PoolItem.
   * @param {PoolItemConstructor<T>} Class - The constructor of the items in the pool.
   * @param {unknown} [data] - Optional data to pass to the item's constructor.
   * @returns {T} The item from the pool.
   */
  get(t, e) {
    return this.getPool(t).get(e);
  }
  /**
   * Returns an item to its respective pool.
   * @param {PoolItem} item - The item to return to the pool.
   */
  return(t) {
    this.getPool(t.constructor).return(t);
  }
  /**
   * Gets a specific pool based on the class type.
   * @template T The type of items in the pool. Must extend PoolItem.
   * @param {PoolItemConstructor<T>} ClassType - The constructor of the items in the pool.
   * @returns {Pool<T>} The pool of the given class type.
   */
  getPool(t) {
    return this._poolsByClass.has(t) || this._poolsByClass.set(t, new Uu(t)), this._poolsByClass.get(t);
  }
  /** gets the usage stats of each pool in the system */
  stats() {
    const t = {};
    return this._poolsByClass.forEach((e) => {
      const s = t[e._classType.name] ? e._classType.name + e._classType.ID : e._classType.name;
      t[s] = {
        free: e.totalFree,
        used: e.totalUsed,
        size: e.totalSize
      };
    }), t;
  }
  /** Clears all pools in the group. This will reset all pools and free their resources. */
  clear() {
    this._poolsByClass.forEach((t) => t.clear()), this._poolsByClass.clear();
  }
}
const ie = new Wu();
vi.register(ie);
const Vu = {
  get isCachedAsTexture() {
    return !!this.renderGroup?.isCachedAsTexture;
  },
  cacheAsTexture(i) {
    typeof i == "boolean" && i === !1 ? this.disableRenderGroup() : (this.enableRenderGroup(), this.renderGroup.enableCacheAsTexture(i === !0 ? {} : i));
  },
  updateCacheTexture() {
    this.renderGroup?.updateCacheTexture();
  },
  get cacheAsBitmap() {
    return this.isCachedAsTexture;
  },
  set cacheAsBitmap(i) {
    W("v8.6.0", "cacheAsBitmap is deprecated, use cacheAsTexture instead."), this.cacheAsTexture(i);
  }
};
function Nu(i, t, e) {
  const s = i.length;
  let r;
  if (t >= s || e === 0)
    return;
  e = t + e > s ? s - t : e;
  const n = s - e;
  for (r = t; r < n; ++r)
    i[r] = i[r + e];
  i.length = n;
}
const Hu = {
  allowChildren: !0,
  removeChildren(i = 0, t) {
    const e = t ?? this.children.length, s = e - i, r = [];
    if (s > 0 && s <= e) {
      for (let o = e - 1; o >= i; o--) {
        const a = this.children[o];
        a && (r.push(a), a.parent = null);
      }
      Nu(this.children, i, e);
      const n = this.renderGroup || this.parentRenderGroup;
      n && n.removeChildren(r);
      for (let o = 0; o < r.length; ++o) {
        const a = r[o];
        a.parentRenderLayer?.detach(a), this.emit("childRemoved", a, this, o), r[o].emit("removed", this);
      }
      return r.length > 0 && this._didViewChangeTick++, r;
    } else if (s === 0 && this.children.length === 0)
      return r;
    throw new RangeError("removeChildren: numeric values are outside the acceptable range.");
  },
  removeChildAt(i) {
    const t = this.getChildAt(i);
    return this.removeChild(t);
  },
  getChildAt(i) {
    if (i < 0 || i >= this.children.length)
      throw new Error(`getChildAt: Index (${i}) does not exist.`);
    return this.children[i];
  },
  setChildIndex(i, t) {
    if (t < 0 || t >= this.children.length)
      throw new Error(`The index ${t} supplied is out of bounds ${this.children.length}`);
    this.getChildIndex(i), this.addChildAt(i, t);
  },
  getChildIndex(i) {
    const t = this.children.indexOf(i);
    if (t === -1)
      throw new Error("The supplied Container must be a child of the caller");
    return t;
  },
  addChildAt(i, t) {
    this.allowChildren || W(Z, "addChildAt: Only Containers will be allowed to add children in v8.0.0");
    const { children: e } = this;
    if (t < 0 || t > e.length)
      throw new Error(`${i}addChildAt: The index ${t} supplied is out of bounds ${e.length}`);
    if (i.parent) {
      const r = i.parent.children.indexOf(i);
      if (i.parent === this && r === t)
        return i;
      r !== -1 && i.parent.children.splice(r, 1);
    }
    t === e.length ? e.push(i) : e.splice(t, 0, i), i.parent = this, i.didChange = !0, i._updateFlags = 15;
    const s = this.renderGroup || this.parentRenderGroup;
    return s && s.addChild(i), this.sortableChildren && (this.sortDirty = !0), this.emit("childAdded", i, this, t), i.emit("added", this), i;
  },
  swapChildren(i, t) {
    if (i === t)
      return;
    const e = this.getChildIndex(i), s = this.getChildIndex(t);
    this.children[e] = t, this.children[s] = i;
    const r = this.renderGroup || this.parentRenderGroup;
    r && (r.structureDidChange = !0), this._didContainerChangeTick++;
  },
  removeFromParent() {
    this.parent?.removeChild(this);
  },
  reparentChild(...i) {
    return i.length === 1 ? this.reparentChildAt(i[0], this.children.length) : (i.forEach((t) => this.reparentChildAt(t, this.children.length)), i[0]);
  },
  reparentChildAt(i, t) {
    if (i.parent === this)
      return this.setChildIndex(i, t), i;
    const e = i.worldTransform.clone();
    i.removeFromParent(), this.addChildAt(i, t);
    const s = this.worldTransform.clone();
    return s.invert(), e.prepend(s), i.setFromMatrix(e), i;
  },
  replaceChild(i, t) {
    i.updateLocalTransform(), this.addChildAt(t, this.getChildIndex(i)), t.setFromMatrix(i.localTransform), t.updateLocalTransform(), this.removeChild(i);
  }
}, $u = {
  collectRenderables(i, t, e) {
    this.parentRenderLayer && this.parentRenderLayer !== e || this.globalDisplayStatus < 7 || !this.includeInBuild || (this.sortableChildren && this.sortChildren(), this.isSimple ? this.collectRenderablesSimple(i, t, e) : this.renderGroup ? t.renderPipes.renderGroup.addRenderGroup(this.renderGroup, i) : this.collectRenderablesWithEffects(i, t, e));
  },
  collectRenderablesSimple(i, t, e) {
    const s = this.children, r = s.length;
    for (let n = 0; n < r; n++)
      s[n].collectRenderables(i, t, e);
  },
  collectRenderablesWithEffects(i, t, e) {
    const { renderPipes: s } = t;
    for (let r = 0; r < this.effects.length; r++) {
      const n = this.effects[r];
      s[n.pipe].push(n, this, i);
    }
    this.collectRenderablesSimple(i, t, e);
    for (let r = this.effects.length - 1; r >= 0; r--) {
      const n = this.effects[r];
      s[n.pipe].pop(n, this, i);
    }
  }
};
class Xo {
  constructor() {
    this.pipe = "filter", this.priority = 1;
  }
  destroy() {
    for (let t = 0; t < this.filters.length; t++)
      this.filters[t].destroy();
    this.filters = null, this.filterArea = null;
  }
}
class Yu {
  constructor() {
    this._effectClasses = [], this._tests = [], this._initialized = !1;
  }
  init() {
    this._initialized || (this._initialized = !0, this._effectClasses.forEach((t) => {
      this.add({
        test: t.test,
        maskClass: t
      });
    }));
  }
  add(t) {
    this._tests.push(t);
  }
  getMaskEffect(t) {
    this._initialized || this.init();
    for (let e = 0; e < this._tests.length; e++) {
      const s = this._tests[e];
      if (s.test(t))
        return ie.get(s.maskClass, t);
    }
    return t;
  }
  returnMaskEffect(t) {
    ie.return(t);
  }
}
const _n = new Yu();
pt.handleByList(F.MaskEffect, _n._effectClasses);
const Xu = {
  _maskEffect: null,
  _maskOptions: {
    inverse: !1
  },
  _filterEffect: null,
  effects: [],
  _markStructureAsChanged() {
    const i = this.renderGroup || this.parentRenderGroup;
    i && (i.structureDidChange = !0);
  },
  addEffect(i) {
    this.effects.indexOf(i) === -1 && (this.effects.push(i), this.effects.sort((e, s) => e.priority - s.priority), this._markStructureAsChanged(), this._updateIsSimple());
  },
  removeEffect(i) {
    const t = this.effects.indexOf(i);
    t !== -1 && (this.effects.splice(t, 1), this._markStructureAsChanged(), this._updateIsSimple());
  },
  set mask(i) {
    const t = this._maskEffect;
    t?.mask !== i && (t && (this.removeEffect(t), _n.returnMaskEffect(t), this._maskEffect = null), i != null && (this._maskEffect = _n.getMaskEffect(i), this.addEffect(this._maskEffect)));
  },
  get mask() {
    return this._maskEffect?.mask;
  },
  setMask(i) {
    this._maskOptions = {
      ...this._maskOptions,
      ...i
    }, i.mask && (this.mask = i.mask), this._markStructureAsChanged();
  },
  set filters(i) {
    !Array.isArray(i) && i && (i = [i]);
    const t = this._filterEffect || (this._filterEffect = new Xo());
    i = i;
    const e = i?.length > 0, s = t.filters?.length > 0, r = e !== s;
    i = Array.isArray(i) ? i.slice(0) : i, t.filters = Object.freeze(i), r && (e ? this.addEffect(t) : (this.removeEffect(t), t.filters = i ?? null));
  },
  get filters() {
    return this._filterEffect?.filters;
  },
  set filterArea(i) {
    this._filterEffect || (this._filterEffect = new Xo()), this._filterEffect.filterArea = i;
  },
  get filterArea() {
    return this._filterEffect?.filterArea;
  }
}, ju = {
  label: null,
  get name() {
    return W(Z, "Container.name property has been removed, use Container.label instead"), this.label;
  },
  set name(i) {
    W(Z, "Container.name property has been removed, use Container.label instead"), this.label = i;
  },
  getChildByName(i, t = !1) {
    return this.getChildByLabel(i, t);
  },
  getChildByLabel(i, t = !1) {
    const e = this.children;
    for (let s = 0; s < e.length; s++) {
      const r = e[s];
      if (r.label === i || i instanceof RegExp && i.test(r.label))
        return r;
    }
    if (t)
      for (let s = 0; s < e.length; s++) {
        const n = e[s].getChildByLabel(i, !0);
        if (n)
          return n;
      }
    return null;
  },
  getChildrenByLabel(i, t = !1, e = []) {
    const s = this.children;
    for (let r = 0; r < s.length; r++) {
      const n = s[r];
      (n.label === i || i instanceof RegExp && i.test(n.label)) && e.push(n);
    }
    if (t)
      for (let r = 0; r < s.length; r++)
        s[r].getChildrenByLabel(i, !0, e);
    return e;
  }
}, It = ie.getPool(z), Ae = ie.getPool(ae), qu = new z(), Ku = {
  getFastGlobalBounds(i, t) {
    t || (t = new ae()), t.clear(), this._getGlobalBoundsRecursive(!!i, t, this.parentRenderLayer), t.isValid || t.set(0, 0, 0, 0);
    const e = this.renderGroup || this.parentRenderGroup;
    return t.applyMatrix(e.worldTransform), t;
  },
  _getGlobalBoundsRecursive(i, t, e) {
    let s = t;
    if (i && this.parentRenderLayer && this.parentRenderLayer !== e || this.localDisplayStatus !== 7 || !this.measurable)
      return;
    const r = !!this.effects.length;
    if ((this.renderGroup || r) && (s = Ae.get().clear()), this.boundsArea)
      t.addRect(this.boundsArea, this.worldTransform);
    else {
      if (this.renderPipeId) {
        const o = this.bounds;
        s.addFrame(
          o.minX,
          o.minY,
          o.maxX,
          o.maxY,
          this.groupTransform
        );
      }
      const n = this.children;
      for (let o = 0; o < n.length; o++)
        n[o]._getGlobalBoundsRecursive(i, s, e);
    }
    if (r) {
      let n = !1;
      const o = this.renderGroup || this.parentRenderGroup;
      for (let a = 0; a < this.effects.length; a++)
        this.effects[a].addBounds && (n || (n = !0, s.applyMatrix(o.worldTransform)), this.effects[a].addBounds(s, !0));
      n && s.applyMatrix(o.worldTransform.copyTo(qu).invert()), t.addBounds(s), Ae.return(s);
    } else this.renderGroup && (t.addBounds(s, this.relativeGroupTransform), Ae.return(s));
  }
};
function Bh(i, t, e) {
  e.clear();
  let s, r;
  return i.parent ? t ? s = i.parent.worldTransform : (r = It.get().identity(), s = Zn(i, r)) : s = z.IDENTITY, Fh(i, e, s, t), r && It.return(r), e.isValid || e.set(0, 0, 0, 0), e;
}
function Fh(i, t, e, s) {
  if (!i.visible || !i.measurable)
    return;
  let r;
  s ? r = i.worldTransform : (i.updateLocalTransform(), r = It.get(), r.appendFrom(i.localTransform, e));
  const n = t, o = !!i.effects.length;
  if (o && (t = Ae.get().clear()), i.boundsArea)
    t.addRect(i.boundsArea, r);
  else {
    const a = i.bounds;
    a && !a.isEmpty() && (t.matrix = r, t.addBounds(a));
    for (let h = 0; h < i.children.length; h++)
      Fh(i.children[h], t, r, s);
  }
  if (o) {
    for (let a = 0; a < i.effects.length; a++)
      i.effects[a].addBounds?.(t);
    n.addBounds(t, z.IDENTITY), Ae.return(t);
  }
  s || It.return(r);
}
function Zn(i, t) {
  const e = i.parent;
  return e && (Zn(e, t), e.updateLocalTransform(), t.append(e.localTransform)), t;
}
function Oh(i, t) {
  if (i === 16777215 || !t)
    return t;
  if (t === 16777215 || !i)
    return i;
  const e = i >> 16 & 255, s = i >> 8 & 255, r = i & 255, n = t >> 16 & 255, o = t >> 8 & 255, a = t & 255, h = e * n / 255 | 0, l = s * o / 255 | 0, c = r * a / 255 | 0;
  return (h << 16) + (l << 8) + c;
}
const jo = 16777215;
function qo(i, t) {
  return i === jo ? t : t === jo ? i : Oh(i, t);
}
function Ni(i) {
  return ((i & 255) << 16) + (i & 65280) + (i >> 16 & 255);
}
const Zu = {
  getGlobalAlpha(i) {
    if (i)
      return this.renderGroup ? this.renderGroup.worldAlpha : this.parentRenderGroup ? this.parentRenderGroup.worldAlpha * this.alpha : this.alpha;
    let t = this.alpha, e = this.parent;
    for (; e; )
      t *= e.alpha, e = e.parent;
    return t;
  },
  getGlobalTransform(i = new z(), t) {
    if (t)
      return i.copyFrom(this.worldTransform);
    this.updateLocalTransform();
    const e = Zn(this, It.get().identity());
    return i.appendFrom(this.localTransform, e), It.return(e), i;
  },
  getGlobalTint(i) {
    if (i)
      return this.renderGroup ? Ni(this.renderGroup.worldColor) : this.parentRenderGroup ? Ni(
        qo(this.localColor, this.parentRenderGroup.worldColor)
      ) : this.tint;
    let t = this.localColor, e = this.parent;
    for (; e; )
      t = qo(t, e.localColor), e = e.parent;
    return Ni(t);
  }
};
function Lh(i, t, e) {
  return t.clear(), e || (e = z.IDENTITY), Dh(i, t, e, i, !0), t.isValid || t.set(0, 0, 0, 0), t;
}
function Dh(i, t, e, s, r) {
  let n;
  if (r)
    n = It.get(), n = e.copyTo(n);
  else {
    if (!i.visible || !i.measurable)
      return;
    i.updateLocalTransform();
    const h = i.localTransform;
    n = It.get(), n.appendFrom(h, e);
  }
  const o = t, a = !!i.effects.length;
  if (a && (t = Ae.get().clear()), i.boundsArea)
    t.addRect(i.boundsArea, n);
  else {
    i.renderPipeId && (t.matrix = n, t.addBounds(i.bounds));
    const h = i.children;
    for (let l = 0; l < h.length; l++)
      Dh(h[l], t, n, s, !1);
  }
  if (a) {
    for (let h = 0; h < i.effects.length; h++)
      i.effects[h].addLocalBounds?.(t, s);
    o.addBounds(t, z.IDENTITY), Ae.return(t);
  }
  It.return(n);
}
function zh(i, t) {
  const e = i.children;
  for (let s = 0; s < e.length; s++) {
    const r = e[s], n = r.uid, o = (r._didViewChangeTick & 65535) << 16 | r._didContainerChangeTick & 65535, a = t.index;
    (t.data[a] !== n || t.data[a + 1] !== o) && (t.data[t.index] = n, t.data[t.index + 1] = o, t.didChange = !0), t.index = a + 2, r.children.length && zh(r, t);
  }
  return t.didChange;
}
const Qu = new z(), Ju = {
  _localBoundsCacheId: -1,
  _localBoundsCacheData: null,
  _setWidth(i, t) {
    const e = Math.sign(this.scale.x) || 1;
    t !== 0 ? this.scale.x = i / t * e : this.scale.x = e;
  },
  _setHeight(i, t) {
    const e = Math.sign(this.scale.y) || 1;
    t !== 0 ? this.scale.y = i / t * e : this.scale.y = e;
  },
  getLocalBounds() {
    this._localBoundsCacheData || (this._localBoundsCacheData = {
      data: [],
      index: 1,
      didChange: !1,
      localBounds: new ae()
    });
    const i = this._localBoundsCacheData;
    return i.index = 1, i.didChange = !1, i.data[0] !== this._didViewChangeTick && (i.didChange = !0, i.data[0] = this._didViewChangeTick), zh(this, i), i.didChange && Lh(this, i.localBounds, Qu), i.localBounds;
  },
  getBounds(i, t) {
    return Bh(this, i, t || new ae());
  }
}, td = {
  _onRender: null,
  set onRender(i) {
    const t = this.renderGroup || this.parentRenderGroup;
    if (!i) {
      this._onRender && t?.removeOnRender(this), this._onRender = null;
      return;
    }
    this._onRender || t?.addOnRender(this), this._onRender = i;
  },
  get onRender() {
    return this._onRender;
  }
}, ed = {
  _zIndex: 0,
  sortDirty: !1,
  sortableChildren: !1,
  get zIndex() {
    return this._zIndex;
  },
  set zIndex(i) {
    this._zIndex !== i && (this._zIndex = i, this.depthOfChildModified());
  },
  depthOfChildModified() {
    this.parent && (this.parent.sortableChildren = !0, this.parent.sortDirty = !0), this.parentRenderGroup && (this.parentRenderGroup.structureDidChange = !0);
  },
  sortChildren() {
    this.sortDirty && (this.sortDirty = !1, this.children.sort(sd));
  }
};
function sd(i, t) {
  return i._zIndex - t._zIndex;
}
const id = {
  getGlobalPosition(i = new Tt(), t = !1) {
    return this.parent ? this.parent.toGlobal(this._position, i, t) : (i.x = this._position.x, i.y = this._position.y), i;
  },
  toGlobal(i, t, e = !1) {
    const s = this.getGlobalTransform(It.get(), e);
    return t = s.apply(i, t), It.return(s), t;
  },
  toLocal(i, t, e, s) {
    t && (i = t.toGlobal(i, e, s));
    const r = this.getGlobalTransform(It.get(), s);
    return e = r.applyInverse(i, e), It.return(r), e;
  }
};
class Gh {
  constructor() {
    this.uid = ot("instructionSet"), this.instructions = [], this.instructionSize = 0, this.renderables = [], this.gcTick = 0;
  }
  /** reset the instruction set so it can be reused set size back to 0 */
  reset() {
    this.instructionSize = 0;
  }
  /**
   * Destroy the instruction set, clearing the instructions and renderables.
   * @internal
   */
  destroy() {
    this.instructions.length = 0, this.renderables.length = 0, this.renderPipes = null, this.gcTick = 0;
  }
  /**
   * Add an instruction to the set
   * @param instruction - add an instruction to the set
   */
  add(t) {
    this.instructions[this.instructionSize++] = t;
  }
  /**
   * Log the instructions to the console (for debugging)
   * @internal
   */
  log() {
    this.instructions.length = this.instructionSize, console.table(this.instructions, ["type", "action"]);
  }
}
let rd = 0;
class nd {
  /**
   * @param textureOptions - options that will be passed to BaseRenderTexture constructor
   * @param {SCALE_MODE} [textureOptions.scaleMode] - See {@link SCALE_MODE} for possible values.
   */
  constructor(t) {
    this._poolKeyHash = /* @__PURE__ */ Object.create(null), this._texturePool = {}, this.textureOptions = t || {}, this.enableFullScreen = !1, this.textureStyle = new Ts(this.textureOptions);
  }
  /**
   * Creates texture with params that were specified in pool constructor.
   * @param pixelWidth - Width of texture in pixels.
   * @param pixelHeight - Height of texture in pixels.
   * @param antialias
   */
  createTexture(t, e, s) {
    const r = new he({
      ...this.textureOptions,
      width: t,
      height: e,
      resolution: 1,
      antialias: s,
      autoGarbageCollect: !1
    });
    return new O({
      source: r,
      label: `texturePool_${rd++}`
    });
  }
  /**
   * Gets a Power-of-Two render texture or fullScreen texture
   * @param frameWidth - The minimum width of the render texture.
   * @param frameHeight - The minimum height of the render texture.
   * @param resolution - The resolution of the render texture.
   * @param antialias
   * @returns The new render texture.
   */
  getOptimalTexture(t, e, s = 1, r) {
    let n = Math.ceil(t * s - 1e-6), o = Math.ceil(e * s - 1e-6);
    n = Ss(n), o = Ss(o);
    const a = (n << 17) + (o << 1) + (r ? 1 : 0);
    this._texturePool[a] || (this._texturePool[a] = []);
    let h = this._texturePool[a].pop();
    return h || (h = this.createTexture(n, o, r)), h.source._resolution = s, h.source.width = n / s, h.source.height = o / s, h.source.pixelWidth = n, h.source.pixelHeight = o, h.frame.x = 0, h.frame.y = 0, h.frame.width = t, h.frame.height = e, h.updateUvs(), this._poolKeyHash[h.uid] = a, h;
  }
  /**
   * Gets extra texture of the same size as input renderTexture
   * @param texture - The texture to check what size it is.
   * @param antialias - Whether to use antialias.
   * @returns A texture that is a power of two
   */
  getSameSizeTexture(t, e = !1) {
    const s = t.source;
    return this.getOptimalTexture(t.width, t.height, s._resolution, e);
  }
  /**
   * Place a render texture back into the pool. Optionally reset the style of the texture to the default texture style.
   * useful if you modified the style of the texture after getting it from the pool.
   * @param renderTexture - The renderTexture to free
   * @param resetStyle - Whether to reset the style of the texture to the default texture style
   */
  returnTexture(t, e = !1) {
    const s = this._poolKeyHash[t.uid];
    e && (t.source.style = this.textureStyle), this._texturePool[s].push(t);
  }
  /**
   * Clears the pool.
   * @param destroyTextures - Destroy all stored textures.
   */
  clear(t) {
    if (t = t !== !1, t)
      for (const e in this._texturePool) {
        const s = this._texturePool[e];
        if (s)
          for (let r = 0; r < s.length; r++)
            s[r].destroy(!0);
      }
    this._texturePool = {};
  }
}
const Uh = new nd();
vi.register(Uh);
class od {
  constructor() {
    this.renderPipeId = "renderGroup", this.root = null, this.canBundle = !1, this.renderGroupParent = null, this.renderGroupChildren = [], this.worldTransform = new z(), this.worldColorAlpha = 4294967295, this.worldColor = 16777215, this.worldAlpha = 1, this.childrenToUpdate = /* @__PURE__ */ Object.create(null), this.updateTick = 0, this.gcTick = 0, this.childrenRenderablesToUpdate = { list: [], index: 0 }, this.structureDidChange = !0, this.instructionSet = new Gh(), this._onRenderContainers = [], this.textureNeedsUpdate = !0, this.isCachedAsTexture = !1, this._matrixDirty = 7;
  }
  init(t) {
    this.root = t, t._onRender && this.addOnRender(t), t.didChange = !0;
    const e = t.children;
    for (let s = 0; s < e.length; s++) {
      const r = e[s];
      r._updateFlags = 15, this.addChild(r);
    }
  }
  enableCacheAsTexture(t = {}) {
    this.textureOptions = t, this.isCachedAsTexture = !0, this.textureNeedsUpdate = !0;
  }
  disableCacheAsTexture() {
    this.isCachedAsTexture = !1, this.texture && (Uh.returnTexture(this.texture, !0), this.texture = null);
  }
  updateCacheTexture() {
    this.textureNeedsUpdate = !0;
    const t = this._parentCacheAsTextureRenderGroup;
    t && !t.textureNeedsUpdate && t.updateCacheTexture();
  }
  reset() {
    this.renderGroupChildren.length = 0;
    for (const t in this.childrenToUpdate) {
      const e = this.childrenToUpdate[t];
      e.list.fill(null), e.index = 0;
    }
    this.childrenRenderablesToUpdate.index = 0, this.childrenRenderablesToUpdate.list.fill(null), this.root = null, this.updateTick = 0, this.structureDidChange = !0, this._onRenderContainers.length = 0, this.renderGroupParent = null, this.disableCacheAsTexture();
  }
  get localTransform() {
    return this.root.localTransform;
  }
  addRenderGroupChild(t) {
    t.renderGroupParent && t.renderGroupParent._removeRenderGroupChild(t), t.renderGroupParent = this, this.renderGroupChildren.push(t);
  }
  _removeRenderGroupChild(t) {
    const e = this.renderGroupChildren.indexOf(t);
    e > -1 && this.renderGroupChildren.splice(e, 1), t.renderGroupParent = null;
  }
  addChild(t) {
    if (this.structureDidChange = !0, t.parentRenderGroup = this, t.updateTick = -1, t.parent === this.root ? t.relativeRenderGroupDepth = 1 : t.relativeRenderGroupDepth = t.parent.relativeRenderGroupDepth + 1, t.didChange = !0, this.onChildUpdate(t), t.renderGroup) {
      this.addRenderGroupChild(t.renderGroup);
      return;
    }
    t._onRender && this.addOnRender(t);
    const e = t.children;
    for (let s = 0; s < e.length; s++)
      this.addChild(e[s]);
  }
  removeChild(t) {
    if (this.structureDidChange = !0, t._onRender && (t.renderGroup || this.removeOnRender(t)), t.parentRenderGroup = null, t.renderGroup) {
      this._removeRenderGroupChild(t.renderGroup);
      return;
    }
    const e = t.children;
    for (let s = 0; s < e.length; s++)
      this.removeChild(e[s]);
  }
  removeChildren(t) {
    for (let e = 0; e < t.length; e++)
      this.removeChild(t[e]);
  }
  onChildUpdate(t) {
    let e = this.childrenToUpdate[t.relativeRenderGroupDepth];
    e || (e = this.childrenToUpdate[t.relativeRenderGroupDepth] = {
      index: 0,
      list: []
    }), e.list[e.index++] = t;
  }
  updateRenderable(t) {
    t.globalDisplayStatus < 7 || (this.instructionSet.renderPipes[t.renderPipeId].updateRenderable(t), t.didViewUpdate = !1);
  }
  onChildViewUpdate(t) {
    this.childrenRenderablesToUpdate.list[this.childrenRenderablesToUpdate.index++] = t;
  }
  get isRenderable() {
    return this.root.localDisplayStatus === 7 && this.worldAlpha > 0;
  }
  /**
   * adding a container to the onRender list will make sure the user function
   * passed in to the user defined 'onRender` callBack
   * @param container - the container to add to the onRender list
   */
  addOnRender(t) {
    this._onRenderContainers.push(t);
  }
  removeOnRender(t) {
    this._onRenderContainers.splice(this._onRenderContainers.indexOf(t), 1);
  }
  runOnRender(t) {
    for (let e = 0; e < this._onRenderContainers.length; e++)
      this._onRenderContainers[e]._onRender(t);
  }
  destroy() {
    this.disableCacheAsTexture(), this.renderGroupParent = null, this.root = null, this.childrenRenderablesToUpdate = null, this.childrenToUpdate = null, this.renderGroupChildren = null, this._onRenderContainers = null, this.instructionSet = null;
  }
  getChildren(t = []) {
    const e = this.root.children;
    for (let s = 0; s < e.length; s++)
      this._getChildren(e[s], t);
    return t;
  }
  _getChildren(t, e = []) {
    if (e.push(t), t.renderGroup)
      return e;
    const s = t.children;
    for (let r = 0; r < s.length; r++)
      this._getChildren(s[r], e);
    return e;
  }
  invalidateMatrices() {
    this._matrixDirty = 7;
  }
  /**
   * Returns the inverse of the world transform matrix.
   * @returns {Matrix} The inverse of the world transform matrix.
   */
  get inverseWorldTransform() {
    return (this._matrixDirty & 1) === 0 ? this._inverseWorldTransform : (this._matrixDirty &= -2, this._inverseWorldTransform || (this._inverseWorldTransform = new z()), this._inverseWorldTransform.copyFrom(this.worldTransform).invert());
  }
  /**
   * Returns the inverse of the texture offset transform matrix.
   * @returns {Matrix} The inverse of the texture offset transform matrix.
   */
  get textureOffsetInverseTransform() {
    return (this._matrixDirty & 2) === 0 ? this._textureOffsetInverseTransform : (this._matrixDirty &= -3, this._textureOffsetInverseTransform || (this._textureOffsetInverseTransform = new z()), this._textureOffsetInverseTransform.copyFrom(this.inverseWorldTransform).translate(
      -this._textureBounds.x,
      -this._textureBounds.y
    ));
  }
  /**
   * Returns the inverse of the parent texture transform matrix.
   * This is used to properly transform coordinates when rendering into cached textures.
   * @returns {Matrix} The inverse of the parent texture transform matrix.
   */
  get inverseParentTextureTransform() {
    if ((this._matrixDirty & 4) === 0)
      return this._inverseParentTextureTransform;
    this._matrixDirty &= -5;
    const t = this._parentCacheAsTextureRenderGroup;
    return t ? (this._inverseParentTextureTransform || (this._inverseParentTextureTransform = new z()), this._inverseParentTextureTransform.copyFrom(this.worldTransform).prepend(t.inverseWorldTransform).translate(
      -t._textureBounds.x,
      -t._textureBounds.y
    )) : this.worldTransform;
  }
  /**
   * Returns a matrix that transforms coordinates to the correct coordinate space of the texture being rendered to.
   * This is the texture offset inverse transform of the closest parent RenderGroup that is cached as a texture.
   * @returns {Matrix | null} The transform matrix for the cached texture coordinate space,
   * or null if no parent is cached as texture.
   */
  get cacheToLocalTransform() {
    return this.isCachedAsTexture ? this.textureOffsetInverseTransform : this._parentCacheAsTextureRenderGroup ? this._parentCacheAsTextureRenderGroup.textureOffsetInverseTransform : null;
  }
}
function ad(i, t, e = {}) {
  for (const s in t)
    !e[s] && t[s] !== void 0 && (i[s] = t[s]);
}
const Ir = new et(null), ki = new et(null), Rr = new et(null, 1, 1), Ei = new et(null), Ko = 1, hd = 2, Br = 4;
class _t extends Pt {
  constructor(t = {}) {
    super(), this.uid = ot("renderable"), this._updateFlags = 15, this.renderGroup = null, this.parentRenderGroup = null, this.parentRenderGroupIndex = 0, this.didChange = !1, this.didViewUpdate = !1, this.relativeRenderGroupDepth = 0, this.children = [], this.parent = null, this.includeInBuild = !0, this.measurable = !0, this.isSimple = !0, this.parentRenderLayer = null, this.updateTick = -1, this.localTransform = new z(), this.relativeGroupTransform = new z(), this.groupTransform = this.relativeGroupTransform, this.destroyed = !1, this._position = new et(this, 0, 0), this._scale = Rr, this._pivot = ki, this._origin = Ei, this._skew = Ir, this._cx = 1, this._sx = 0, this._cy = 0, this._sy = 1, this._rotation = 0, this.localColor = 16777215, this.localAlpha = 1, this.groupAlpha = 1, this.groupColor = 16777215, this.groupColorAlpha = 4294967295, this.localBlendMode = "inherit", this.groupBlendMode = "normal", this.localDisplayStatus = 7, this.globalDisplayStatus = 7, this._didContainerChangeTick = 0, this._didViewChangeTick = 0, this._didLocalTransformChangeId = -1, this.effects = [], ad(this, t, {
      children: !0,
      parent: !0,
      effects: !0
    }), t.children?.forEach((e) => this.addChild(e)), t.parent?.addChild(this);
  }
  /**
   * Mixes all enumerable properties and methods from a source object to Container.
   * @param source - The source of properties and methods to mix in.
   * @deprecated since 8.8.0
   */
  static mixin(t) {
    W("8.8.0", "Container.mixin is deprecated, please use extensions.mixin instead."), pt.mixin(_t, t);
  }
  // = 'default';
  /**
   * We now use the _didContainerChangeTick and _didViewChangeTick to track changes
   * @deprecated since 8.2.6
   * @ignore
   */
  set _didChangeId(t) {
    this._didViewChangeTick = t >> 12 & 4095, this._didContainerChangeTick = t & 4095;
  }
  /** @ignore */
  get _didChangeId() {
    return this._didContainerChangeTick & 4095 | (this._didViewChangeTick & 4095) << 12;
  }
  /**
   * Adds one or more children to the container.
   * The children will be rendered as part of this container's display list.
   * @example
   * ```ts
   * // Add a single child
   * container.addChild(sprite);
   *
   * // Add multiple children
   * container.addChild(background, player, foreground);
   *
   * // Add with type checking
   * const sprite = container.addChild<Sprite>(new Sprite(texture));
   * sprite.tint = 'red';
   * ```
   * @param children - The Container(s) to add to the container
   * @returns The first child that was added
   * @see {@link Container#removeChild} For removing children
   * @see {@link Container#addChildAt} For adding at specific index
   */
  addChild(...t) {
    if (this.allowChildren || W(Z, "addChild: Only Containers will be allowed to add children in v8.0.0"), t.length > 1) {
      for (let r = 0; r < t.length; r++)
        this.addChild(t[r]);
      return t[0];
    }
    const e = t[0], s = this.renderGroup || this.parentRenderGroup;
    return e.parent === this ? (this.children.splice(this.children.indexOf(e), 1), this.children.push(e), s && (s.structureDidChange = !0), e) : (e.parent && e.parent.removeChild(e), this.children.push(e), this.sortableChildren && (this.sortDirty = !0), e.parent = this, e.didChange = !0, e._updateFlags = 15, s && s.addChild(e), this.emit("childAdded", e, this, this.children.length - 1), e.emit("added", this), this._didViewChangeTick++, e._zIndex !== 0 && e.depthOfChildModified(), e);
  }
  /**
   * Removes one or more children from the container.
   * When removing multiple children, events will be triggered for each child in sequence.
   * @example
   * ```ts
   * // Remove a single child
   * const removed = container.removeChild(sprite);
   *
   * // Remove multiple children
   * const bg = container.removeChild(background, player, userInterface);
   *
   * // Remove with type checking
   * const sprite = container.removeChild<Sprite>(childSprite);
   * sprite.texture = newTexture;
   * ```
   * @param children - The Container(s) to remove
   * @returns The first child that was removed
   * @see {@link Container#addChild} For adding children
   * @see {@link Container#removeChildren} For removing multiple children
   */
  removeChild(...t) {
    if (t.length > 1) {
      for (let r = 0; r < t.length; r++)
        this.removeChild(t[r]);
      return t[0];
    }
    const e = t[0], s = this.children.indexOf(e);
    return s > -1 && (this._didViewChangeTick++, this.children.splice(s, 1), this.renderGroup ? this.renderGroup.removeChild(e) : this.parentRenderGroup && this.parentRenderGroup.removeChild(e), e.parentRenderLayer && e.parentRenderLayer.detach(e), e.parent = null, this.emit("childRemoved", e, this, s), e.emit("removed", this)), e;
  }
  /** @ignore */
  _onUpdate(t) {
    t && t === this._skew && this._updateSkew(), this._didContainerChangeTick++, !this.didChange && (this.didChange = !0, this.parentRenderGroup && this.parentRenderGroup.onChildUpdate(this));
  }
  set isRenderGroup(t) {
    !!this.renderGroup !== t && (t ? this.enableRenderGroup() : this.disableRenderGroup());
  }
  /**
   * Returns true if this container is a render group.
   * This means that it will be rendered as a separate pass, with its own set of instructions
   * @advanced
   */
  get isRenderGroup() {
    return !!this.renderGroup;
  }
  /**
   * Calling this enables a render group for this container.
   * This means it will be rendered as a separate set of instructions.
   * The transform of the container will also be handled on the GPU rather than the CPU.
   * @advanced
   */
  enableRenderGroup() {
    if (this.renderGroup)
      return;
    const t = this.parentRenderGroup;
    t?.removeChild(this), this.renderGroup = ie.get(od, this), this.groupTransform = z.IDENTITY, t?.addChild(this), this._updateIsSimple();
  }
  /**
   * This will disable the render group for this container.
   * @advanced
   */
  disableRenderGroup() {
    if (!this.renderGroup)
      return;
    const t = this.parentRenderGroup;
    t?.removeChild(this), ie.return(this.renderGroup), this.renderGroup = null, this.groupTransform = this.relativeGroupTransform, t?.addChild(this), this._updateIsSimple();
  }
  /** @ignore */
  _updateIsSimple() {
    this.isSimple = !this.renderGroup && this.effects.length === 0;
  }
  /**
   * Current transform of the object based on world (parent) factors.
   *
   * This matrix represents the absolute transformation in the scene graph.
   * @example
   * ```ts
   * // Get world position
   * const worldPos = container.worldTransform;
   * console.log(`World position: (${worldPos.tx}, ${worldPos.ty})`);
   * ```
   * @readonly
   * @see {@link Container#localTransform} For local space transform
   */
  get worldTransform() {
    return this._worldTransform || (this._worldTransform = new z()), this.renderGroup ? this._worldTransform.copyFrom(this.renderGroup.worldTransform) : this.parentRenderGroup && this._worldTransform.appendFrom(this.relativeGroupTransform, this.parentRenderGroup.worldTransform), this._worldTransform;
  }
  /**
   * The position of the container on the x axis relative to the local coordinates of the parent.
   *
   * An alias to position.x
   * @example
   * ```ts
   * // Basic position
   * container.x = 100;
   * ```
   */
  get x() {
    return this._position.x;
  }
  set x(t) {
    this._position.x = t;
  }
  /**
   * The position of the container on the y axis relative to the local coordinates of the parent.
   *
   * An alias to position.y
   * @example
   * ```ts
   * // Basic position
   * container.y = 200;
   * ```
   */
  get y() {
    return this._position.y;
  }
  set y(t) {
    this._position.y = t;
  }
  /**
   * The coordinate of the object relative to the local coordinates of the parent.
   * @example
   * ```ts
   * // Basic position setting
   * container.position.set(100, 200);
   * container.position.set(100); // Sets both x and y to 100
   * // Using point data
   * container.position = { x: 50, y: 75 };
   * ```
   * @since 4.0.0
   */
  get position() {
    return this._position;
  }
  set position(t) {
    this._position.copyFrom(t);
  }
  /**
   * The rotation of the object in radians.
   *
   * > [!NOTE] 'rotation' and 'angle' have the same effect on a display object;
   * > rotation is in radians, angle is in degrees.
   * @example
   * ```ts
   * // Basic rotation
   * container.rotation = Math.PI / 4; // 45 degrees
   *
   * // Convert from degrees
   * const degrees = 45;
   * container.rotation = degrees * Math.PI / 180;
   *
   * // Rotate around center
   * container.pivot.set(container.width / 2, container.height / 2);
   * container.rotation = Math.PI; // 180 degrees
   *
   * // Rotate around center with origin
   * container.origin.set(container.width / 2, container.height / 2);
   * container.rotation = Math.PI; // 180 degrees
   * ```
   */
  get rotation() {
    return this._rotation;
  }
  set rotation(t) {
    this._rotation !== t && (this._rotation = t, this._onUpdate(this._skew));
  }
  /**
   * The angle of the object in degrees.
   *
   * > [!NOTE] 'rotation' and 'angle' have the same effect on a display object;
   * > rotation is in radians, angle is in degrees.
   * @example
   * ```ts
   * // Basic angle rotation
   * sprite.angle = 45; // 45 degrees
   *
   * // Rotate around center
   * sprite.pivot.set(sprite.width / 2, sprite.height / 2);
   * sprite.angle = 180; // Half rotation
   *
   * // Rotate around center with origin
   * sprite.origin.set(sprite.width / 2, sprite.height / 2);
   * sprite.angle = 180; // Half rotation
   *
   * // Reset rotation
   * sprite.angle = 0;
   * ```
   */
  get angle() {
    return this.rotation * wu;
  }
  set angle(t) {
    this.rotation = t * vu;
  }
  /**
   * The center of rotation, scaling, and skewing for this display object in its local space.
   * The `position` is the projection of `pivot` in the parent's local space.
   *
   * By default, the pivot is the origin (0, 0).
   * @example
   * ```ts
   * // Rotate around center
   * container.pivot.set(container.width / 2, container.height / 2);
   * container.rotation = Math.PI; // Rotates around center
   * ```
   * @since 4.0.0
   */
  get pivot() {
    return this._pivot === ki && (this._pivot = new et(this, 0, 0)), this._pivot;
  }
  set pivot(t) {
    this._pivot === ki && (this._pivot = new et(this, 0, 0), this._origin !== Ei && Q("Setting both a pivot and origin on a Container is not recommended. This can lead to unexpected behavior if not handled carefully.")), typeof t == "number" ? this._pivot.set(t) : this._pivot.copyFrom(t);
  }
  /**
   * The skew factor for the object in radians. Skewing is a transformation that distorts
   * the object by rotating it differently at each point, creating a non-uniform shape.
   * @example
   * ```ts
   * // Basic skewing
   * container.skew.set(0.5, 0); // Skew horizontally
   * container.skew.set(0, 0.5); // Skew vertically
   *
   * // Skew with point data
   * container.skew = { x: 0.3, y: 0.3 }; // Diagonal skew
   *
   * // Reset skew
   * container.skew.set(0, 0);
   *
   * // Animate skew
   * app.ticker.add(() => {
   *     // Create wave effect
   *     container.skew.x = Math.sin(Date.now() / 1000) * 0.3;
   * });
   *
   * // Combine with rotation
   * container.rotation = Math.PI / 4; // 45 degrees
   * container.skew.set(0.2, 0.2); // Skew the rotated object
   * ```
   * @since 4.0.0
   * @type {ObservablePoint} Point-like object with x/y properties in radians
   * @default {x: 0, y: 0}
   */
  get skew() {
    return this._skew === Ir && (this._skew = new et(this, 0, 0)), this._skew;
  }
  set skew(t) {
    this._skew === Ir && (this._skew = new et(this, 0, 0)), this._skew.copyFrom(t);
  }
  /**
   * The scale factors of this object along the local coordinate axes.
   *
   * The default scale is (1, 1).
   * @example
   * ```ts
   * // Basic scaling
   * container.scale.set(2, 2); // Scales to double size
   * container.scale.set(2); // Scales uniformly to double size
   * container.scale = 2; // Scales uniformly to double size
   * // Scale to a specific width and height
   * container.setSize(200, 100); // Sets width to 200 and height to 100
   * ```
   * @since 4.0.0
   */
  get scale() {
    return this._scale === Rr && (this._scale = new et(this, 1, 1)), this._scale;
  }
  set scale(t) {
    this._scale === Rr && (this._scale = new et(this, 0, 0)), typeof t == "string" && (t = parseFloat(t)), typeof t == "number" ? this._scale.set(t) : this._scale.copyFrom(t);
  }
  /**
   * @experimental
   * The origin point around which the container rotates and scales without affecting its position.
   * Unlike pivot, changing the origin will not move the container's position.
   * @example
   * ```ts
   * // Rotate around center point
   * container.origin.set(container.width / 2, container.height / 2);
   * container.rotation = Math.PI; // Rotates around center
   *
   * // Reset origin
   * container.origin.set(0, 0);
   * ```
   */
  get origin() {
    return this._origin === Ei && (this._origin = new et(this, 0, 0)), this._origin;
  }
  set origin(t) {
    this._origin === Ei && (this._origin = new et(this, 0, 0), this._pivot !== ki && Q("Setting both a pivot and origin on a Container is not recommended. This can lead to unexpected behavior if not handled carefully.")), typeof t == "number" ? this._origin.set(t) : this._origin.copyFrom(t);
  }
  /**
   * The width of the Container, setting this will actually modify the scale to achieve the value set.
   * > [!NOTE] Changing the width will adjust the scale.x property of the container while maintaining its aspect ratio.
   * > [!NOTE] If you want to set both width and height at the same time, use {@link Container#setSize}
   * as it is more optimized by not recalculating the local bounds twice.
   * @example
   * ```ts
   * // Basic width setting
   * container.width = 100;
   * // Optimized width setting
   * container.setSize(100, 100);
   * ```
   */
  get width() {
    return Math.abs(this.scale.x * this.getLocalBounds().width);
  }
  set width(t) {
    const e = this.getLocalBounds().width;
    this._setWidth(t, e);
  }
  /**
   * The height of the Container,
   * > [!NOTE] Changing the height will adjust the scale.y property of the container while maintaining its aspect ratio.
   * > [!NOTE] If you want to set both width and height at the same time, use {@link Container#setSize}
   * as it is more optimized by not recalculating the local bounds twice.
   * @example
   * ```ts
   * // Basic height setting
   * container.height = 200;
   * // Optimized height setting
   * container.setSize(100, 200);
   * ```
   */
  get height() {
    return Math.abs(this.scale.y * this.getLocalBounds().height);
  }
  set height(t) {
    const e = this.getLocalBounds().height;
    this._setHeight(t, e);
  }
  /**
   * Retrieves the size of the container as a [Size]{@link Size} object.
   *
   * This is faster than get the width and height separately.
   * @example
   * ```ts
   * // Basic size retrieval
   * const size = container.getSize();
   * console.log(`Size: ${size.width}x${size.height}`);
   *
   * // Reuse existing size object
   * const reuseSize = { width: 0, height: 0 };
   * container.getSize(reuseSize);
   * ```
   * @param out - Optional object to store the size in.
   * @returns The size of the container.
   */
  getSize(t) {
    t || (t = {});
    const e = this.getLocalBounds();
    return t.width = Math.abs(this.scale.x * e.width), t.height = Math.abs(this.scale.y * e.height), t;
  }
  /**
   * Sets the size of the container to the specified width and height.
   * This is more efficient than setting width and height separately as it only recalculates bounds once.
   * @example
   * ```ts
   * // Basic size setting
   * container.setSize(100, 200);
   *
   * // Set uniform size
   * container.setSize(100); // Sets both width and height to 100
   * ```
   * @param value - This can be either a number or a [Size]{@link Size} object.
   * @param height - The height to set. Defaults to the value of `width` if not provided.
   */
  setSize(t, e) {
    const s = this.getLocalBounds();
    typeof t == "object" ? (e = t.height ?? t.width, t = t.width) : e ?? (e = t), t !== void 0 && this._setWidth(t, s.width), e !== void 0 && this._setHeight(e, s.height);
  }
  /** Called when the skew or the rotation changes. */
  _updateSkew() {
    const t = this._rotation, e = this._skew;
    this._cx = Math.cos(t + e._y), this._sx = Math.sin(t + e._y), this._cy = -Math.sin(t - e._x), this._sy = Math.cos(t - e._x);
  }
  /**
   * Updates the transform properties of the container.
   * Allows partial updates of transform properties for optimized manipulation.
   * @example
   * ```ts
   * // Basic transform update
   * container.updateTransform({
   *     x: 100,
   *     y: 200,
   *     rotation: Math.PI / 4
   * });
   *
   * // Scale and rotate around center
   * sprite.updateTransform({
   *     pivotX: sprite.width / 2,
   *     pivotY: sprite.height / 2,
   *     scaleX: 2,
   *     scaleY: 2,
   *     rotation: Math.PI
   * });
   *
   * // Update position only
   * button.updateTransform({
   *     x: button.x + 10, // Move right
   *     y: button.y      // Keep same y
   * });
   * ```
   * @param opts - Transform options to update
   * @param opts.x - The x position
   * @param opts.y - The y position
   * @param opts.scaleX - The x-axis scale factor
   * @param opts.scaleY - The y-axis scale factor
   * @param opts.rotation - The rotation in radians
   * @param opts.skewX - The x-axis skew factor
   * @param opts.skewY - The y-axis skew factor
   * @param opts.pivotX - The x-axis pivot point
   * @param opts.pivotY - The y-axis pivot point
   * @returns This container, for chaining
   * @see {@link Container#setFromMatrix} For matrix-based transforms
   * @see {@link Container#position} For direct position access
   */
  updateTransform(t) {
    return this.position.set(
      typeof t.x == "number" ? t.x : this.position.x,
      typeof t.y == "number" ? t.y : this.position.y
    ), this.scale.set(
      typeof t.scaleX == "number" ? t.scaleX || 1 : this.scale.x,
      typeof t.scaleY == "number" ? t.scaleY || 1 : this.scale.y
    ), this.rotation = typeof t.rotation == "number" ? t.rotation : this.rotation, this.skew.set(
      typeof t.skewX == "number" ? t.skewX : this.skew.x,
      typeof t.skewY == "number" ? t.skewY : this.skew.y
    ), this.pivot.set(
      typeof t.pivotX == "number" ? t.pivotX : this.pivot.x,
      typeof t.pivotY == "number" ? t.pivotY : this.pivot.y
    ), this.origin.set(
      typeof t.originX == "number" ? t.originX : this.origin.x,
      typeof t.originY == "number" ? t.originY : this.origin.y
    ), this;
  }
  /**
   * Updates the local transform properties by decomposing the given matrix.
   * Extracts position, scale, rotation, and skew from a transformation matrix.
   * @example
   * ```ts
   * // Basic matrix transform
   * const matrix = new Matrix()
   *     .translate(100, 100)
   *     .rotate(Math.PI / 4)
   *     .scale(2, 2);
   *
   * container.setFromMatrix(matrix);
   *
   * // Copy transform from another container
   * const source = new Container();
   * source.position.set(100, 100);
   * source.rotation = Math.PI / 2;
   *
   * target.setFromMatrix(source.localTransform);
   *
   * // Reset transform
   * container.setFromMatrix(Matrix.IDENTITY);
   * ```
   * @param matrix - The matrix to use for updating the transform
   * @see {@link Container#updateTransform} For property-based updates
   * @see {@link Matrix#decompose} For matrix decomposition details
   */
  setFromMatrix(t) {
    t.decompose(this);
  }
  /** Updates the local transform. */
  updateLocalTransform() {
    const t = this._didContainerChangeTick;
    if (this._didLocalTransformChangeId === t)
      return;
    this._didLocalTransformChangeId = t;
    const e = this.localTransform, s = this._scale, r = this._pivot, n = this._origin, o = this._position, a = s._x, h = s._y, l = r._x, c = r._y, u = -n._x, f = -n._y;
    e.a = this._cx * a, e.b = this._sx * a, e.c = this._cy * h, e.d = this._sy * h, e.tx = o._x - (l * e.a + c * e.c) + (u * e.a + f * e.c) - u, e.ty = o._y - (l * e.b + c * e.d) + (u * e.b + f * e.d) - f;
  }
  // / ///// color related stuff
  set alpha(t) {
    t !== this.localAlpha && (this.localAlpha = t, this._updateFlags |= Ko, this._onUpdate());
  }
  /**
   * The opacity of the object relative to its parent's opacity.
   * Value ranges from 0 (fully transparent) to 1 (fully opaque).
   * @example
   * ```ts
   * // Basic transparency
   * sprite.alpha = 0.5; // 50% opacity
   *
   * // Inherited opacity
   * container.alpha = 0.5;
   * const child = new Sprite(texture);
   * child.alpha = 0.5;
   * container.addChild(child);
   * // child's effective opacity is 0.25 (0.5 * 0.5)
   * ```
   * @default 1
   * @see {@link Container#visible} For toggling visibility
   * @see {@link Container#renderable} For render control
   */
  get alpha() {
    return this.localAlpha;
  }
  set tint(t) {
    const s = ft.shared.setValue(t ?? 16777215).toBgrNumber();
    s !== this.localColor && (this.localColor = s, this._updateFlags |= Ko, this._onUpdate());
  }
  /**
   * The tint applied to the sprite.
   *
   * This can be any valid {@link ColorSource}.
   * @example
   * ```ts
   * // Basic color tinting
   * container.tint = 0xff0000; // Red tint
   * container.tint = 'red';    // Same as above
   * container.tint = '#00ff00'; // Green
   * container.tint = 'rgb(0,0,255)'; // Blue
   *
   * // Remove tint
   * container.tint = 0xffffff; // White = no tint
   * container.tint = null;     // Also removes tint
   * ```
   * @default 0xFFFFFF
   * @see {@link Container#alpha} For transparency
   * @see {@link Container#visible} For visibility control
   */
  get tint() {
    return Ni(this.localColor);
  }
  // / //////////////// blend related stuff
  set blendMode(t) {
    this.localBlendMode !== t && (this.parentRenderGroup && (this.parentRenderGroup.structureDidChange = !0), this._updateFlags |= hd, this.localBlendMode = t, this._onUpdate());
  }
  /**
   * The blend mode to be applied to the sprite. Controls how pixels are blended when rendering.
   *
   * Setting to 'normal' will reset to default blending.
   * > [!NOTE] More blend modes are available after importing the `pixi.js/advanced-blend-modes` sub-export.
   * @example
   * ```ts
   * // Basic blend modes
   * sprite.blendMode = 'add';        // Additive blending
   * sprite.blendMode = 'multiply';   // Multiply colors
   * sprite.blendMode = 'screen';     // Screen blend
   *
   * // Reset blend mode
   * sprite.blendMode = 'normal';     // Normal blending
   * ```
   * @default 'normal'
   * @see {@link Container#alpha} For transparency
   * @see {@link Container#tint} For color adjustments
   */
  get blendMode() {
    return this.localBlendMode;
  }
  // / ///////// VISIBILITY / RENDERABLE /////////////////
  /**
   * The visibility of the object. If false the object will not be drawn,
   * and the transform will not be updated.
   * @example
   * ```ts
   * // Basic visibility toggle
   * sprite.visible = false; // Hide sprite
   * sprite.visible = true;  // Show sprite
   * ```
   * @default true
   * @see {@link Container#renderable} For render-only control
   * @see {@link Container#alpha} For transparency
   */
  get visible() {
    return !!(this.localDisplayStatus & 2);
  }
  set visible(t) {
    const e = t ? 2 : 0;
    (this.localDisplayStatus & 2) !== e && (this.parentRenderGroup && (this.parentRenderGroup.structureDidChange = !0), this._updateFlags |= Br, this.localDisplayStatus ^= 2, this._onUpdate());
  }
  /** @ignore */
  get culled() {
    return !(this.localDisplayStatus & 4);
  }
  /** @ignore */
  set culled(t) {
    const e = t ? 0 : 4;
    (this.localDisplayStatus & 4) !== e && (this.parentRenderGroup && (this.parentRenderGroup.structureDidChange = !0), this._updateFlags |= Br, this.localDisplayStatus ^= 4, this._onUpdate());
  }
  /**
   * Controls whether this object can be rendered. If false the object will not be drawn,
   * but the transform will still be updated. This is different from visible, which skips
   * transform updates.
   * @example
   * ```ts
   * // Basic render control
   * sprite.renderable = false; // Skip rendering
   * sprite.renderable = true;  // Enable rendering
   * ```
   * @default true
   * @see {@link Container#visible} For skipping transform updates
   * @see {@link Container#alpha} For transparency
   */
  get renderable() {
    return !!(this.localDisplayStatus & 1);
  }
  set renderable(t) {
    const e = t ? 1 : 0;
    (this.localDisplayStatus & 1) !== e && (this._updateFlags |= Br, this.localDisplayStatus ^= 1, this.parentRenderGroup && (this.parentRenderGroup.structureDidChange = !0), this._onUpdate());
  }
  /**
   * Whether or not the object should be rendered.
   * @advanced
   */
  get isRenderable() {
    return this.localDisplayStatus === 7 && this.groupAlpha > 0;
  }
  /**
   * Removes all internal references and listeners as well as removes children from the display list.
   * Do not use a Container after calling `destroy`.
   * @param options - Options parameter. A boolean will act as if all options
   *  have been set to that value
   * @example
   * ```ts
   * container.destroy();
   * container.destroy(true);
   * container.destroy({ children: true });
   * container.destroy({ children: true, texture: true, textureSource: true });
   * ```
   */
  destroy(t = !1) {
    if (this.destroyed)
      return;
    this.destroyed = !0;
    let e;
    if (this.children.length && (e = this.removeChildren(0, this.children.length)), this.removeFromParent(), this.parent = null, this._maskEffect = null, this._filterEffect = null, this.effects = null, this._position = null, this._scale = null, this._pivot = null, this._origin = null, this._skew = null, this.emit("destroyed", this), this.removeAllListeners(), (typeof t == "boolean" ? t : t?.children) && e)
      for (let r = 0; r < e.length; ++r)
        e[r].destroy(t);
    this.renderGroup?.destroy(), this.renderGroup = null;
  }
}
pt.mixin(
  _t,
  Hu,
  Ku,
  id,
  td,
  Ju,
  Xu,
  ju,
  ed,
  Gu,
  Vu,
  Zu,
  $u
);
class dr extends _t {
  // eslint-disable-next-line @typescript-eslint/no-useless-constructor
  constructor(t) {
    super(t), this.canBundle = !0, this.allowChildren = !1, this._roundPixels = 0, this._lastUsed = -1, this._gpuData = /* @__PURE__ */ Object.create(null), this._bounds = new ae(0, 1, 0, 0), this._boundsDirty = !0;
  }
  /**
   * The local bounds of the view in its own coordinate space.
   * Bounds are automatically updated when the view's content changes.
   * @example
   * ```ts
   * // Get bounds dimensions
   * const bounds = view.bounds;
   * console.log(`Width: ${bounds.maxX - bounds.minX}`);
   * console.log(`Height: ${bounds.maxY - bounds.minY}`);
   * ```
   * @returns The rectangular bounds of the view
   * @see {@link Bounds} For bounds operations
   */
  get bounds() {
    return this._boundsDirty ? (this.updateBounds(), this._boundsDirty = !1, this._bounds) : this._bounds;
  }
  /**
   * Whether or not to round the x/y position of the sprite.
   * @example
   * ```ts
   * // Enable pixel rounding for crisp rendering
   * view.roundPixels = true;
   * ```
   * @default false
   */
  get roundPixels() {
    return !!this._roundPixels;
  }
  set roundPixels(t) {
    this._roundPixels = t ? 1 : 0;
  }
  /**
   * Checks if the object contains the given point in local coordinates.
   * Uses the view's bounds for hit testing.
   * @example
   * ```ts
   * // Basic point check
   * const localPoint = { x: 50, y: 25 };
   * const contains = view.containsPoint(localPoint);
   * console.log('Point is inside:', contains);
   * ```
   * @param point - The point to check in local coordinates
   * @returns True if the point is within the view's bounds
   * @see {@link ViewContainer#bounds} For the bounds used in hit testing
   * @see {@link Container#toLocal} For converting global coordinates to local
   */
  containsPoint(t) {
    const e = this.bounds, { x: s, y: r } = t;
    return s >= e.minX && s <= e.maxX && r >= e.minY && r <= e.maxY;
  }
  /** @private */
  onViewUpdate() {
    if (this._didViewChangeTick++, this._boundsDirty = !0, this.didViewUpdate)
      return;
    this.didViewUpdate = !0;
    const t = this.renderGroup || this.parentRenderGroup;
    t && t.onChildViewUpdate(this);
  }
  destroy(t) {
    super.destroy(t), this._bounds = null;
    for (const e in this._gpuData)
      this._gpuData[e].destroy?.();
    this._gpuData = null;
  }
  /**
   * Collects renderables for the view container.
   * @param instructionSet - The instruction set to collect renderables for.
   * @param renderer - The renderer to collect renderables for.
   * @param currentLayer - The current render layer.
   * @internal
   */
  collectRenderablesSimple(t, e, s) {
    const { renderPipes: r } = e;
    r.blendMode.pushBlendMode(this, this.groupBlendMode, t), r[this.renderPipeId].addRenderable(this, t), this.didViewUpdate = !1;
    const o = this.children, a = o.length;
    for (let h = 0; h < a; h++)
      o[h].collectRenderables(t, e, s);
    r.blendMode.popBlendMode(t);
  }
}
class wt extends dr {
  /**
   * @param options - The options for creating the sprite.
   */
  constructor(t = O.EMPTY) {
    t instanceof O && (t = { texture: t });
    const { texture: e = O.EMPTY, anchor: s, roundPixels: r, width: n, height: o, ...a } = t;
    super({
      label: "Sprite",
      ...a
    }), this.renderPipeId = "sprite", this.batched = !0, this._visualBounds = { minX: 0, maxX: 1, minY: 0, maxY: 0 }, this._anchor = new et(
      {
        _onUpdate: () => {
          this.onViewUpdate();
        }
      }
    ), s ? this.anchor = s : e.defaultAnchor && (this.anchor = e.defaultAnchor), this.texture = e, this.allowChildren = !1, this.roundPixels = r ?? !1, n !== void 0 && (this.width = n), o !== void 0 && (this.height = o);
  }
  /**
   * Creates a new sprite based on a source texture, image, video, or canvas element.
   * This is a convenience method that automatically creates and manages textures.
   * @example
   * ```ts
   * // Create from path or URL
   * const sprite = Sprite.from('assets/image.png');
   *
   * // Create from existing texture
   * const sprite = Sprite.from(texture);
   *
   * // Create from canvas
   * const canvas = document.createElement('canvas');
   * const sprite = Sprite.from(canvas, true); // Skip caching new texture
   * ```
   * @param source - The source to create the sprite from. Can be a path to an image, a texture,
   * or any valid texture source (canvas, video, etc.)
   * @param skipCache - Whether to skip adding to the texture cache when creating a new texture
   * @returns A new sprite based on the source
   * @see {@link Texture.from} For texture creation details
   * @see {@link Assets} For asset loading and management
   */
  static from(t, e = !1) {
    return t instanceof O ? new wt(t) : new wt(O.from(t, e));
  }
  set texture(t) {
    t || (t = O.EMPTY);
    const e = this._texture;
    e !== t && (e && e.dynamic && e.off("update", this.onViewUpdate, this), t.dynamic && t.on("update", this.onViewUpdate, this), this._texture = t, this._width && this._setWidth(this._width, this._texture.orig.width), this._height && this._setHeight(this._height, this._texture.orig.height), this.onViewUpdate());
  }
  /**
   * The texture that is displayed by the sprite. When changed, automatically updates
   * the sprite dimensions and manages texture event listeners.
   * @example
   * ```ts
   * // Create sprite with texture
   * const sprite = new Sprite({
   *     texture: Texture.from('sprite.png')
   * });
   *
   * // Update texture
   * sprite.texture = Texture.from('newSprite.png');
   *
   * // Use texture from spritesheet
   * const sheet = await Assets.load('spritesheet.json');
   * sprite.texture = sheet.textures['frame1.png'];
   *
   * // Reset to empty texture
   * sprite.texture = Texture.EMPTY;
   * ```
   * @see {@link Texture} For texture creation and management
   * @see {@link Assets} For asset loading
   */
  get texture() {
    return this._texture;
  }
  /**
   * The bounds of the sprite, taking into account the texture's trim area.
   * @example
   * ```ts
   * const texture = new Texture({
   *     source: new TextureSource({ width: 300, height: 300 }),
   *     frame: new Rectangle(196, 66, 58, 56),
   *     trim: new Rectangle(4, 4, 58, 56),
   *     orig: new Rectangle(0, 0, 64, 64),
   *     rotate: 2,
   * });
   * const sprite = new Sprite(texture);
   * const visualBounds = sprite.visualBounds;
   * // console.log(visualBounds); // { minX: -4, maxX: 62, minY: -4, maxY: 60 }
   */
  get visualBounds() {
    return ku(this._visualBounds, this._anchor, this._texture), this._visualBounds;
  }
  /**
   * @deprecated
   * @ignore
   */
  get sourceBounds() {
    return W("8.6.1", "Sprite.sourceBounds is deprecated, use visualBounds instead."), this.visualBounds;
  }
  /** @private */
  updateBounds() {
    const t = this._anchor, e = this._texture, s = this._bounds, { width: r, height: n } = e.orig;
    s.minX = -t._x * r, s.maxX = s.minX + r, s.minY = -t._y * n, s.maxY = s.minY + n;
  }
  /**
   * Destroys this sprite renderable and optionally its texture.
   * @param options - Options parameter. A boolean will act as if all options
   *  have been set to that value
   * @example
   * sprite.destroy();
   * sprite.destroy(true);
   * sprite.destroy({ texture: true, textureSource: true });
   */
  destroy(t = !1) {
    if (super.destroy(t), typeof t == "boolean" ? t : t?.texture) {
      const s = typeof t == "boolean" ? t : t?.textureSource;
      this._texture.destroy(s);
    }
    this._texture = null, this._visualBounds = null, this._bounds = null, this._anchor = null, this._gpuData = null;
  }
  /**
   * The anchor sets the origin point of the sprite. The default value is taken from the {@link Texture}
   * and passed to the constructor.
   *
   * - The default is `(0,0)`, this means the sprite's origin is the top left.
   * - Setting the anchor to `(0.5,0.5)` means the sprite's origin is centered.
   * - Setting the anchor to `(1,1)` would mean the sprite's origin point will be the bottom right corner.
   *
   * If you pass only single parameter, it will set both x and y to the same value as shown in the example below.
   * @example
   * ```ts
   * // Center the anchor point
   * sprite.anchor = 0.5; // Sets both x and y to 0.5
   * sprite.position.set(400, 300); // Sprite will be centered at this position
   *
   * // Set specific x/y anchor points
   * sprite.anchor = {
   *     x: 1, // Right edge
   *     y: 0  // Top edge
   * };
   *
   * // Using individual coordinates
   * sprite.anchor.set(0.5, 1); // Center-bottom
   *
   * // For rotation around center
   * sprite.anchor.set(0.5);
   * sprite.rotation = Math.PI / 4; // 45 degrees around center
   *
   * // For scaling from center
   * sprite.anchor.set(0.5);
   * sprite.scale.set(2); // Scales from center point
   * ```
   */
  get anchor() {
    return this._anchor;
  }
  set anchor(t) {
    typeof t == "number" ? this._anchor.set(t) : this._anchor.copyFrom(t);
  }
  /**
   * The width of the sprite, setting this will actually modify the scale to achieve the value set.
   * @example
   * ```ts
   * // Set width directly
   * sprite.width = 200;
   * console.log(sprite.scale.x); // Scale adjusted to match width
   *
   * // Set width while preserving aspect ratio
   * const ratio = sprite.height / sprite.width;
   * sprite.width = 300;
   * sprite.height = 300 * ratio;
   *
   * // For better performance when setting both width and height
   * sprite.setSize(300, 400); // Avoids recalculating bounds twice
   *
   * // Reset to original texture size
   * sprite.width = sprite.texture.orig.width;
   * ```
   */
  get width() {
    return Math.abs(this.scale.x) * this._texture.orig.width;
  }
  set width(t) {
    this._setWidth(t, this._texture.orig.width), this._width = t;
  }
  /**
   * The height of the sprite, setting this will actually modify the scale to achieve the value set.
   * @example
   * ```ts
   * // Set height directly
   * sprite.height = 150;
   * console.log(sprite.scale.y); // Scale adjusted to match height
   *
   * // Set height while preserving aspect ratio
   * const ratio = sprite.width / sprite.height;
   * sprite.height = 200;
   * sprite.width = 200 * ratio;
   *
   * // For better performance when setting both width and height
   * sprite.setSize(300, 400); // Avoids recalculating bounds twice
   *
   * // Reset to original texture size
   * sprite.height = sprite.texture.orig.height;
   * ```
   */
  get height() {
    return Math.abs(this.scale.y) * this._texture.orig.height;
  }
  set height(t) {
    this._setHeight(t, this._texture.orig.height), this._height = t;
  }
  /**
   * Retrieves the size of the Sprite as a [Size]{@link Size} object based on the texture dimensions and scale.
   * This is faster than getting width and height separately as it only calculates the bounds once.
   * @example
   * ```ts
   * // Basic size retrieval
   * const sprite = new Sprite(Texture.from('sprite.png'));
   * const size = sprite.getSize();
   * console.log(`Size: ${size.width}x${size.height}`);
   *
   * // Reuse existing size object
   * const reuseSize = { width: 0, height: 0 };
   * sprite.getSize(reuseSize);
   * ```
   * @param out - Optional object to store the size in, to avoid allocating a new object
   * @returns The size of the Sprite
   * @see {@link Sprite#width} For getting just the width
   * @see {@link Sprite#height} For getting just the height
   * @see {@link Sprite#setSize} For setting both width and height
   */
  getSize(t) {
    return t || (t = {}), t.width = Math.abs(this.scale.x) * this._texture.orig.width, t.height = Math.abs(this.scale.y) * this._texture.orig.height, t;
  }
  /**
   * Sets the size of the Sprite to the specified width and height.
   * This is faster than setting width and height separately as it only recalculates bounds once.
   * @example
   * ```ts
   * // Basic size setting
   * const sprite = new Sprite(Texture.from('sprite.png'));
   * sprite.setSize(100, 200); // Width: 100, Height: 200
   *
   * // Set uniform size
   * sprite.setSize(100); // Sets both width and height to 100
   *
   * // Set size with object
   * sprite.setSize({
   *     width: 200,
   *     height: 300
   * });
   *
   * // Reset to texture size
   * sprite.setSize(
   *     sprite.texture.orig.width,
   *     sprite.texture.orig.height
   * );
   * ```
   * @param value - This can be either a number or a {@link Size} object
   * @param height - The height to set. Defaults to the value of `width` if not provided
   * @see {@link Sprite#width} For setting width only
   * @see {@link Sprite#height} For setting height only
   * @see {@link Sprite#texture} For the source dimensions
   */
  setSize(t, e) {
    typeof t == "object" ? (e = t.height ?? t.width, t = t.width) : e ?? (e = t), t !== void 0 && this._setWidth(t, this._texture.orig.width), e !== void 0 && this._setHeight(e, this._texture.orig.height);
  }
}
const ld = new ae();
function Wh(i, t, e) {
  const s = ld;
  i.measurable = !0, Bh(i, e, s), t.addBoundsMask(s), i.measurable = !1;
}
function Vh(i, t, e) {
  const s = Ae.get();
  i.measurable = !0;
  const r = It.get().identity(), n = Nh(i, e, r);
  Lh(i, s, n), i.measurable = !1, t.addBoundsMask(s), It.return(r), Ae.return(s);
}
function Nh(i, t, e) {
  return i ? (i !== t && (Nh(i.parent, t, e), i.updateLocalTransform(), e.append(i.localTransform)), e) : (Q("Mask bounds, renderable is not inside the root container"), e);
}
class Hh {
  constructor(t) {
    this.priority = 0, this.inverse = !1, this.pipe = "alphaMask", t?.mask && this.init(t.mask);
  }
  init(t) {
    this.mask = t, this.renderMaskToTexture = !(t instanceof wt), this.mask.renderable = this.renderMaskToTexture, this.mask.includeInBuild = !this.renderMaskToTexture, this.mask.measurable = !1;
  }
  reset() {
    this.mask !== null && (this.mask.measurable = !0, this.mask = null);
  }
  addBounds(t, e) {
    this.inverse || Wh(this.mask, t, e);
  }
  addLocalBounds(t, e) {
    Vh(this.mask, t, e);
  }
  containsPoint(t, e) {
    const s = this.mask;
    return e(s, t);
  }
  destroy() {
    this.reset();
  }
  static test(t) {
    return t instanceof wt;
  }
}
Hh.extension = F.MaskEffect;
class $h {
  constructor(t) {
    this.priority = 0, this.pipe = "colorMask", t?.mask && this.init(t.mask);
  }
  init(t) {
    this.mask = t;
  }
  destroy() {
  }
  static test(t) {
    return typeof t == "number";
  }
}
$h.extension = F.MaskEffect;
class Yh {
  constructor(t) {
    this.priority = 0, this.pipe = "stencilMask", t?.mask && this.init(t.mask);
  }
  init(t) {
    this.mask = t, this.mask.includeInBuild = !1, this.mask.measurable = !1;
  }
  reset() {
    this.mask !== null && (this.mask.measurable = !0, this.mask.includeInBuild = !0, this.mask = null);
  }
  addBounds(t, e) {
    Wh(this.mask, t, e);
  }
  addLocalBounds(t, e) {
    Vh(this.mask, t, e);
  }
  containsPoint(t, e) {
    const s = this.mask;
    return e(s, t);
  }
  destroy() {
    this.reset();
  }
  static test(t) {
    return t instanceof _t;
  }
}
Yh.extension = F.MaskEffect;
const cd = {
  createCanvas: (i, t) => {
    const e = document.createElement("canvas");
    return e.width = i, e.height = t, e;
  },
  createImage: () => new Image(),
  getCanvasRenderingContext2D: () => CanvasRenderingContext2D,
  getWebGLRenderingContext: () => WebGLRenderingContext,
  getNavigator: () => navigator,
  getBaseUrl: () => document.baseURI ?? window.location.href,
  getFontFaceSet: () => document.fonts,
  fetch: (i, t) => fetch(i, t),
  parseXML: (i) => new DOMParser().parseFromString(i, "text/xml")
};
let Zo = cd;
const q = {
  /**
   * Returns the current adapter.
   * @returns {environment.Adapter} The current adapter.
   */
  get() {
    return Zo;
  },
  /**
   * Sets the current adapter.
   * @param adapter - The new adapter.
   */
  set(i) {
    Zo = i;
  }
};
class Xh extends he {
  constructor(t) {
    t.resource || (t.resource = q.get().createCanvas()), t.width || (t.width = t.resource.width, t.autoDensity || (t.width /= t.resolution)), t.height || (t.height = t.resource.height, t.autoDensity || (t.height /= t.resolution)), super(t), this.uploadMethodId = "image", this.autoDensity = t.autoDensity, this.resizeCanvas(), this.transparent = !!t.transparent;
  }
  resizeCanvas() {
    this.autoDensity && "style" in this.resource && (this.resource.style.width = `${this.width}px`, this.resource.style.height = `${this.height}px`), (this.resource.width !== this.pixelWidth || this.resource.height !== this.pixelHeight) && (this.resource.width = this.pixelWidth, this.resource.height = this.pixelHeight);
  }
  resize(t = this.width, e = this.height, s = this._resolution) {
    const r = super.resize(t, e, s);
    return r && this.resizeCanvas(), r;
  }
  static test(t) {
    return globalThis.HTMLCanvasElement && t instanceof HTMLCanvasElement || globalThis.OffscreenCanvas && t instanceof OffscreenCanvas;
  }
  /**
   * Returns the 2D rendering context for the canvas.
   * Caches the context after creating it.
   * @returns The 2D rendering context of the canvas.
   */
  get context2D() {
    return this._context2D || (this._context2D = this.resource.getContext("2d"));
  }
}
Xh.extension = F.TextureSource;
class rs extends he {
  constructor(t) {
    super(t), this.uploadMethodId = "image", this.autoGarbageCollect = !0;
  }
  static test(t) {
    return globalThis.HTMLImageElement && t instanceof HTMLImageElement || typeof ImageBitmap < "u" && t instanceof ImageBitmap || globalThis.VideoFrame && t instanceof VideoFrame;
  }
}
rs.extension = F.TextureSource;
var mn = /* @__PURE__ */ ((i) => (i[i.INTERACTION = 50] = "INTERACTION", i[i.HIGH = 25] = "HIGH", i[i.NORMAL = 0] = "NORMAL", i[i.LOW = -25] = "LOW", i[i.UTILITY = -50] = "UTILITY", i))(mn || {});
class Fr {
  /**
   * Constructor
   * @private
   * @param fn - The listener function to be added for one update
   * @param context - The listener context
   * @param priority - The priority for emitting
   * @param once - If the handler should fire once
   */
  constructor(t, e = null, s = 0, r = !1) {
    this.next = null, this.previous = null, this._destroyed = !1, this._fn = t, this._context = e, this.priority = s, this._once = r;
  }
  /**
   * Simple compare function to figure out if a function and context match.
   * @param fn - The listener function to be added for one update
   * @param context - The listener context
   * @returns `true` if the listener match the arguments
   */
  match(t, e = null) {
    return this._fn === t && this._context === e;
  }
  /**
   * Emit by calling the current function.
   * @param ticker - The ticker emitting.
   * @returns Next ticker
   */
  emit(t) {
    this._fn && (this._context ? this._fn.call(this._context, t) : this._fn(t));
    const e = this.next;
    return this._once && this.destroy(!0), this._destroyed && (this.next = null), e;
  }
  /**
   * Connect to the list.
   * @param previous - Input node, previous listener
   */
  connect(t) {
    this.previous = t, t.next && (t.next.previous = this), this.next = t.next, t.next = this;
  }
  /**
   * Destroy and don't use after this.
   * @param hard - `true` to remove the `next` reference, this
   *        is considered a hard destroy. Soft destroy maintains the next reference.
   * @returns The listener to redirect while emitting or removing.
   */
  destroy(t = !1) {
    this._destroyed = !0, this._fn = null, this._context = null, this.previous && (this.previous.next = this.next), this.next && (this.next.previous = this.previous);
    const e = this.next;
    return this.next = t ? null : e, this.previous = null, e;
  }
}
const jh = class Nt {
  constructor() {
    this.autoStart = !1, this.deltaTime = 1, this.lastTime = -1, this.speed = 1, this.started = !1, this._requestId = null, this._maxElapsedMS = 100, this._minElapsedMS = 0, this._protected = !1, this._lastFrame = -1, this._head = new Fr(null, null, 1 / 0), this.deltaMS = 1 / Nt.targetFPMS, this.elapsedMS = 1 / Nt.targetFPMS, this._tick = (t) => {
      this._requestId = null, this.started && (this.update(t), this.started && this._requestId === null && this._head.next && (this._requestId = requestAnimationFrame(this._tick)));
    };
  }
  /**
   * Conditionally requests a new animation frame.
   * If a frame has not already been requested, and if the internal
   * emitter has listeners, a new frame is requested.
   */
  _requestIfNeeded() {
    this._requestId === null && this._head.next && (this.lastTime = performance.now(), this._lastFrame = this.lastTime, this._requestId = requestAnimationFrame(this._tick));
  }
  /** Conditionally cancels a pending animation frame. */
  _cancelIfNeeded() {
    this._requestId !== null && (cancelAnimationFrame(this._requestId), this._requestId = null);
  }
  /**
   * Conditionally requests a new animation frame.
   * If the ticker has been started it checks if a frame has not already
   * been requested, and if the internal emitter has listeners. If these
   * conditions are met, a new frame is requested. If the ticker has not
   * been started, but autoStart is `true`, then the ticker starts now,
   * and continues with the previous conditions to request a new frame.
   */
  _startIfPossible() {
    this.started ? this._requestIfNeeded() : this.autoStart && this.start();
  }
  /**
   * Register a handler for tick events.
   * @param fn - The listener function to add. Receives the Ticker instance as parameter
   * @param context - The context for the listener
   * @param priority - The priority of the listener
   * @example
   * ```ts
   * // Access time properties through the ticker parameter
   * ticker.add((ticker) => {
   *     // Use deltaTime (dimensionless scalar) for frame-independent animations
   *     sprite.rotation += 0.1 * ticker.deltaTime;
   *
   *     // Use deltaMS (milliseconds) for time-based calculations
   *     const progress = ticker.deltaMS / animationDuration;
   *
   *     // Use elapsedMS for raw timing measurements
   *     console.log(`Raw frame time: ${ticker.elapsedMS}ms`);
   * });
   * ```
   */
  add(t, e, s = mn.NORMAL) {
    return this._addListener(new Fr(t, e, s));
  }
  /**
   * Add a handler for the tick event which is only executed once on the next frame.
   * @example
   * ```ts
   * // Basic one-time update
   * ticker.addOnce(() => {
   *     console.log('Runs next frame only');
   * });
   *
   * // With specific context
   * const game = {
   *     init(ticker) {
   *         this.loadResources();
   *         console.log('Game initialized');
   *     }
   * };
   * ticker.addOnce(game.init, game);
   *
   * // With priority
   * ticker.addOnce(
   *     () => {
   *         // High priority one-time setup
   *         physics.init();
   *     },
   *     undefined,
   *     UPDATE_PRIORITY.HIGH
   * );
   * ```
   * @param fn - The listener function to be added for one update
   * @param context - The listener context
   * @param priority - The priority for emitting (default: UPDATE_PRIORITY.NORMAL)
   * @returns This instance of a ticker
   * @see {@link Ticker#add} For continuous updates
   * @see {@link Ticker#remove} For removing handlers
   */
  addOnce(t, e, s = mn.NORMAL) {
    return this._addListener(new Fr(t, e, s, !0));
  }
  /**
   * Internally adds the event handler so that it can be sorted by priority.
   * Priority allows certain handler (user, AnimatedSprite, Interaction) to be run
   * before the rendering.
   * @private
   * @param listener - Current listener being added.
   * @returns This instance of a ticker
   */
  _addListener(t) {
    let e = this._head.next, s = this._head;
    if (!e)
      t.connect(s);
    else {
      for (; e; ) {
        if (t.priority > e.priority) {
          t.connect(s);
          break;
        }
        s = e, e = e.next;
      }
      t.previous || t.connect(s);
    }
    return this._startIfPossible(), this;
  }
  /**
   * Removes any handlers matching the function and context parameters.
   * If no handlers are left after removing, then it cancels the animation frame.
   * @example
   * ```ts
   * // Basic removal
   * const onTick = () => {
   *     sprite.rotation += 0.1;
   * };
   * ticker.add(onTick);
   * ticker.remove(onTick);
   *
   * // Remove with context
   * const game = {
   *     update(ticker) {
   *         this.physics.update(ticker.deltaTime);
   *     }
   * };
   * ticker.add(game.update, game);
   * ticker.remove(game.update, game);
   *
   * // Remove all matching handlers
   * // (if same function was added multiple times)
   * ticker.add(onTick);
   * ticker.add(onTick);
   * ticker.remove(onTick); // Removes all instances
   * ```
   * @param fn - The listener function to be removed
   * @param context - The listener context to be removed
   * @returns This instance of a ticker
   * @see {@link Ticker#add} For adding handlers
   * @see {@link Ticker#addOnce} For one-time handlers
   */
  remove(t, e) {
    let s = this._head.next;
    for (; s; )
      s.match(t, e) ? s = s.destroy() : s = s.next;
    return this._head.next || this._cancelIfNeeded(), this;
  }
  /**
   * The number of listeners on this ticker, calculated by walking through linked list.
   * @example
   * ```ts
   * // Check number of active listeners
   * const ticker = new Ticker();
   * console.log(ticker.count); // 0
   *
   * // Add some listeners
   * ticker.add(() => {});
   * ticker.add(() => {});
   * console.log(ticker.count); // 2
   *
   * // Check after cleanup
   * ticker.destroy();
   * console.log(ticker.count); // 0
   * ```
   * @readonly
   * @see {@link Ticker#add} For adding listeners
   * @see {@link Ticker#remove} For removing listeners
   */
  get count() {
    if (!this._head)
      return 0;
    let t = 0, e = this._head;
    for (; e = e.next; )
      t++;
    return t;
  }
  /**
   * Starts the ticker. If the ticker has listeners a new animation frame is requested at this point.
   * @example
   * ```ts
   * // Basic manual start
   * const ticker = new Ticker();
   * ticker.add(() => {
   *     // Animation code here
   * });
   * ticker.start();
   * ```
   * @see {@link Ticker#stop} For stopping the ticker
   * @see {@link Ticker#autoStart} For automatic starting
   * @see {@link Ticker#started} For checking ticker state
   */
  start() {
    this.started || (this.started = !0, this._requestIfNeeded());
  }
  /**
   * Stops the ticker. If the ticker has requested an animation frame it is canceled at this point.
   * @example
   * ```ts
   * // Basic stop
   * const ticker = new Ticker();
   * ticker.stop();
   * ```
   * @see {@link Ticker#start} For starting the ticker
   * @see {@link Ticker#started} For checking ticker state
   * @see {@link Ticker#destroy} For cleaning up the ticker
   */
  stop() {
    this.started && (this.started = !1, this._cancelIfNeeded());
  }
  /**
   * Destroy the ticker and don't use after this. Calling this method removes all references to internal events.
   * @example
   * ```ts
   * // Clean up with active listeners
   * const ticker = new Ticker();
   * ticker.add(() => {});
   * ticker.destroy(); // Removes all listeners
   * ```
   * @see {@link Ticker#stop} For stopping without destroying
   * @see {@link Ticker#remove} For removing specific listeners
   */
  destroy() {
    if (!this._protected) {
      this.stop();
      let t = this._head.next;
      for (; t; )
        t = t.destroy(!0);
      this._head.destroy(), this._head = null;
    }
  }
  /**
   * Triggers an update.
   *
   * An update entails setting the
   * current {@link Ticker#elapsedMS|elapsedMS},
   * the current {@link Ticker#deltaTime|deltaTime},
   * invoking all listeners with current deltaTime,
   * and then finally setting {@link Ticker#lastTime|lastTime}
   * with the value of currentTime that was provided.
   *
   * This method will be called automatically by animation
   * frame callbacks if the ticker instance has been started
   * and listeners are added.
   * @example
   * ```ts
   * // Basic manual update
   * const ticker = new Ticker();
   * ticker.update(performance.now());
   * ```
   * @param currentTime - The current time of execution (defaults to performance.now())
   * @see {@link Ticker#deltaTime} For frame delta value
   * @see {@link Ticker#elapsedMS} For raw elapsed time
   */
  update(t = performance.now()) {
    let e;
    if (t > this.lastTime) {
      if (e = this.elapsedMS = t - this.lastTime, e > this._maxElapsedMS && (e = this._maxElapsedMS), e *= this.speed, this._minElapsedMS) {
        const n = t - this._lastFrame | 0;
        if (n < this._minElapsedMS)
          return;
        this._lastFrame = t - n % this._minElapsedMS;
      }
      this.deltaMS = e, this.deltaTime = this.deltaMS * Nt.targetFPMS;
      const s = this._head;
      let r = s.next;
      for (; r; )
        r = r.emit(this);
      s.next || this._cancelIfNeeded();
    } else
      this.deltaTime = this.deltaMS = this.elapsedMS = 0;
    this.lastTime = t;
  }
  /**
   * The frames per second at which this ticker is running.
   * The default is approximately 60 in most modern browsers.
   * > [!NOTE] This does not factor in the value of
   * > {@link Ticker#speed|speed}, which is specific
   * > to scaling {@link Ticker#deltaTime|deltaTime}.
   * @example
   * ```ts
   * // Basic FPS monitoring
   * ticker.add(() => {
   *     console.log(`Current FPS: ${Math.round(ticker.FPS)}`);
   * });
   * ```
   * @readonly
   */
  get FPS() {
    return 1e3 / this.elapsedMS;
  }
  /**
   * Manages the maximum amount of milliseconds allowed to
   * elapse between invoking {@link Ticker#update|update}.
   *
   * This value is used to cap {@link Ticker#deltaTime|deltaTime},
   * but does not effect the measured value of {@link Ticker#FPS|FPS}.
   *
   * When setting this property it is clamped to a value between
   * `0` and `Ticker.targetFPMS * 1000`.
   * @example
   * ```ts
   * // Set minimum acceptable frame rate
   * const ticker = new Ticker();
   * ticker.minFPS = 30; // Never go below 30 FPS
   *
   * // Use with maxFPS for frame rate clamping
   * ticker.minFPS = 30;
   * ticker.maxFPS = 60;
   *
   * // Monitor delta capping
   * ticker.add(() => {
   *     // Delta time will be capped based on minFPS
   *     console.log(`Delta time: ${ticker.deltaTime}`);
   * });
   * ```
   * @default 10
   */
  get minFPS() {
    return 1e3 / this._maxElapsedMS;
  }
  set minFPS(t) {
    const e = Math.min(this.maxFPS, t), s = Math.min(Math.max(0, e) / 1e3, Nt.targetFPMS);
    this._maxElapsedMS = 1 / s;
  }
  /**
   * Manages the minimum amount of milliseconds required to
   * elapse between invoking {@link Ticker#update|update}.
   *
   * This will effect the measured value of {@link Ticker#FPS|FPS}.
   *
   * If it is set to `0`, then there is no limit; PixiJS will render as many frames as it can.
   * Otherwise it will be at least `minFPS`
   * @example
   * ```ts
   * // Set minimum acceptable frame rate
   * const ticker = new Ticker();
   * ticker.maxFPS = 60; // Never go above 60 FPS
   *
   * // Use with maxFPS for frame rate clamping
   * ticker.minFPS = 30;
   * ticker.maxFPS = 60;
   *
   * // Monitor delta capping
   * ticker.add(() => {
   *     // Delta time will be capped based on maxFPS
   *     console.log(`Delta time: ${ticker.deltaTime}`);
   * });
   * ```
   * @default 0
   */
  get maxFPS() {
    return this._minElapsedMS ? Math.round(1e3 / this._minElapsedMS) : 0;
  }
  set maxFPS(t) {
    if (t === 0)
      this._minElapsedMS = 0;
    else {
      const e = Math.max(this.minFPS, t);
      this._minElapsedMS = 1 / (e / 1e3);
    }
  }
  /**
   * The shared ticker instance used by {@link AnimatedSprite} and by
   * {@link VideoSource} to update animation frames / video textures.
   *
   * It may also be used by {@link Application} if created with the `sharedTicker` option property set to true.
   *
   * The property {@link Ticker#autoStart|autoStart} is set to `true` for this instance.
   * Please follow the examples for usage, including how to opt-out of auto-starting the shared ticker.
   * @example
   * import { Ticker } from 'pixi.js';
   *
   * const ticker = Ticker.shared;
   * // Set this to prevent starting this ticker when listeners are added.
   * // By default this is true only for the Ticker.shared instance.
   * ticker.autoStart = false;
   *
   * // FYI, call this to ensure the ticker is stopped. It should be stopped
   * // if you have not attempted to render anything yet.
   * ticker.stop();
   *
   * // Call this when you are ready for a running shared ticker.
   * ticker.start();
   * @example
   * import { autoDetectRenderer, Container } from 'pixi.js';
   *
   * // You may use the shared ticker to render...
   * const renderer = autoDetectRenderer();
   * const stage = new Container();
   * document.body.appendChild(renderer.view);
   * ticker.add((time) => renderer.render(stage));
   *
   * // Or you can just update it manually.
   * ticker.autoStart = false;
   * ticker.stop();
   * const animate = (time) => {
   *     ticker.update(time);
   *     renderer.render(stage);
   *     requestAnimationFrame(animate);
   * };
   * animate(performance.now());
   * @type {Ticker}
   * @readonly
   */
  static get shared() {
    if (!Nt._shared) {
      const t = Nt._shared = new Nt();
      t.autoStart = !0, t._protected = !0;
    }
    return Nt._shared;
  }
  /**
   * The system ticker instance used by {@link PrepareBase} for core timing
   * functionality that shouldn't usually need to be paused, unlike the `shared`
   * ticker which drives visual animations and rendering which may want to be paused.
   *
   * The property {@link Ticker#autoStart|autoStart} is set to `true` for this instance.
   * @type {Ticker}
   * @readonly
   * @advanced
   */
  static get system() {
    if (!Nt._system) {
      const t = Nt._system = new Nt();
      t.autoStart = !0, t._protected = !0;
    }
    return Nt._system;
  }
};
jh.targetFPMS = 0.06;
let ve = jh, Or;
async function qh() {
  return Or ?? (Or = (async () => {
    const t = q.get().createCanvas(1, 1).getContext("webgl");
    if (!t)
      return "premultiply-alpha-on-upload";
    const e = await new Promise((o) => {
      const a = document.createElement("video");
      a.onloadeddata = () => o(a), a.onerror = () => o(null), a.autoplay = !1, a.crossOrigin = "anonymous", a.preload = "auto", a.src = "data:video/webm;base64,GkXfo59ChoEBQveBAULygQRC84EIQoKEd2VibUKHgQJChYECGFOAZwEAAAAAAAHTEU2bdLpNu4tTq4QVSalmU6yBoU27i1OrhBZUrmtTrIHGTbuMU6uEElTDZ1OsggEXTbuMU6uEHFO7a1OsggG97AEAAAAAAABZAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAVSalmoCrXsYMPQkBNgIRMYXZmV0GETGF2ZkSJiEBEAAAAAAAAFlSua8yuAQAAAAAAAEPXgQFzxYgAAAAAAAAAAZyBACK1nIN1bmSIgQCGhVZfVlA5g4EBI+ODhAJiWgDglLCBArqBApqBAlPAgQFVsIRVuYEBElTDZ9Vzc9JjwItjxYgAAAAAAAAAAWfInEWjh0VOQ09ERVJEh49MYXZjIGxpYnZweC12cDlnyKJFo4hEVVJBVElPTkSHlDAwOjAwOjAwLjA0MDAwMDAwMAAAH0O2dcfngQCgwqGggQAAAIJJg0IAABAAFgA4JBwYSgAAICAAEb///4r+AAB1oZ2mm+6BAaWWgkmDQgAAEAAWADgkHBhKAAAgIABIQBxTu2uRu4+zgQC3iveBAfGCAXHwgQM=", a.load();
    });
    if (!e)
      return "premultiply-alpha-on-upload";
    const s = t.createTexture();
    t.bindTexture(t.TEXTURE_2D, s);
    const r = t.createFramebuffer();
    t.bindFramebuffer(t.FRAMEBUFFER, r), t.framebufferTexture2D(
      t.FRAMEBUFFER,
      t.COLOR_ATTACHMENT0,
      t.TEXTURE_2D,
      s,
      0
    ), t.pixelStorei(t.UNPACK_PREMULTIPLY_ALPHA_WEBGL, !1), t.pixelStorei(t.UNPACK_COLORSPACE_CONVERSION_WEBGL, t.NONE), t.texImage2D(t.TEXTURE_2D, 0, t.RGBA, t.RGBA, t.UNSIGNED_BYTE, e);
    const n = new Uint8Array(4);
    return t.readPixels(0, 0, 1, 1, t.RGBA, t.UNSIGNED_BYTE, n), t.deleteFramebuffer(r), t.deleteTexture(s), t.getExtension("WEBGL_lose_context")?.loseContext(), n[0] <= n[3] ? "premultiplied-alpha" : "premultiply-alpha-on-upload";
  })()), Or;
}
const fr = class Kh extends he {
  constructor(t) {
    super(t), this.isReady = !1, this.uploadMethodId = "video", t = {
      ...Kh.defaultOptions,
      ...t
    }, this._autoUpdate = !0, this._isConnectedToTicker = !1, this._updateFPS = t.updateFPS || 0, this._msToNextUpdate = 0, this.autoPlay = t.autoPlay !== !1, this.alphaMode = t.alphaMode ?? "premultiply-alpha-on-upload", this._videoFrameRequestCallback = this._videoFrameRequestCallback.bind(this), this._videoFrameRequestCallbackHandle = null, this._load = null, this._resolve = null, this._reject = null, this._onCanPlay = this._onCanPlay.bind(this), this._onCanPlayThrough = this._onCanPlayThrough.bind(this), this._onError = this._onError.bind(this), this._onPlayStart = this._onPlayStart.bind(this), this._onPlayStop = this._onPlayStop.bind(this), this._onSeeked = this._onSeeked.bind(this), t.autoLoad !== !1 && this.load();
  }
  /** Update the video frame if the source is not destroyed and meets certain conditions. */
  updateFrame() {
    if (!this.destroyed) {
      if (this._updateFPS) {
        const t = ve.shared.elapsedMS * this.resource.playbackRate;
        this._msToNextUpdate = Math.floor(this._msToNextUpdate - t);
      }
      (!this._updateFPS || this._msToNextUpdate <= 0) && (this._msToNextUpdate = this._updateFPS ? Math.floor(1e3 / this._updateFPS) : 0), this.isValid && this.update();
    }
  }
  /** Callback to update the video frame and potentially request the next frame update. */
  _videoFrameRequestCallback() {
    this.updateFrame(), this.destroyed ? this._videoFrameRequestCallbackHandle = null : this._videoFrameRequestCallbackHandle = this.resource.requestVideoFrameCallback(
      this._videoFrameRequestCallback
    );
  }
  /**
   * Checks if the resource has valid dimensions.
   * @returns {boolean} True if width and height are set, otherwise false.
   */
  get isValid() {
    return !!this.resource.videoWidth && !!this.resource.videoHeight;
  }
  /**
   * Start preloading the video resource.
   * @returns {Promise<this>} Handle the validate event
   */
  async load() {
    if (this._load)
      return this._load;
    const t = this.resource, e = this.options;
    return (t.readyState === t.HAVE_ENOUGH_DATA || t.readyState === t.HAVE_FUTURE_DATA) && t.width && t.height && (t.complete = !0), t.addEventListener("play", this._onPlayStart), t.addEventListener("pause", this._onPlayStop), t.addEventListener("seeked", this._onSeeked), this._isSourceReady() ? this._mediaReady() : (e.preload || t.addEventListener("canplay", this._onCanPlay), t.addEventListener("canplaythrough", this._onCanPlayThrough), t.addEventListener("error", this._onError, !0)), this.alphaMode = await qh(), this._load = new Promise((s, r) => {
      this.isValid ? s(this) : (this._resolve = s, this._reject = r, e.preloadTimeoutMs !== void 0 && (this._preloadTimeout = setTimeout(() => {
        this._onError(new ErrorEvent(`Preload exceeded timeout of ${e.preloadTimeoutMs}ms`));
      })), t.load());
    }), this._load;
  }
  /**
   * Handle video error events.
   * @param event - The error event
   */
  _onError(t) {
    this.resource.removeEventListener("error", this._onError, !0), this.emit("error", t), this._reject && (this._reject(t), this._reject = null, this._resolve = null);
  }
  /**
   * Checks if the underlying source is playing.
   * @returns True if playing.
   */
  _isSourcePlaying() {
    const t = this.resource;
    return !t.paused && !t.ended;
  }
  /**
   * Checks if the underlying source is ready for playing.
   * @returns True if ready.
   */
  _isSourceReady() {
    return this.resource.readyState > 2;
  }
  /** Runs the update loop when the video is ready to play. */
  _onPlayStart() {
    this.isValid || this._mediaReady(), this._configureAutoUpdate();
  }
  /** Stops the update loop when a pause event is triggered. */
  _onPlayStop() {
    this._configureAutoUpdate();
  }
  /** Handles behavior when the video completes seeking to the current playback position. */
  _onSeeked() {
    this._autoUpdate && !this._isSourcePlaying() && (this._msToNextUpdate = 0, this.updateFrame(), this._msToNextUpdate = 0);
  }
  _onCanPlay() {
    this.resource.removeEventListener("canplay", this._onCanPlay), this._mediaReady();
  }
  _onCanPlayThrough() {
    this.resource.removeEventListener("canplaythrough", this._onCanPlay), this._preloadTimeout && (clearTimeout(this._preloadTimeout), this._preloadTimeout = void 0), this._mediaReady();
  }
  /** Fired when the video is loaded and ready to play. */
  _mediaReady() {
    const t = this.resource;
    this.isValid && (this.isReady = !0, this.resize(t.videoWidth, t.videoHeight)), this._msToNextUpdate = 0, this.updateFrame(), this._msToNextUpdate = 0, this._resolve && (this._resolve(this), this._resolve = null, this._reject = null), this._isSourcePlaying() ? this._onPlayStart() : this.autoPlay && this.resource.play();
  }
  /** Cleans up resources and event listeners associated with this texture. */
  destroy() {
    this._configureAutoUpdate();
    const t = this.resource;
    t && (t.removeEventListener("play", this._onPlayStart), t.removeEventListener("pause", this._onPlayStop), t.removeEventListener("seeked", this._onSeeked), t.removeEventListener("canplay", this._onCanPlay), t.removeEventListener("canplaythrough", this._onCanPlayThrough), t.removeEventListener("error", this._onError, !0), t.pause(), t.src = "", t.load()), super.destroy();
  }
  /** Should the base texture automatically update itself, set to true by default. */
  get autoUpdate() {
    return this._autoUpdate;
  }
  set autoUpdate(t) {
    t !== this._autoUpdate && (this._autoUpdate = t, this._configureAutoUpdate());
  }
  /**
   * How many times a second to update the texture from the video.
   * Leave at 0 to update at every render.
   * A lower fps can help performance, as updating the texture at 60fps on a 30ps video may not be efficient.
   */
  get updateFPS() {
    return this._updateFPS;
  }
  set updateFPS(t) {
    t !== this._updateFPS && (this._updateFPS = t, this._configureAutoUpdate());
  }
  /**
   * Configures the updating mechanism based on the current state and settings.
   *
   * This method decides between using the browser's native video frame callback or a custom ticker
   * for updating the video frame. It ensures optimal performance and responsiveness
   * based on the video's state, playback status, and the desired frames-per-second setting.
   *
   * - If `_autoUpdate` is enabled and the video source is playing:
   *   - It will prefer the native video frame callback if available and no specific FPS is set.
   *   - Otherwise, it will use a custom ticker for manual updates.
   * - If `_autoUpdate` is disabled or the video isn't playing, any active update mechanisms are halted.
   */
  _configureAutoUpdate() {
    this._autoUpdate && this._isSourcePlaying() ? !this._updateFPS && this.resource.requestVideoFrameCallback ? (this._isConnectedToTicker && (ve.shared.remove(this.updateFrame, this), this._isConnectedToTicker = !1, this._msToNextUpdate = 0), this._videoFrameRequestCallbackHandle === null && (this._videoFrameRequestCallbackHandle = this.resource.requestVideoFrameCallback(
      this._videoFrameRequestCallback
    ))) : (this._videoFrameRequestCallbackHandle !== null && (this.resource.cancelVideoFrameCallback(this._videoFrameRequestCallbackHandle), this._videoFrameRequestCallbackHandle = null), this._isConnectedToTicker || (ve.shared.add(this.updateFrame, this), this._isConnectedToTicker = !0, this._msToNextUpdate = 0)) : (this._videoFrameRequestCallbackHandle !== null && (this.resource.cancelVideoFrameCallback(this._videoFrameRequestCallbackHandle), this._videoFrameRequestCallbackHandle = null), this._isConnectedToTicker && (ve.shared.remove(this.updateFrame, this), this._isConnectedToTicker = !1, this._msToNextUpdate = 0));
  }
  static test(t) {
    return globalThis.HTMLVideoElement && t instanceof HTMLVideoElement;
  }
};
fr.extension = F.TextureSource;
fr.defaultOptions = {
  ...he.defaultOptions,
  /** If true, the video will start loading immediately. */
  autoLoad: !0,
  /** If true, the video will start playing as soon as it is loaded. */
  autoPlay: !0,
  /** The number of times a second to update the texture from the video. Leave at 0 to update at every render. */
  updateFPS: 0,
  /** If true, the video will be loaded with the `crossorigin` attribute. */
  crossorigin: !0,
  /** If true, the video will loop when it ends. */
  loop: !1,
  /** If true, the video will be muted. */
  muted: !0,
  /** If true, the video will play inline. */
  playsinline: !0,
  /** If true, the video will be preloaded. */
  preload: !1
};
fr.MIME_TYPES = {
  ogv: "video/ogg",
  mov: "video/quicktime",
  m4v: "video/mp4"
};
let ti = fr;
const ne = (i, t, e = !1) => (Array.isArray(i) || (i = [i]), t ? i.map((s) => typeof s == "string" || e ? t(s) : s) : i);
class ud {
  constructor() {
    this._parsers = [], this._cache = /* @__PURE__ */ new Map(), this._cacheMap = /* @__PURE__ */ new Map();
  }
  /** Clear all entries. */
  reset() {
    this._cacheMap.clear(), this._cache.clear();
  }
  /**
   * Check if the key exists
   * @param key - The key to check
   */
  has(t) {
    return this._cache.has(t);
  }
  /**
   * Fetch entry by key
   * @param key - The key of the entry to get
   */
  get(t) {
    const e = this._cache.get(t);
    return e || Q(`[Assets] Asset id ${t} was not found in the Cache`), e;
  }
  /**
   * Set a value by key or keys name
   * @param key - The key or keys to set
   * @param value - The value to store in the cache or from which cacheable assets will be derived.
   */
  set(t, e) {
    const s = ne(t);
    let r;
    for (let h = 0; h < this.parsers.length; h++) {
      const l = this.parsers[h];
      if (l.test(e)) {
        r = l.getCacheableAssets(s, e);
        break;
      }
    }
    const n = new Map(Object.entries(r || {}));
    r || s.forEach((h) => {
      n.set(h, e);
    });
    const o = [...n.keys()], a = {
      cacheKeys: o,
      keys: s
    };
    s.forEach((h) => {
      this._cacheMap.set(h, a);
    }), o.forEach((h) => {
      const l = r ? r[h] : e;
      this._cache.has(h) && this._cache.get(h) !== l && Q("[Cache] already has key:", h), this._cache.set(h, n.get(h));
    });
  }
  /**
   * Remove entry by key
   *
   * This function will also remove any associated alias from the cache also.
   * @param key - The key of the entry to remove
   */
  remove(t) {
    if (!this._cacheMap.has(t)) {
      Q(`[Assets] Asset id ${t} was not found in the Cache`);
      return;
    }
    const e = this._cacheMap.get(t);
    e.cacheKeys.forEach((r) => {
      this._cache.delete(r);
    }), e.keys.forEach((r) => {
      this._cacheMap.delete(r);
    });
  }
  /**
   * All loader parsers registered
   * @advanced
   */
  get parsers() {
    return this._parsers;
  }
}
const K = new ud(), gn = [];
pt.handleByList(F.TextureSource, gn);
function Zh(i = {}) {
  const t = i && i.resource, e = t ? i.resource : i, s = t ? i : { resource: i };
  for (let r = 0; r < gn.length; r++) {
    const n = gn[r];
    if (n.test(e))
      return new n(s);
  }
  throw new Error(`Could not find a source type for resource: ${s.resource}`);
}
function dd(i = {}, t = !1) {
  const e = i && i.resource, s = e ? i.resource : i, r = e ? i : { resource: i };
  if (!t && K.has(s))
    return K.get(s);
  const n = new O({ source: Zh(r) });
  return n.on("destroy", () => {
    K.has(s) && K.remove(s);
  }), t || K.set(s, n), n;
}
function fd(i, t = !1) {
  return typeof i == "string" ? K.get(i) : i instanceof he ? new O({ source: i }) : dd(i, t);
}
O.from = fd;
he.from = Zh;
pt.add(Hh, $h, Yh, ti, rs, Xh, Kn);
var Me = /* @__PURE__ */ ((i) => (i[i.Low = 0] = "Low", i[i.Normal = 1] = "Normal", i[i.High = 2] = "High", i))(Me || {});
function re(i) {
  if (typeof i != "string")
    throw new TypeError(`Path must be a string. Received ${JSON.stringify(i)}`);
}
function Ls(i) {
  return i.split("?")[0].split("#")[0];
}
function pd(i) {
  return i.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
function _d(i, t, e) {
  return i.replace(new RegExp(pd(t), "g"), e);
}
function md(i, t) {
  let e = "", s = 0, r = -1, n = 0, o = -1;
  for (let a = 0; a <= i.length; ++a) {
    if (a < i.length)
      o = i.charCodeAt(a);
    else {
      if (o === 47)
        break;
      o = 47;
    }
    if (o === 47) {
      if (!(r === a - 1 || n === 1)) if (r !== a - 1 && n === 2) {
        if (e.length < 2 || s !== 2 || e.charCodeAt(e.length - 1) !== 46 || e.charCodeAt(e.length - 2) !== 46) {
          if (e.length > 2) {
            const h = e.lastIndexOf("/");
            if (h !== e.length - 1) {
              h === -1 ? (e = "", s = 0) : (e = e.slice(0, h), s = e.length - 1 - e.lastIndexOf("/")), r = a, n = 0;
              continue;
            }
          } else if (e.length === 2 || e.length === 1) {
            e = "", s = 0, r = a, n = 0;
            continue;
          }
        }
      } else
        e.length > 0 ? e += `/${i.slice(r + 1, a)}` : e = i.slice(r + 1, a), s = a - r - 1;
      r = a, n = 0;
    } else o === 46 && n !== -1 ? ++n : n = -1;
  }
  return e;
}
const vt = {
  /**
   * Converts a path to posix format.
   * @param path - The path to convert to posix
   * @example
   * ```ts
   * // Convert a Windows path to POSIX format
   * path.toPosix('C:\\Users\\User\\Documents\\file.txt');
   * // -> 'C:/Users/User/Documents/file.txt'
   * ```
   */
  toPosix(i) {
    return _d(i, "\\", "/");
  },
  /**
   * Checks if the path is a URL e.g. http://, https://
   * @param path - The path to check
   * @example
   * ```ts
   * // Check if a path is a URL
   * path.isUrl('http://www.example.com');
   * // -> true
   * path.isUrl('C:/Users/User/Documents/file.txt');
   * // -> false
   * ```
   */
  isUrl(i) {
    return /^https?:/.test(this.toPosix(i));
  },
  /**
   * Checks if the path is a data URL
   * @param path - The path to check
   * @example
   * ```ts
   * // Check if a path is a data URL
   * path.isDataUrl('data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAUA...');
   * // -> true
   * ```
   */
  isDataUrl(i) {
    return /^data:([a-z]+\/[a-z0-9-+.]+(;[a-z0-9-.!#$%*+.{}|~`]+=[a-z0-9-.!#$%*+.{}()_|~`]+)*)?(;base64)?,([a-z0-9!$&',()*+;=\-._~:@\/?%\s<>]*?)$/i.test(i);
  },
  /**
   * Checks if the path is a blob URL
   * @param path - The path to check
   * @example
   * ```ts
   * // Check if a path is a blob URL
   * path.isBlobUrl('blob:http://www.example.com/12345678-1234-1234-1234-123456789012');
   * // -> true
   * ```
   */
  isBlobUrl(i) {
    return i.startsWith("blob:");
  },
  /**
   * Checks if the path has a protocol e.g. http://, https://, file:///, data:, blob:, C:/
   * This will return true for windows file paths
   * @param path - The path to check
   * @example
   * ```ts
   * // Check if a path has a protocol
   * path.hasProtocol('http://www.example.com');
   * // -> true
   * path.hasProtocol('C:/Users/User/Documents/file.txt');
   * // -> true
   * ```
   */
  hasProtocol(i) {
    return /^[^/:]+:/.test(this.toPosix(i));
  },
  /**
   * Returns the protocol of the path e.g. http://, https://, file:///, data:, blob:, C:/
   * @param path - The path to get the protocol from
   * @example
   * ```ts
   * // Get the protocol from a URL
   * path.getProtocol('http://www.example.com/path/to/resource');
   * // -> 'http://'
   * // Get the protocol from a file path
   * path.getProtocol('C:/Users/User/Documents/file.txt');
   * // -> 'C:/'
   * ```
   */
  getProtocol(i) {
    re(i), i = this.toPosix(i);
    const t = /^file:\/\/\//.exec(i);
    if (t)
      return t[0];
    const e = /^[^/:]+:\/{0,2}/.exec(i);
    return e ? e[0] : "";
  },
  /**
   * Converts URL to an absolute path.
   * When loading from a Web Worker, we must use absolute paths.
   * If the URL is already absolute we return it as is
   * If it's not, we convert it
   * @param url - The URL to test
   * @param customBaseUrl - The base URL to use
   * @param customRootUrl - The root URL to use
   * @example
   * ```ts
   * // Convert a relative URL to an absolute path
   * path.toAbsolute('images/texture.png', 'http://example.com/assets/');
   * // -> 'http://example.com/assets/images/texture.png'
   * ```
   */
  toAbsolute(i, t, e) {
    if (re(i), this.isDataUrl(i) || this.isBlobUrl(i))
      return i;
    const s = Ls(this.toPosix(t ?? q.get().getBaseUrl())), r = Ls(this.toPosix(e ?? this.rootname(s)));
    return i = this.toPosix(i), i.startsWith("/") ? vt.join(r, i.slice(1)) : this.isAbsolute(i) ? i : this.join(s, i);
  },
  /**
   * Normalizes the given path, resolving '..' and '.' segments
   * @param path - The path to normalize
   * @example
   * ```ts
   * // Normalize a path with relative segments
   * path.normalize('http://www.example.com/foo/bar/../baz');
   * // -> 'http://www.example.com/foo/baz'
   * // Normalize a file path with relative segments
   * path.normalize('C:\\Users\\User\\Documents\\..\\file.txt');
   * // -> 'C:/Users/User/file.txt'
   * ```
   */
  normalize(i) {
    if (re(i), i.length === 0)
      return ".";
    if (this.isDataUrl(i) || this.isBlobUrl(i))
      return i;
    i = this.toPosix(i);
    let t = "";
    const e = i.startsWith("/");
    this.hasProtocol(i) && (t = this.rootname(i), i = i.slice(t.length));
    const s = i.endsWith("/");
    return i = md(i), i.length > 0 && s && (i += "/"), e ? `/${i}` : t + i;
  },
  /**
   * Determines if path is an absolute path.
   * Absolute paths can be urls, data urls, or paths on disk
   * @param path - The path to test
   * @example
   * ```ts
   * // Check if a path is absolute
   * path.isAbsolute('http://www.example.com/foo/bar');
   * // -> true
   * path.isAbsolute('C:/Users/User/Documents/file.txt');
   * // -> true
   * ```
   */
  isAbsolute(i) {
    return re(i), i = this.toPosix(i), this.hasProtocol(i) ? !0 : i.startsWith("/");
  },
  /**
   * Joins all given path segments together using the platform-specific separator as a delimiter,
   * then normalizes the resulting path
   * @param segments - The segments of the path to join
   * @example
   * ```ts
   * // Join multiple path segments
   * path.join('assets', 'images', 'sprite.png');
   * // -> 'assets/images/sprite.png'
   * // Join with relative segments
   * path.join('assets', 'images', '../textures', 'sprite.png');
   * // -> 'assets/textures/sprite.png'
   * ```
   */
  join(...i) {
    if (i.length === 0)
      return ".";
    let t;
    for (let e = 0; e < i.length; ++e) {
      const s = i[e];
      if (re(s), s.length > 0)
        if (t === void 0)
          t = s;
        else {
          const r = i[e - 1] ?? "";
          this.joinExtensions.includes(this.extname(r).toLowerCase()) ? t += `/../${s}` : t += `/${s}`;
        }
    }
    return t === void 0 ? "." : this.normalize(t);
  },
  /**
   * Returns the directory name of a path
   * @param path - The path to parse
   * @example
   * ```ts
   * // Get the directory name of a path
   * path.dirname('http://www.example.com/foo/bar/baz.png');
   * // -> 'http://www.example.com/foo/bar'
   * // Get the directory name of a file path
   * path.dirname('C:/Users/User/Documents/file.txt');
   * // -> 'C:/Users/User/Documents'
   * ```
   */
  dirname(i) {
    if (re(i), i.length === 0)
      return ".";
    i = this.toPosix(i);
    let t = i.charCodeAt(0);
    const e = t === 47;
    let s = -1, r = !0;
    const n = this.getProtocol(i), o = i;
    i = i.slice(n.length);
    for (let a = i.length - 1; a >= 1; --a)
      if (t = i.charCodeAt(a), t === 47) {
        if (!r) {
          s = a;
          break;
        }
      } else
        r = !1;
    return s === -1 ? e ? "/" : this.isUrl(o) ? n + i : n : e && s === 1 ? "//" : n + i.slice(0, s);
  },
  /**
   * Returns the root of the path e.g. /, C:/, file:///, http://domain.com/
   * @param path - The path to parse
   * @example
   * ```ts
   * // Get the root of a URL
   * path.rootname('http://www.example.com/foo/bar/baz.png');
   * // -> 'http://www.example.com/'
   * // Get the root of a file path
   * path.rootname('C:/Users/User/Documents/file.txt');
   * // -> 'C:/'
   * ```
   */
  rootname(i) {
    re(i), i = this.toPosix(i);
    let t = "";
    if (i.startsWith("/") ? t = "/" : t = this.getProtocol(i), this.isUrl(i)) {
      const e = i.indexOf("/", t.length);
      e !== -1 ? t = i.slice(0, e) : t = i, t.endsWith("/") || (t += "/");
    }
    return t;
  },
  /**
   * Returns the last portion of a path
   * @param path - The path to test
   * @param ext - Optional extension to remove
   * @example
   * ```ts
   * // Get the basename of a URL
   * path.basename('http://www.example.com/foo/bar/baz.png');
   * // -> 'baz.png'
   * // Get the basename of a file path
   * path.basename('C:/Users/User/Documents/file.txt');
   * // -> 'file.txt'
   * ```
   */
  basename(i, t) {
    re(i), t && re(t), i = Ls(this.toPosix(i));
    let e = 0, s = -1, r = !0, n;
    if (t !== void 0 && t.length > 0 && t.length <= i.length) {
      if (t.length === i.length && t === i)
        return "";
      let o = t.length - 1, a = -1;
      for (n = i.length - 1; n >= 0; --n) {
        const h = i.charCodeAt(n);
        if (h === 47) {
          if (!r) {
            e = n + 1;
            break;
          }
        } else
          a === -1 && (r = !1, a = n + 1), o >= 0 && (h === t.charCodeAt(o) ? --o === -1 && (s = n) : (o = -1, s = a));
      }
      return e === s ? s = a : s === -1 && (s = i.length), i.slice(e, s);
    }
    for (n = i.length - 1; n >= 0; --n)
      if (i.charCodeAt(n) === 47) {
        if (!r) {
          e = n + 1;
          break;
        }
      } else s === -1 && (r = !1, s = n + 1);
    return s === -1 ? "" : i.slice(e, s);
  },
  /**
   * Returns the extension of the path, from the last occurrence of the . (period) character to end of string in the last
   * portion of the path. If there is no . in the last portion of the path, or if there are no . characters other than
   * the first character of the basename of path, an empty string is returned.
   * @param path - The path to parse
   * @example
   * ```ts
   * // Get the extension of a URL
   * path.extname('http://www.example.com/foo/bar/baz.png');
   * // -> '.png'
   * // Get the extension of a file path
   * path.extname('C:/Users/User/Documents/file.txt');
   * // -> '.txt'
   * ```
   */
  extname(i) {
    re(i), i = Ls(this.toPosix(i));
    let t = -1, e = 0, s = -1, r = !0, n = 0;
    for (let o = i.length - 1; o >= 0; --o) {
      const a = i.charCodeAt(o);
      if (a === 47) {
        if (!r) {
          e = o + 1;
          break;
        }
        continue;
      }
      s === -1 && (r = !1, s = o + 1), a === 46 ? t === -1 ? t = o : n !== 1 && (n = 1) : t !== -1 && (n = -1);
    }
    return t === -1 || s === -1 || n === 0 || n === 1 && t === s - 1 && t === e + 1 ? "" : i.slice(t, s);
  },
  /**
   * Parses a path into an object containing the 'root', `dir`, `base`, `ext`, and `name` properties.
   * @param path - The path to parse
   * @example
   * ```ts
   * // Parse a URL
   * const parsed = path.parse('http://www.example.com/foo/bar/baz.png');
   * // -> {
   * //   root: 'http://www.example.com/',
   * //   dir: 'http://www.example.com/foo/bar',
   * //   base: 'baz.png',
   * //   ext: '.png',
   * //   name: 'baz'
   * // }
   * // Parse a file path
   * const parsedFile = path.parse('C:/Users/User/Documents/file.txt');
   * // -> {
   * //   root: 'C:/',
   * //   dir: 'C:/Users/User/Documents',
   * //   base: 'file.txt',
   * //   ext: '.txt',
   * //   name: 'file'
   * // }
   * ```
   */
  parse(i) {
    re(i);
    const t = { root: "", dir: "", base: "", ext: "", name: "" };
    if (i.length === 0)
      return t;
    i = Ls(this.toPosix(i));
    let e = i.charCodeAt(0);
    const s = this.isAbsolute(i);
    let r;
    t.root = this.rootname(i), s || this.hasProtocol(i) ? r = 1 : r = 0;
    let n = -1, o = 0, a = -1, h = !0, l = i.length - 1, c = 0;
    for (; l >= r; --l) {
      if (e = i.charCodeAt(l), e === 47) {
        if (!h) {
          o = l + 1;
          break;
        }
        continue;
      }
      a === -1 && (h = !1, a = l + 1), e === 46 ? n === -1 ? n = l : c !== 1 && (c = 1) : n !== -1 && (c = -1);
    }
    return n === -1 || a === -1 || c === 0 || c === 1 && n === a - 1 && n === o + 1 ? a !== -1 && (o === 0 && s ? t.base = t.name = i.slice(1, a) : t.base = t.name = i.slice(o, a)) : (o === 0 && s ? (t.name = i.slice(1, n), t.base = i.slice(1, a)) : (t.name = i.slice(o, n), t.base = i.slice(o, a)), t.ext = i.slice(n, a)), t.dir = this.dirname(i), t;
  },
  sep: "/",
  delimiter: ":",
  joinExtensions: [".html"]
};
function Qh(i, t, e, s, r) {
  const n = t[e];
  for (let o = 0; o < n.length; o++) {
    const a = n[o];
    e < t.length - 1 ? Qh(i.replace(s[e], a), t, e + 1, s, r) : r.push(i.replace(s[e], a));
  }
}
function gd(i) {
  const t = /\{(.*?)\}/g, e = i.match(t), s = [];
  if (e) {
    const r = [];
    e.forEach((n) => {
      const o = n.substring(1, n.length - 1).split(",");
      r.push(o);
    }), Qh(i, r, 0, e, s);
  } else
    s.push(i);
  return s;
}
const Ki = (i) => !Array.isArray(i);
class as {
  constructor() {
    this._defaultBundleIdentifierOptions = {
      connector: "-",
      createBundleAssetId: (t, e) => `${t}${this._bundleIdConnector}${e}`,
      extractAssetIdFromBundle: (t, e) => e.replace(`${t}${this._bundleIdConnector}`, "")
    }, this._bundleIdConnector = this._defaultBundleIdentifierOptions.connector, this._createBundleAssetId = this._defaultBundleIdentifierOptions.createBundleAssetId, this._extractAssetIdFromBundle = this._defaultBundleIdentifierOptions.extractAssetIdFromBundle, this._assetMap = {}, this._preferredOrder = [], this._parsers = [], this._resolverHash = {}, this._bundles = {};
  }
  /**
   * Override how the resolver deals with generating bundle ids.
   * must be called before any bundles are added
   * @param bundleIdentifier - the bundle identifier options
   */
  setBundleIdentifier(t) {
    if (this._bundleIdConnector = t.connector ?? this._bundleIdConnector, this._createBundleAssetId = t.createBundleAssetId ?? this._createBundleAssetId, this._extractAssetIdFromBundle = t.extractAssetIdFromBundle ?? this._extractAssetIdFromBundle, this._extractAssetIdFromBundle("foo", this._createBundleAssetId("foo", "bar")) !== "bar")
      throw new Error("[Resolver] GenerateBundleAssetId are not working correctly");
  }
  /**
   * Let the resolver know which assets you prefer to use when resolving assets.
   * Multiple prefer user defined rules can be added.
   * @example
   * resolver.prefer({
   *     // first look for something with the correct format, and then then correct resolution
   *     priority: ['format', 'resolution'],
   *     params:{
   *         format:'webp', // prefer webp images
   *         resolution: 2, // prefer a resolution of 2
   *     }
   * })
   * resolver.add('foo', ['bar@2x.webp', 'bar@2x.png', 'bar.webp', 'bar.png']);
   * resolver.resolveUrl('foo') // => 'bar@2x.webp'
   * @param preferOrders - the prefer options
   */
  prefer(...t) {
    t.forEach((e) => {
      this._preferredOrder.push(e), e.priority || (e.priority = Object.keys(e.params));
    }), this._resolverHash = {};
  }
  /**
   * Set the base path to prepend to all urls when resolving
   * @example
   * resolver.basePath = 'https://home.com/';
   * resolver.add('foo', 'bar.ong');
   * resolver.resolveUrl('foo', 'bar.png'); // => 'https://home.com/bar.png'
   * @param basePath - the base path to use
   */
  set basePath(t) {
    this._basePath = t;
  }
  get basePath() {
    return this._basePath;
  }
  /**
   * Set the root path for root-relative URLs. By default the `basePath`'s root is used. If no `basePath` is set, then the
   * default value for browsers is `window.location.origin`
   * @example
   * // Application hosted on https://home.com/some-path/index.html
   * resolver.basePath = 'https://home.com/some-path/';
   * resolver.rootPath = 'https://home.com/';
   * resolver.add('foo', '/bar.png');
   * resolver.resolveUrl('foo', '/bar.png'); // => 'https://home.com/bar.png'
   * @param rootPath - the root path to use
   */
  set rootPath(t) {
    this._rootPath = t;
  }
  get rootPath() {
    return this._rootPath;
  }
  /**
   * All the active URL parsers that help the parser to extract information and create
   * an asset object-based on parsing the URL itself.
   *
   * Can be added using the extensions API
   * @example
   * resolver.add('foo', [
   *     {
   *         resolution: 2,
   *         format: 'png',
   *         src: 'image@2x.png',
   *     },
   *     {
   *         resolution:1,
   *         format:'png',
   *         src: 'image.png',
   *     },
   * ]);
   *
   * // With a url parser the information such as resolution and file format could extracted from the url itself:
   * extensions.add({
   *     extension: ExtensionType.ResolveParser,
   *     test: loadTextures.test, // test if url ends in an image
   *     parse: (value: string) =>
   *     ({
   *         resolution: parseFloat(Resolver.RETINA_PREFIX.exec(value)?.[1] ?? '1'),
   *         format: value.split('.').pop(),
   *         src: value,
   *     }),
   * });
   *
   * // Now resolution and format can be extracted from the url
   * resolver.add('foo', [
   *     'image@2x.png',
   *     'image.png',
   * ]);
   */
  get parsers() {
    return this._parsers;
  }
  /** Used for testing, this resets the resolver to its initial state */
  reset() {
    this.setBundleIdentifier(this._defaultBundleIdentifierOptions), this._assetMap = {}, this._preferredOrder = [], this._resolverHash = {}, this._rootPath = null, this._basePath = null, this._manifest = null, this._bundles = {}, this._defaultSearchParams = null;
  }
  /**
   * Sets the default URL search parameters for the URL resolver. The urls can be specified as a string or an object.
   * @param searchParams - the default url parameters to append when resolving urls
   */
  setDefaultSearchParams(t) {
    if (typeof t == "string")
      this._defaultSearchParams = t;
    else {
      const e = t;
      this._defaultSearchParams = Object.keys(e).map((s) => `${encodeURIComponent(s)}=${encodeURIComponent(e[s])}`).join("&");
    }
  }
  /**
   * Returns the aliases for a given asset
   * @param asset - the asset to get the aliases for
   */
  getAlias(t) {
    const { alias: e, src: s } = t;
    return ne(
      e || s,
      (n) => typeof n == "string" ? n : Array.isArray(n) ? n.map((o) => o?.src ?? o) : n?.src ? n.src : n,
      !0
    );
  }
  /**
   * Add a manifest to the asset resolver. This is a nice way to add all the asset information in one go.
   * generally a manifest would be built using a tool.
   * @param manifest - the manifest to add to the resolver
   */
  addManifest(t) {
    this._manifest && Q("[Resolver] Manifest already exists, this will be overwritten"), this._manifest = t, t.bundles.forEach((e) => {
      this.addBundle(e.name, e.assets);
    });
  }
  /**
   * This adds a bundle of assets in one go so that you can resolve them as a group.
   * For example you could add a bundle for each screen in you pixi app
   * @example
   * resolver.addBundle('animals', [
   *  { alias: 'bunny', src: 'bunny.png' },
   *  { alias: 'chicken', src: 'chicken.png' },
   *  { alias: 'thumper', src: 'thumper.png' },
   * ]);
   * // or
   * resolver.addBundle('animals', {
   *     bunny: 'bunny.png',
   *     chicken: 'chicken.png',
   *     thumper: 'thumper.png',
   * });
   *
   * const resolvedAssets = await resolver.resolveBundle('animals');
   * @param bundleId - The id of the bundle to add
   * @param assets - A record of the asset or assets that will be chosen from when loading via the specified key
   */
  addBundle(t, e) {
    const s = [];
    let r = e;
    Array.isArray(e) || (r = Object.entries(e).map(([n, o]) => typeof o == "string" || Array.isArray(o) ? { alias: n, src: o } : { alias: n, ...o })), r.forEach((n) => {
      const o = n.src, a = n.alias;
      let h;
      if (typeof a == "string") {
        const l = this._createBundleAssetId(t, a);
        s.push(l), h = [a, l];
      } else {
        const l = a.map((c) => this._createBundleAssetId(t, c));
        s.push(...l), h = [...a, ...l];
      }
      this.add({
        ...n,
        alias: h,
        src: o
      });
    }), this._bundles[t] = s;
  }
  /**
   * Tells the resolver what keys are associated with witch asset.
   * The most important thing the resolver does
   * @example
   * // Single key, single asset:
   * resolver.add({alias: 'foo', src: 'bar.png');
   * resolver.resolveUrl('foo') // => 'bar.png'
   *
   * // Multiple keys, single asset:
   * resolver.add({alias: ['foo', 'boo'], src: 'bar.png'});
   * resolver.resolveUrl('foo') // => 'bar.png'
   * resolver.resolveUrl('boo') // => 'bar.png'
   *
   * // Multiple keys, multiple assets:
   * resolver.add({alias: ['foo', 'boo'], src: ['bar.png', 'bar.webp']});
   * resolver.resolveUrl('foo') // => 'bar.png'
   *
   * // Add custom data attached to the resolver
   * Resolver.add({
   *     alias: 'bunnyBooBooSmooth',
   *     src: 'bunny{png,webp}',
   *     data: { scaleMode:SCALE_MODES.NEAREST }, // Base texture options
   * });
   *
   * resolver.resolve('bunnyBooBooSmooth') // => { src: 'bunny.png', data: { scaleMode: SCALE_MODES.NEAREST } }
   * @param aliases - the UnresolvedAsset or array of UnresolvedAssets to add to the resolver
   */
  add(t) {
    const e = [];
    Array.isArray(t) ? e.push(...t) : e.push(t);
    let s;
    s = (n) => {
      this.hasKey(n) && Q(`[Resolver] already has key: ${n} overwriting`);
    }, ne(e).forEach((n) => {
      const { src: o } = n;
      let {
        data: a,
        format: h,
        loadParser: l,
        parser: c
      } = n;
      const u = ne(o).map((_) => typeof _ == "string" ? gd(_) : Array.isArray(_) ? _ : [_]), f = this.getAlias(n);
      Array.isArray(f) ? f.forEach(s) : s(f);
      const d = [];
      u.forEach((_) => {
        _.forEach((p) => {
          let m = {};
          if (typeof p != "object") {
            m.src = p;
            for (let g = 0; g < this._parsers.length; g++) {
              const y = this._parsers[g];
              if (y.test(p)) {
                m = y.parse(p);
                break;
              }
            }
          } else
            a = p.data ?? a, h = p.format ?? h, (p.loadParser || p.parser) && (l = p.loadParser ?? l, c = p.parser ?? c), m = {
              ...m,
              ...p
            };
          if (!f)
            throw new Error(`[Resolver] alias is undefined for this asset: ${m.src}`);
          m = this._buildResolvedAsset(m, {
            aliases: f,
            data: a,
            format: h,
            loadParser: l,
            parser: c,
            progressSize: n.progressSize
          }), d.push(m);
        });
      }), f.forEach((_) => {
        this._assetMap[_] = d;
      });
    });
  }
  // TODO: this needs an overload like load did in Assets
  /**
   * If the resolver has had a manifest set via setManifest, this will return the assets urls for
   * a given bundleId or bundleIds.
   * @example
   * // Manifest Example
   * const manifest = {
   *     bundles: [
   *         {
   *             name: 'load-screen',
   *             assets: [
   *                 {
   *                     alias: 'background',
   *                     src: 'sunset.png',
   *                 },
   *                 {
   *                     alias: 'bar',
   *                     src: 'load-bar.{png,webp}',
   *                 },
   *             ],
   *         },
   *         {
   *             name: 'game-screen',
   *             assets: [
   *                 {
   *                     alias: 'character',
   *                     src: 'robot.png',
   *                 },
   *                 {
   *                     alias: 'enemy',
   *                     src: 'bad-guy.png',
   *                 },
   *             ],
   *         },
   *     ]
   * };
   *
   * resolver.setManifest(manifest);
   * const resolved = resolver.resolveBundle('load-screen');
   * @param bundleIds - The bundle ids to resolve
   * @returns All the bundles assets or a hash of assets for each bundle specified
   */
  resolveBundle(t) {
    const e = Ki(t);
    t = ne(t);
    const s = {};
    return t.forEach((r) => {
      const n = this._bundles[r];
      if (n) {
        const o = this.resolve(n), a = {};
        for (const h in o) {
          const l = o[h];
          a[this._extractAssetIdFromBundle(r, h)] = l;
        }
        s[r] = a;
      }
    }), e ? s[t[0]] : s;
  }
  /**
   * Does exactly what resolve does, but returns just the URL rather than the whole asset object
   * @param key - The key or keys to resolve
   * @returns - The URLs associated with the key(s)
   */
  resolveUrl(t) {
    const e = this.resolve(t);
    if (typeof t != "string") {
      const s = {};
      for (const r in e)
        s[r] = e[r].src;
      return s;
    }
    return e.src;
  }
  resolve(t) {
    const e = Ki(t);
    t = ne(t);
    const s = {};
    return t.forEach((r) => {
      if (!this._resolverHash[r])
        if (this._assetMap[r]) {
          let n = this._assetMap[r];
          const o = this._getPreferredOrder(n);
          o?.priority.forEach((a) => {
            o.params[a].forEach((h) => {
              const l = n.filter((c) => c[a] ? c[a] === h : !1);
              l.length && (n = l);
            });
          }), this._resolverHash[r] = n[0];
        } else
          this._resolverHash[r] = this._buildResolvedAsset({
            alias: [r],
            src: r
          }, {});
      s[r] = this._resolverHash[r];
    }), e ? s[t[0]] : s;
  }
  /**
   * Checks if an asset with a given key exists in the resolver
   * @param key - The key of the asset
   */
  hasKey(t) {
    return !!this._assetMap[t];
  }
  /**
   * Checks if a bundle with the given key exists in the resolver
   * @param key - The key of the bundle
   */
  hasBundle(t) {
    return !!this._bundles[t];
  }
  /**
   * Internal function for figuring out what prefer criteria an asset should use.
   * @param assets
   */
  _getPreferredOrder(t) {
    for (let e = 0; e < t.length; e++) {
      const s = t[e], r = this._preferredOrder.find((n) => n.params.format.includes(s.format));
      if (r)
        return r;
    }
    return this._preferredOrder[0];
  }
  /**
   * Appends the default url parameters to the url
   * @param url - The url to append the default parameters to
   * @returns - The url with the default parameters appended
   */
  _appendDefaultSearchParams(t) {
    if (!this._defaultSearchParams)
      return t;
    const e = /\?/.test(t) ? "&" : "?";
    return `${t}${e}${this._defaultSearchParams}`;
  }
  _buildResolvedAsset(t, e) {
    const { aliases: s, data: r, loadParser: n, parser: o, format: a, progressSize: h } = e;
    return (this._basePath || this._rootPath) && (t.src = vt.toAbsolute(t.src, this._basePath, this._rootPath)), t.alias = s ?? t.alias ?? [t.src], t.src = this._appendDefaultSearchParams(t.src), t.data = { ...r || {}, ...t.data }, t.loadParser = n ?? t.loadParser, t.parser = o ?? t.parser, t.format = a ?? t.format ?? yd(t.src), h !== void 0 && (t.progressSize = h), t;
  }
}
as.RETINA_PREFIX = /@([0-9\.]+)x/;
function yd(i) {
  return i.split(".").pop().split("?").shift().split("#").shift();
}
const yn = (i, t) => {
  const e = t.split("?")[1];
  return e && (i += `?${e}`), i;
}, Jh = class Ys {
  constructor(t, e) {
    this.linkedSheets = [];
    let s = t;
    t?.source instanceof he && (s = {
      texture: t,
      data: e
    });
    const { texture: r, data: n, cachePrefix: o = "" } = s;
    this.cachePrefix = o, this._texture = r instanceof O ? r : null, this.textureSource = r.source, this.textures = {}, this.animations = {}, this.data = n;
    const a = parseFloat(n.meta.scale);
    a ? (this.resolution = a, r.source.resolution = this.resolution) : this.resolution = r.source._resolution, this._frames = this.data.frames, this._frameKeys = Object.keys(this._frames), this._batchIndex = 0, this._callback = null;
  }
  /**
   * Parser spritesheet from loaded data. This is done asynchronously
   * to prevent creating too many Texture within a single process.
   */
  parse() {
    return new Promise((t) => {
      this._callback = t, this._batchIndex = 0, this._frameKeys.length <= Ys.BATCH_SIZE ? (this._processFrames(0), this._processAnimations(), this._parseComplete()) : this._nextBatch();
    });
  }
  /**
   * Process a batch of frames
   * @param initialFrameIndex - The index of frame to start.
   */
  _processFrames(t) {
    let e = t;
    const s = Ys.BATCH_SIZE;
    for (; e - t < s && e < this._frameKeys.length; ) {
      const r = this._frameKeys[e], n = this._frames[r], o = n.frame;
      if (o) {
        let a = null, h = null;
        const l = n.trimmed !== !1 && n.sourceSize ? n.sourceSize : n.frame, c = new tt(
          0,
          0,
          Math.floor(l.w) / this.resolution,
          Math.floor(l.h) / this.resolution
        );
        n.rotated ? a = new tt(
          Math.floor(o.x) / this.resolution,
          Math.floor(o.y) / this.resolution,
          Math.floor(o.h) / this.resolution,
          Math.floor(o.w) / this.resolution
        ) : a = new tt(
          Math.floor(o.x) / this.resolution,
          Math.floor(o.y) / this.resolution,
          Math.floor(o.w) / this.resolution,
          Math.floor(o.h) / this.resolution
        ), n.trimmed !== !1 && n.spriteSourceSize && (h = new tt(
          Math.floor(n.spriteSourceSize.x) / this.resolution,
          Math.floor(n.spriteSourceSize.y) / this.resolution,
          Math.floor(o.w) / this.resolution,
          Math.floor(o.h) / this.resolution
        )), this.textures[r] = new O({
          source: this.textureSource,
          frame: a,
          orig: c,
          trim: h,
          rotate: n.rotated ? 2 : 0,
          defaultAnchor: n.anchor,
          defaultBorders: n.borders,
          label: r.toString()
        });
      }
      e++;
    }
  }
  /** Parse animations config. */
  _processAnimations() {
    const t = this.data.animations || {};
    for (const e in t) {
      this.animations[e] = [];
      for (let s = 0; s < t[e].length; s++) {
        const r = t[e][s];
        this.animations[e].push(this.textures[r]);
      }
    }
  }
  /** The parse has completed. */
  _parseComplete() {
    const t = this._callback;
    this._callback = null, this._batchIndex = 0, t.call(this, this.textures);
  }
  /** Begin the next batch of textures. */
  _nextBatch() {
    this._processFrames(this._batchIndex * Ys.BATCH_SIZE), this._batchIndex++, setTimeout(() => {
      this._batchIndex * Ys.BATCH_SIZE < this._frameKeys.length ? this._nextBatch() : (this._processAnimations(), this._parseComplete());
    }, 0);
  }
  /**
   * Destroy Spritesheet and don't use after this.
   * @param {boolean} [destroyBase=false] - Whether to destroy the base texture as well
   */
  destroy(t = !1) {
    for (const e in this.textures)
      this.textures[e].destroy();
    this._frames = null, this._frameKeys = null, this.data = null, this.textures = null, t && (this._texture?.destroy(), this.textureSource.destroy()), this._texture = null, this.textureSource = null, this.linkedSheets = [];
  }
};
Jh.BATCH_SIZE = 1e3;
let Qo = Jh;
const xd = [
  "jpg",
  "png",
  "jpeg",
  "avif",
  "webp",
  "basis",
  "etc2",
  "bc7",
  "bc6h",
  "bc5",
  "bc4",
  "bc3",
  "bc2",
  "bc1",
  "eac",
  "astc"
];
function tl(i, t, e) {
  const s = {};
  if (i.forEach((r) => {
    s[r] = t;
  }), Object.keys(t.textures).forEach((r) => {
    s[`${t.cachePrefix}${r}`] = t.textures[r];
  }), !e) {
    const r = vt.dirname(i[0]);
    t.linkedSheets.forEach((n, o) => {
      const a = tl([`${r}/${t.data.meta.related_multi_packs[o]}`], n, !0);
      Object.assign(s, a);
    });
  }
  return s;
}
const bd = {
  extension: F.Asset,
  /** Handle the caching of the related Spritesheet Textures */
  cache: {
    test: (i) => i instanceof Qo,
    getCacheableAssets: (i, t) => tl(i, t, !1)
  },
  /** Resolve the resolution of the asset. */
  resolver: {
    extension: {
      type: F.ResolveParser,
      name: "resolveSpritesheet"
    },
    test: (i) => {
      const e = i.split("?")[0].split("."), s = e.pop(), r = e.pop();
      return s === "json" && xd.includes(r);
    },
    parse: (i) => {
      const t = i.split(".");
      return {
        resolution: parseFloat(as.RETINA_PREFIX.exec(i)?.[1] ?? "1"),
        format: t[t.length - 2],
        src: i
      };
    }
  },
  /**
   * Loader plugin that parses sprite sheets!
   * once the JSON has been loaded this checks to see if the JSON is spritesheet data.
   * If it is, we load the spritesheets image and parse the data into Spritesheet
   * All textures in the sprite sheet are then added to the cache
   */
  loader: {
    /** used for deprecation purposes */
    name: "spritesheetLoader",
    id: "spritesheet",
    extension: {
      type: F.LoadParser,
      priority: Me.Normal,
      name: "spritesheetLoader"
    },
    async testParse(i, t) {
      return vt.extname(t.src).toLowerCase() === ".json" && !!i.frames;
    },
    async parse(i, t, e) {
      const {
        texture: s,
        // if user need to use preloaded texture
        imageFilename: r,
        // if user need to use custom filename (not from jsonFile.meta.image)
        textureOptions: n,
        // if user need to set texture options on texture
        cachePrefix: o
        // if user need to use custom cache prefix
      } = t?.data ?? {};
      let a = vt.dirname(t.src);
      a && a.lastIndexOf("/") !== a.length - 1 && (a += "/");
      let h;
      if (s instanceof O)
        h = s;
      else {
        const u = yn(a + (r ?? i.meta.image), t.src);
        h = (await e.load([{ src: u, data: n }]))[u];
      }
      const l = new Qo({
        texture: h.source,
        data: i,
        cachePrefix: o
      });
      await l.parse();
      const c = i?.meta?.related_multi_packs;
      if (Array.isArray(c)) {
        const u = [];
        for (const d of c) {
          if (typeof d != "string")
            continue;
          let _ = a + d;
          t.data?.ignoreMultiPack || (_ = yn(_, t.src), u.push(e.load({
            src: _,
            data: {
              textureOptions: n,
              ignoreMultiPack: !0
            }
          })));
        }
        const f = await Promise.all(u);
        l.linkedSheets = f, f.forEach((d) => {
          d.linkedSheets = [l].concat(l.linkedSheets.filter((_) => _ !== d));
        });
      }
      return l;
    },
    async unload(i, t, e) {
      await e.unload(i.textureSource._sourceOrigin), i.destroy(!1);
    }
  }
};
pt.add(bd);
const Lr = /* @__PURE__ */ Object.create(null), Jo = /* @__PURE__ */ Object.create(null);
function Qn(i, t) {
  let e = Jo[i];
  return e === void 0 && (Lr[t] === void 0 && (Lr[t] = 1), Jo[i] = e = Lr[t]++), e;
}
let Ii;
function el() {
  return (!Ii || Ii?.isContextLost()) && (Ii = q.get().createCanvas().getContext("webgl", {})), Ii;
}
let Ri;
function wd() {
  if (!Ri) {
    Ri = "mediump";
    const i = el();
    i && i.getShaderPrecisionFormat && (Ri = i.getShaderPrecisionFormat(i.FRAGMENT_SHADER, i.HIGH_FLOAT).precision ? "highp" : "mediump");
  }
  return Ri;
}
function vd(i, t, e) {
  return t ? i : e ? (i = i.replace("out vec4 finalColor;", ""), `

        #ifdef GL_ES // This checks if it is WebGL1
        #define in varying
        #define finalColor gl_FragColor
        #define texture texture2D
        #endif
        ${i}
        `) : `

        #ifdef GL_ES // This checks if it is WebGL1
        #define in attribute
        #define out varying
        #endif
        ${i}
        `;
}
function Ad(i, t, e) {
  const s = e ? t.maxSupportedFragmentPrecision : t.maxSupportedVertexPrecision;
  if (i.substring(0, 9) !== "precision") {
    let r = e ? t.requestedFragmentPrecision : t.requestedVertexPrecision;
    return r === "highp" && s !== "highp" && (r = "mediump"), `precision ${r} float;
${i}`;
  } else if (s !== "highp" && i.substring(0, 15) === "precision highp")
    return i.replace("precision highp", "precision mediump");
  return i;
}
function Sd(i, t) {
  return t ? `#version 300 es
${i}` : i;
}
const Td = {}, Cd = {};
function Pd(i, { name: t = "pixi-program" }, e = !0) {
  t = t.replace(/\s+/g, "-"), t += e ? "-fragment" : "-vertex";
  const s = e ? Td : Cd;
  return s[t] ? (s[t]++, t += `-${s[t]}`) : s[t] = 1, i.indexOf("#define SHADER_NAME") !== -1 ? i : `${`#define SHADER_NAME ${t}`}
${i}`;
}
function Md(i, t) {
  return t ? i.replace("#version 300 es", "") : i;
}
const Dr = {
  // strips any version headers..
  stripVersion: Md,
  // adds precision string if not already present
  ensurePrecision: Ad,
  // add some defines if WebGL1 to make it more compatible with WebGL2 shaders
  addProgramDefines: vd,
  // add the program name to the shader
  setProgramName: Pd,
  // add the version string to the shader header
  insertVersion: Sd
}, Ds = /* @__PURE__ */ Object.create(null), sl = class xn {
  /**
   * Creates a shiny new GlProgram. Used by WebGL renderer.
   * @param options - The options for the program.
   */
  constructor(t) {
    t = { ...xn.defaultOptions, ...t };
    const e = t.fragment.indexOf("#version 300 es") !== -1, s = {
      stripVersion: e,
      ensurePrecision: {
        requestedFragmentPrecision: t.preferredFragmentPrecision,
        requestedVertexPrecision: t.preferredVertexPrecision,
        maxSupportedVertexPrecision: "highp",
        maxSupportedFragmentPrecision: wd()
      },
      setProgramName: {
        name: t.name
      },
      addProgramDefines: e,
      insertVersion: e
    };
    let r = t.fragment, n = t.vertex;
    Object.keys(Dr).forEach((o) => {
      const a = s[o];
      r = Dr[o](r, a, !0), n = Dr[o](n, a, !1);
    }), this.fragment = r, this.vertex = n, this.transformFeedbackVaryings = t.transformFeedbackVaryings, this._key = Qn(`${this.vertex}:${this.fragment}`, "gl-program");
  }
  /** destroys the program */
  destroy() {
    this.fragment = null, this.vertex = null, this._attributeData = null, this._uniformData = null, this._uniformBlockData = null, this.transformFeedbackVaryings = null, Ds[this._cacheKey] = null;
  }
  /**
   * Helper function that creates a program for a given source.
   * It will check the program cache if the program has already been created.
   * If it has that one will be returned, if not a new one will be created and cached.
   * @param options - The options for the program.
   * @returns A program using the same source
   */
  static from(t) {
    const e = `${t.vertex}:${t.fragment}`;
    return Ds[e] || (Ds[e] = new xn(t), Ds[e]._cacheKey = e), Ds[e];
  }
};
sl.defaultOptions = {
  preferredVertexPrecision: "highp",
  preferredFragmentPrecision: "mediump"
};
let il = sl;
const ta = {
  uint8x2: { size: 2, stride: 2, normalised: !1 },
  uint8x4: { size: 4, stride: 4, normalised: !1 },
  sint8x2: { size: 2, stride: 2, normalised: !1 },
  sint8x4: { size: 4, stride: 4, normalised: !1 },
  unorm8x2: { size: 2, stride: 2, normalised: !0 },
  unorm8x4: { size: 4, stride: 4, normalised: !0 },
  snorm8x2: { size: 2, stride: 2, normalised: !0 },
  snorm8x4: { size: 4, stride: 4, normalised: !0 },
  uint16x2: { size: 2, stride: 4, normalised: !1 },
  uint16x4: { size: 4, stride: 8, normalised: !1 },
  sint16x2: { size: 2, stride: 4, normalised: !1 },
  sint16x4: { size: 4, stride: 8, normalised: !1 },
  unorm16x2: { size: 2, stride: 4, normalised: !0 },
  unorm16x4: { size: 4, stride: 8, normalised: !0 },
  snorm16x2: { size: 2, stride: 4, normalised: !0 },
  snorm16x4: { size: 4, stride: 8, normalised: !0 },
  float16x2: { size: 2, stride: 4, normalised: !1 },
  float16x4: { size: 4, stride: 8, normalised: !1 },
  float32: { size: 1, stride: 4, normalised: !1 },
  float32x2: { size: 2, stride: 8, normalised: !1 },
  float32x3: { size: 3, stride: 12, normalised: !1 },
  float32x4: { size: 4, stride: 16, normalised: !1 },
  uint32: { size: 1, stride: 4, normalised: !1 },
  uint32x2: { size: 2, stride: 8, normalised: !1 },
  uint32x3: { size: 3, stride: 12, normalised: !1 },
  uint32x4: { size: 4, stride: 16, normalised: !1 },
  sint32: { size: 1, stride: 4, normalised: !1 },
  sint32x2: { size: 2, stride: 8, normalised: !1 },
  sint32x3: { size: 3, stride: 12, normalised: !1 },
  sint32x4: { size: 4, stride: 16, normalised: !1 }
};
function kd(i) {
  return ta[i] ?? ta.float32;
}
const Ed = {
  f32: "float32",
  "vec2<f32>": "float32x2",
  "vec3<f32>": "float32x3",
  "vec4<f32>": "float32x4",
  vec2f: "float32x2",
  vec3f: "float32x3",
  vec4f: "float32x4",
  i32: "sint32",
  "vec2<i32>": "sint32x2",
  "vec3<i32>": "sint32x3",
  "vec4<i32>": "sint32x4",
  u32: "uint32",
  "vec2<u32>": "uint32x2",
  "vec3<u32>": "uint32x3",
  "vec4<u32>": "uint32x4",
  bool: "uint32",
  "vec2<bool>": "uint32x2",
  "vec3<bool>": "uint32x3",
  "vec4<bool>": "uint32x4"
};
function Id({ source: i, entryPoint: t }) {
  const e = {}, s = i.indexOf(`fn ${t}`);
  if (s !== -1) {
    const r = i.indexOf("->", s);
    if (r !== -1) {
      const n = i.substring(s, r), o = /@location\((\d+)\)\s+([a-zA-Z0-9_]+)\s*:\s*([a-zA-Z0-9_<>]+)(?:,|\s|$)/g;
      let a;
      for (; (a = o.exec(n)) !== null; ) {
        const h = Ed[a[3]] ?? "float32";
        e[a[2]] = {
          location: parseInt(a[1], 10),
          format: h,
          stride: kd(h).stride,
          offset: 0,
          instance: !1,
          start: 0
        };
      }
    }
  }
  return e;
}
function zr(i) {
  const t = /(^|[^/])@(group|binding)\(\d+\)[^;]+;/g, e = /@group\((\d+)\)/, s = /@binding\((\d+)\)/, r = /var(<[^>]+>)? (\w+)/, n = /:\s*(\w+)/, o = /struct\s+(\w+)\s*{([^}]+)}/g, a = /(\w+)\s*:\s*([\w\<\>]+)/g, h = /struct\s+(\w+)/, l = i.match(t)?.map((u) => ({
    group: parseInt(u.match(e)[1], 10),
    binding: parseInt(u.match(s)[1], 10),
    name: u.match(r)[2],
    isUniform: u.match(r)[1] === "<uniform>",
    type: u.match(n)[1]
  }));
  if (!l)
    return {
      groups: [],
      structs: []
    };
  const c = i.match(o)?.map((u) => {
    const f = u.match(h)[1], d = u.match(a).reduce((_, p) => {
      const [m, g] = p.split(":");
      return _[m.trim()] = g.trim(), _;
    }, {});
    return d ? { name: f, members: d } : null;
  }).filter(({ name: u }) => l.some((f) => f.type === u)) ?? [];
  return {
    groups: l,
    structs: c
  };
}
var Xs = /* @__PURE__ */ ((i) => (i[i.VERTEX = 1] = "VERTEX", i[i.FRAGMENT = 2] = "FRAGMENT", i[i.COMPUTE = 4] = "COMPUTE", i))(Xs || {});
function Rd({ groups: i }) {
  const t = [];
  for (let e = 0; e < i.length; e++) {
    const s = i[e];
    t[s.group] || (t[s.group] = []), s.isUniform ? t[s.group].push({
      binding: s.binding,
      visibility: Xs.VERTEX | Xs.FRAGMENT,
      buffer: {
        type: "uniform"
      }
    }) : s.type === "sampler" ? t[s.group].push({
      binding: s.binding,
      visibility: Xs.FRAGMENT,
      sampler: {
        type: "filtering"
      }
    }) : s.type === "texture_2d" && t[s.group].push({
      binding: s.binding,
      visibility: Xs.FRAGMENT,
      texture: {
        sampleType: "float",
        viewDimension: "2d",
        multisampled: !1
      }
    });
  }
  return t;
}
function Bd({ groups: i }) {
  const t = [];
  for (let e = 0; e < i.length; e++) {
    const s = i[e];
    t[s.group] || (t[s.group] = {}), t[s.group][s.name] = s.binding;
  }
  return t;
}
function Fd(i, t) {
  const e = /* @__PURE__ */ new Set(), s = /* @__PURE__ */ new Set(), r = [...i.structs, ...t.structs].filter((o) => e.has(o.name) ? !1 : (e.add(o.name), !0)), n = [...i.groups, ...t.groups].filter((o) => {
    const a = `${o.name}-${o.binding}`;
    return s.has(a) ? !1 : (s.add(a), !0);
  });
  return { structs: r, groups: n };
}
const zs = /* @__PURE__ */ Object.create(null);
class pr {
  /**
   * Create a new GpuProgram
   * @param options - The options for the gpu program
   */
  constructor(t) {
    this._layoutKey = 0, this._attributeLocationsKey = 0;
    const { fragment: e, vertex: s, layout: r, gpuLayout: n, name: o } = t;
    if (this.name = o, this.fragment = e, this.vertex = s, e.source === s.source) {
      const a = zr(e.source);
      this.structsAndGroups = a;
    } else {
      const a = zr(s.source), h = zr(e.source);
      this.structsAndGroups = Fd(a, h);
    }
    this.layout = r ?? Bd(this.structsAndGroups), this.gpuLayout = n ?? Rd(this.structsAndGroups), this.autoAssignGlobalUniforms = this.layout[0]?.globalUniforms !== void 0, this.autoAssignLocalUniforms = this.layout[1]?.localUniforms !== void 0, this._generateProgramKey();
  }
  // TODO maker this pure
  _generateProgramKey() {
    const { vertex: t, fragment: e } = this, s = t.source + e.source + t.entryPoint + e.entryPoint;
    this._layoutKey = Qn(s, "program");
  }
  get attributeData() {
    return this._attributeData ?? (this._attributeData = Id(this.vertex)), this._attributeData;
  }
  /** destroys the program */
  destroy() {
    this.gpuLayout = null, this.layout = null, this.structsAndGroups = null, this.fragment = null, this.vertex = null, zs[this._cacheKey] = null;
  }
  /**
   * Helper function that creates a program for a given source.
   * It will check the program cache if the program has already been created.
   * If it has that one will be returned, if not a new one will be created and cached.
   * @param options - The options for the program.
   * @returns A program using the same source
   */
  static from(t) {
    const e = `${t.vertex.source}:${t.fragment.source}:${t.fragment.entryPoint}:${t.vertex.entryPoint}`;
    return zs[e] || (zs[e] = new pr(t), zs[e]._cacheKey = e), zs[e];
  }
}
const rl = [
  "f32",
  "i32",
  "vec2<f32>",
  "vec3<f32>",
  "vec4<f32>",
  "mat2x2<f32>",
  "mat3x3<f32>",
  "mat4x4<f32>",
  "mat3x2<f32>",
  "mat4x2<f32>",
  "mat2x3<f32>",
  "mat4x3<f32>",
  "mat2x4<f32>",
  "mat3x4<f32>",
  "vec2<i32>",
  "vec3<i32>",
  "vec4<i32>"
], Od = rl.reduce((i, t) => (i[t] = !0, i), {});
function Ld(i, t) {
  switch (i) {
    case "f32":
      return 0;
    case "vec2<f32>":
      return new Float32Array(2 * t);
    case "vec3<f32>":
      return new Float32Array(3 * t);
    case "vec4<f32>":
      return new Float32Array(4 * t);
    case "mat2x2<f32>":
      return new Float32Array([
        1,
        0,
        0,
        1
      ]);
    case "mat3x3<f32>":
      return new Float32Array([
        1,
        0,
        0,
        0,
        1,
        0,
        0,
        0,
        1
      ]);
    case "mat4x4<f32>":
      return new Float32Array([
        1,
        0,
        0,
        0,
        0,
        1,
        0,
        0,
        0,
        0,
        1,
        0,
        0,
        0,
        0,
        1
      ]);
  }
  return null;
}
const nl = class ol {
  /**
   * Create a new Uniform group
   * @param uniformStructures - The structures of the uniform group
   * @param options - The optional parameters of this uniform group
   */
  constructor(t, e) {
    this._touched = 0, this.uid = ot("uniform"), this._resourceType = "uniformGroup", this._resourceId = ot("resource"), this.isUniformGroup = !0, this._dirtyId = 0, this.destroyed = !1, e = { ...ol.defaultOptions, ...e }, this.uniformStructures = t;
    const s = {};
    for (const r in t) {
      const n = t[r];
      if (n.name = r, n.size = n.size ?? 1, !Od[n.type]) {
        const o = n.type.match(/^array<(\w+(?:<\w+>)?),\s*(\d+)>$/);
        if (o) {
          const [, a, h] = o;
          throw new Error(
            `Uniform type ${n.type} is not supported. Use type: '${a}', size: ${h} instead.`
          );
        }
        throw new Error(`Uniform type ${n.type} is not supported. Supported uniform types are: ${rl.join(", ")}`);
      }
      n.value ?? (n.value = Ld(n.type, n.size)), s[r] = n.value;
    }
    this.uniforms = s, this._dirtyId = 1, this.ubo = e.ubo, this.isStatic = e.isStatic, this._signature = Qn(Object.keys(s).map(
      (r) => `${r}-${t[r].type}`
    ).join("-"), "uniform-group");
  }
  /** Call this if you want the uniform groups data to be uploaded to the GPU only useful if `isStatic` is true. */
  update() {
    this._dirtyId++;
  }
};
nl.defaultOptions = {
  /** if true the UniformGroup is handled as an Uniform buffer object. */
  ubo: !1,
  /** if true, then you are responsible for when the data is uploaded to the GPU by calling `update()` */
  isStatic: !1
};
let al = nl;
class Hi {
  /**
   * Create a new instance eof the Bind Group.
   * @param resources - The resources that are bound together for use by a shader.
   */
  constructor(t) {
    this.resources = /* @__PURE__ */ Object.create(null), this._dirty = !0;
    let e = 0;
    for (const s in t) {
      const r = t[s];
      this.setResource(r, e++);
    }
    this._updateKey();
  }
  /**
   * Updates the key if its flagged as dirty. This is used internally to
   * match this bind group to a WebGPU BindGroup.
   * @internal
   */
  _updateKey() {
    if (!this._dirty)
      return;
    this._dirty = !1;
    const t = [];
    let e = 0;
    for (const s in this.resources)
      t[e++] = this.resources[s]._resourceId;
    this._key = t.join("|");
  }
  /**
   * Set a resource at a given index. this function will
   * ensure that listeners will be removed from the current resource
   * and added to the new resource.
   * @param resource - The resource to set.
   * @param index - The index to set the resource at.
   */
  setResource(t, e) {
    const s = this.resources[e];
    t !== s && (s && t.off?.("change", this.onResourceChange, this), t.on?.("change", this.onResourceChange, this), this.resources[e] = t, this._dirty = !0);
  }
  /**
   * Returns the resource at the current specified index.
   * @param index - The index of the resource to get.
   * @returns - The resource at the specified index.
   */
  getResource(t) {
    return this.resources[t];
  }
  /**
   * Used internally to 'touch' each resource, to ensure that the GC
   * knows that all resources in this bind group are still being used.
   * @param tick - The current tick.
   * @internal
   */
  _touch(t) {
    const e = this.resources;
    for (const s in e)
      e[s]._touched = t;
  }
  /** Destroys this bind group and removes all listeners. */
  destroy() {
    const t = this.resources;
    for (const e in t)
      t[e]?.off?.("change", this.onResourceChange, this);
    this.resources = null;
  }
  onResourceChange(t) {
    if (this._dirty = !0, t.destroyed) {
      const e = this.resources;
      for (const s in e)
        e[s] === t && (e[s] = null);
    } else
      this._updateKey();
  }
}
var bn = /* @__PURE__ */ ((i) => (i[i.WEBGL = 1] = "WEBGL", i[i.WEBGPU = 2] = "WEBGPU", i[i.BOTH = 3] = "BOTH", i))(bn || {});
class Jn extends Pt {
  constructor(t) {
    super(), this.uid = ot("shader"), this._uniformBindMap = /* @__PURE__ */ Object.create(null), this._ownedBindGroups = [];
    let {
      gpuProgram: e,
      glProgram: s,
      groups: r,
      resources: n,
      compatibleRenderers: o,
      groupMap: a
    } = t;
    this.gpuProgram = e, this.glProgram = s, o === void 0 && (o = 0, e && (o |= bn.WEBGPU), s && (o |= bn.WEBGL)), this.compatibleRenderers = o;
    const h = {};
    if (!n && !r && (n = {}), n && r)
      throw new Error("[Shader] Cannot have both resources and groups");
    if (!e && r && !a)
      throw new Error("[Shader] No group map or WebGPU shader provided - consider using resources instead.");
    if (!e && r && a)
      for (const l in a)
        for (const c in a[l]) {
          const u = a[l][c];
          h[u] = {
            group: l,
            binding: c,
            name: u
          };
        }
    else if (e && r && !a) {
      const l = e.structsAndGroups.groups;
      a = {}, l.forEach((c) => {
        a[c.group] = a[c.group] || {}, a[c.group][c.binding] = c.name, h[c.name] = c;
      });
    } else if (n) {
      r = {}, a = {}, e && e.structsAndGroups.groups.forEach((u) => {
        a[u.group] = a[u.group] || {}, a[u.group][u.binding] = u.name, h[u.name] = u;
      });
      let l = 0;
      for (const c in n)
        h[c] || (r[99] || (r[99] = new Hi(), this._ownedBindGroups.push(r[99])), h[c] = { group: 99, binding: l, name: c }, a[99] = a[99] || {}, a[99][l] = c, l++);
      for (const c in n) {
        const u = c;
        let f = n[c];
        !f.source && !f._resourceType && (f = new al(f));
        const d = h[u];
        d && (r[d.group] || (r[d.group] = new Hi(), this._ownedBindGroups.push(r[d.group])), r[d.group].setResource(f, d.binding));
      }
    }
    this.groups = r, this._uniformBindMap = a, this.resources = this._buildResourceAccessor(r, h);
  }
  /**
   * Sometimes a resource group will be provided later (for example global uniforms)
   * In such cases, this method can be used to let the shader know about the group.
   * @param name - the name of the resource group
   * @param groupIndex - the index of the group (should match the webGPU shader group location)
   * @param bindIndex - the index of the bind point (should match the webGPU shader bind point)
   */
  addResource(t, e, s) {
    var r, n;
    (r = this._uniformBindMap)[e] || (r[e] = {}), (n = this._uniformBindMap[e])[s] || (n[s] = t), this.groups[e] || (this.groups[e] = new Hi(), this._ownedBindGroups.push(this.groups[e]));
  }
  _buildResourceAccessor(t, e) {
    const s = {};
    for (const r in e) {
      const n = e[r];
      Object.defineProperty(s, n.name, {
        get() {
          return t[n.group].getResource(n.binding);
        },
        set(o) {
          t[n.group].setResource(o, n.binding);
        }
      });
    }
    return s;
  }
  /**
   * Use to destroy the shader when its not longer needed.
   * It will destroy the resources and remove listeners.
   * @param destroyPrograms - if the programs should be destroyed as well.
   * Make sure its not being used by other shaders!
   */
  destroy(t = !1) {
    this.emit("destroy", this), t && (this.gpuProgram?.destroy(), this.glProgram?.destroy()), this.gpuProgram = null, this.glProgram = null, this.removeAllListeners(), this._uniformBindMap = null, this._ownedBindGroups.forEach((e) => {
      e.destroy();
    }), this._ownedBindGroups = null, this.resources = null, this.groups = null;
  }
  static from(t) {
    const { gpu: e, gl: s, ...r } = t;
    let n, o;
    return e && (n = pr.from(e)), s && (o = il.from(s)), new Jn({
      gpuProgram: n,
      glProgram: o,
      ...r
    });
  }
}
const wn = [];
pt.handleByNamedList(F.Environment, wn);
async function Dd(i) {
  if (!i)
    for (let t = 0; t < wn.length; t++) {
      const e = wn[t];
      if (e.value.test()) {
        await e.value.load();
        return;
      }
    }
}
let Gs;
function zd() {
  if (typeof Gs == "boolean")
    return Gs;
  try {
    Gs = new Function("param1", "param2", "param3", "return param1[param2] === param3;")({ a: "b" }, "a", "b") === !0;
  } catch {
    Gs = !1;
  }
  return Gs;
}
function ea(i, t, e = 2) {
  const s = t && t.length, r = s ? t[0] * e : i.length;
  let n = hl(i, 0, r, e, !0);
  const o = [];
  if (!n || n.next === n.prev) return o;
  let a, h, l;
  if (s && (n = Nd(i, t, n, e)), i.length > 80 * e) {
    a = i[0], h = i[1];
    let c = a, u = h;
    for (let f = e; f < r; f += e) {
      const d = i[f], _ = i[f + 1];
      d < a && (a = d), _ < h && (h = _), d > c && (c = d), _ > u && (u = _);
    }
    l = Math.max(c - a, u - h), l = l !== 0 ? 32767 / l : 0;
  }
  return ai(n, o, e, a, h, l, 0), o;
}
function hl(i, t, e, s, r) {
  let n;
  if (r === tf(i, t, e, s) > 0)
    for (let o = t; o < e; o += s) n = sa(o / s | 0, i[o], i[o + 1], n);
  else
    for (let o = e - s; o >= t; o -= s) n = sa(o / s | 0, i[o], i[o + 1], n);
  return n && Ps(n, n.next) && (li(n), n = n.next), n;
}
function ns(i, t) {
  if (!i) return i;
  t || (t = i);
  let e = i, s;
  do
    if (s = !1, !e.steiner && (Ps(e, e.next) || it(e.prev, e, e.next) === 0)) {
      if (li(e), e = t = e.prev, e === e.next) break;
      s = !0;
    } else
      e = e.next;
  while (s || e !== t);
  return t;
}
function ai(i, t, e, s, r, n, o) {
  if (!i) return;
  !o && n && jd(i, s, r, n);
  let a = i;
  for (; i.prev !== i.next; ) {
    const h = i.prev, l = i.next;
    if (n ? Ud(i, s, r, n) : Gd(i)) {
      t.push(h.i, i.i, l.i), li(i), i = l.next, a = l.next;
      continue;
    }
    if (i = l, i === a) {
      o ? o === 1 ? (i = Wd(ns(i), t), ai(i, t, e, s, r, n, 2)) : o === 2 && Vd(i, t, e, s, r, n) : ai(ns(i), t, e, s, r, n, 1);
      break;
    }
  }
}
function Gd(i) {
  const t = i.prev, e = i, s = i.next;
  if (it(t, e, s) >= 0) return !1;
  const r = t.x, n = e.x, o = s.x, a = t.y, h = e.y, l = s.y, c = Math.min(r, n, o), u = Math.min(a, h, l), f = Math.max(r, n, o), d = Math.max(a, h, l);
  let _ = s.next;
  for (; _ !== t; ) {
    if (_.x >= c && _.x <= f && _.y >= u && _.y <= d && js(r, a, n, h, o, l, _.x, _.y) && it(_.prev, _, _.next) >= 0) return !1;
    _ = _.next;
  }
  return !0;
}
function Ud(i, t, e, s) {
  const r = i.prev, n = i, o = i.next;
  if (it(r, n, o) >= 0) return !1;
  const a = r.x, h = n.x, l = o.x, c = r.y, u = n.y, f = o.y, d = Math.min(a, h, l), _ = Math.min(c, u, f), p = Math.max(a, h, l), m = Math.max(c, u, f), g = vn(d, _, t, e, s), y = vn(p, m, t, e, s);
  let x = i.prevZ, b = i.nextZ;
  for (; x && x.z >= g && b && b.z <= y; ) {
    if (x.x >= d && x.x <= p && x.y >= _ && x.y <= m && x !== r && x !== o && js(a, c, h, u, l, f, x.x, x.y) && it(x.prev, x, x.next) >= 0 || (x = x.prevZ, b.x >= d && b.x <= p && b.y >= _ && b.y <= m && b !== r && b !== o && js(a, c, h, u, l, f, b.x, b.y) && it(b.prev, b, b.next) >= 0)) return !1;
    b = b.nextZ;
  }
  for (; x && x.z >= g; ) {
    if (x.x >= d && x.x <= p && x.y >= _ && x.y <= m && x !== r && x !== o && js(a, c, h, u, l, f, x.x, x.y) && it(x.prev, x, x.next) >= 0) return !1;
    x = x.prevZ;
  }
  for (; b && b.z <= y; ) {
    if (b.x >= d && b.x <= p && b.y >= _ && b.y <= m && b !== r && b !== o && js(a, c, h, u, l, f, b.x, b.y) && it(b.prev, b, b.next) >= 0) return !1;
    b = b.nextZ;
  }
  return !0;
}
function Wd(i, t) {
  let e = i;
  do {
    const s = e.prev, r = e.next.next;
    !Ps(s, r) && cl(s, e, e.next, r) && hi(s, r) && hi(r, s) && (t.push(s.i, e.i, r.i), li(e), li(e.next), e = i = r), e = e.next;
  } while (e !== i);
  return ns(e);
}
function Vd(i, t, e, s, r, n) {
  let o = i;
  do {
    let a = o.next.next;
    for (; a !== o.prev; ) {
      if (o.i !== a.i && Zd(o, a)) {
        let h = ul(o, a);
        o = ns(o, o.next), h = ns(h, h.next), ai(o, t, e, s, r, n, 0), ai(h, t, e, s, r, n, 0);
        return;
      }
      a = a.next;
    }
    o = o.next;
  } while (o !== i);
}
function Nd(i, t, e, s) {
  const r = [];
  for (let n = 0, o = t.length; n < o; n++) {
    const a = t[n] * s, h = n < o - 1 ? t[n + 1] * s : i.length, l = hl(i, a, h, s, !1);
    l === l.next && (l.steiner = !0), r.push(Kd(l));
  }
  r.sort(Hd);
  for (let n = 0; n < r.length; n++)
    e = $d(r[n], e);
  return e;
}
function Hd(i, t) {
  let e = i.x - t.x;
  if (e === 0 && (e = i.y - t.y, e === 0)) {
    const s = (i.next.y - i.y) / (i.next.x - i.x), r = (t.next.y - t.y) / (t.next.x - t.x);
    e = s - r;
  }
  return e;
}
function $d(i, t) {
  const e = Yd(i, t);
  if (!e)
    return t;
  const s = ul(e, i);
  return ns(s, s.next), ns(e, e.next);
}
function Yd(i, t) {
  let e = t;
  const s = i.x, r = i.y;
  let n = -1 / 0, o;
  if (Ps(i, e)) return e;
  do {
    if (Ps(i, e.next)) return e.next;
    if (r <= e.y && r >= e.next.y && e.next.y !== e.y) {
      const u = e.x + (r - e.y) * (e.next.x - e.x) / (e.next.y - e.y);
      if (u <= s && u > n && (n = u, o = e.x < e.next.x ? e : e.next, u === s))
        return o;
    }
    e = e.next;
  } while (e !== t);
  if (!o) return null;
  const a = o, h = o.x, l = o.y;
  let c = 1 / 0;
  e = o;
  do {
    if (s >= e.x && e.x >= h && s !== e.x && ll(r < l ? s : n, r, h, l, r < l ? n : s, r, e.x, e.y)) {
      const u = Math.abs(r - e.y) / (s - e.x);
      hi(e, i) && (u < c || u === c && (e.x > o.x || e.x === o.x && Xd(o, e))) && (o = e, c = u);
    }
    e = e.next;
  } while (e !== a);
  return o;
}
function Xd(i, t) {
  return it(i.prev, i, t.prev) < 0 && it(t.next, i, i.next) < 0;
}
function jd(i, t, e, s) {
  let r = i;
  do
    r.z === 0 && (r.z = vn(r.x, r.y, t, e, s)), r.prevZ = r.prev, r.nextZ = r.next, r = r.next;
  while (r !== i);
  r.prevZ.nextZ = null, r.prevZ = null, qd(r);
}
function qd(i) {
  let t, e = 1;
  do {
    let s = i, r;
    i = null;
    let n = null;
    for (t = 0; s; ) {
      t++;
      let o = s, a = 0;
      for (let l = 0; l < e && (a++, o = o.nextZ, !!o); l++)
        ;
      let h = e;
      for (; a > 0 || h > 0 && o; )
        a !== 0 && (h === 0 || !o || s.z <= o.z) ? (r = s, s = s.nextZ, a--) : (r = o, o = o.nextZ, h--), n ? n.nextZ = r : i = r, r.prevZ = n, n = r;
      s = o;
    }
    n.nextZ = null, e *= 2;
  } while (t > 1);
  return i;
}
function vn(i, t, e, s, r) {
  return i = (i - e) * r | 0, t = (t - s) * r | 0, i = (i | i << 8) & 16711935, i = (i | i << 4) & 252645135, i = (i | i << 2) & 858993459, i = (i | i << 1) & 1431655765, t = (t | t << 8) & 16711935, t = (t | t << 4) & 252645135, t = (t | t << 2) & 858993459, t = (t | t << 1) & 1431655765, i | t << 1;
}
function Kd(i) {
  let t = i, e = i;
  do
    (t.x < e.x || t.x === e.x && t.y < e.y) && (e = t), t = t.next;
  while (t !== i);
  return e;
}
function ll(i, t, e, s, r, n, o, a) {
  return (r - o) * (t - a) >= (i - o) * (n - a) && (i - o) * (s - a) >= (e - o) * (t - a) && (e - o) * (n - a) >= (r - o) * (s - a);
}
function js(i, t, e, s, r, n, o, a) {
  return !(i === o && t === a) && ll(i, t, e, s, r, n, o, a);
}
function Zd(i, t) {
  return i.next.i !== t.i && i.prev.i !== t.i && !Qd(i, t) && // doesn't intersect other edges
  (hi(i, t) && hi(t, i) && Jd(i, t) && // locally visible
  (it(i.prev, i, t.prev) || it(i, t.prev, t)) || // does not create opposite-facing sectors
  Ps(i, t) && it(i.prev, i, i.next) > 0 && it(t.prev, t, t.next) > 0);
}
function it(i, t, e) {
  return (t.y - i.y) * (e.x - t.x) - (t.x - i.x) * (e.y - t.y);
}
function Ps(i, t) {
  return i.x === t.x && i.y === t.y;
}
function cl(i, t, e, s) {
  const r = Fi(it(i, t, e)), n = Fi(it(i, t, s)), o = Fi(it(e, s, i)), a = Fi(it(e, s, t));
  return !!(r !== n && o !== a || r === 0 && Bi(i, e, t) || n === 0 && Bi(i, s, t) || o === 0 && Bi(e, i, s) || a === 0 && Bi(e, t, s));
}
function Bi(i, t, e) {
  return t.x <= Math.max(i.x, e.x) && t.x >= Math.min(i.x, e.x) && t.y <= Math.max(i.y, e.y) && t.y >= Math.min(i.y, e.y);
}
function Fi(i) {
  return i > 0 ? 1 : i < 0 ? -1 : 0;
}
function Qd(i, t) {
  let e = i;
  do {
    if (e.i !== i.i && e.next.i !== i.i && e.i !== t.i && e.next.i !== t.i && cl(e, e.next, i, t)) return !0;
    e = e.next;
  } while (e !== i);
  return !1;
}
function hi(i, t) {
  return it(i.prev, i, i.next) < 0 ? it(i, t, i.next) >= 0 && it(i, i.prev, t) >= 0 : it(i, t, i.prev) < 0 || it(i, i.next, t) < 0;
}
function Jd(i, t) {
  let e = i, s = !1;
  const r = (i.x + t.x) / 2, n = (i.y + t.y) / 2;
  do
    e.y > n != e.next.y > n && e.next.y !== e.y && r < (e.next.x - e.x) * (n - e.y) / (e.next.y - e.y) + e.x && (s = !s), e = e.next;
  while (e !== i);
  return s;
}
function ul(i, t) {
  const e = An(i.i, i.x, i.y), s = An(t.i, t.x, t.y), r = i.next, n = t.prev;
  return i.next = t, t.prev = i, e.next = r, r.prev = e, s.next = e, e.prev = s, n.next = s, s.prev = n, s;
}
function sa(i, t, e, s) {
  const r = An(i, t, e);
  return s ? (r.next = s.next, r.prev = s, s.next.prev = r, s.next = r) : (r.prev = r, r.next = r), r;
}
function li(i) {
  i.next.prev = i.prev, i.prev.next = i.next, i.prevZ && (i.prevZ.nextZ = i.nextZ), i.nextZ && (i.nextZ.prevZ = i.prevZ);
}
function An(i, t, e) {
  return {
    i,
    // vertex index in coordinates array
    x: t,
    y: e,
    // vertex coordinates
    prev: null,
    // previous and next vertex nodes in a polygon ring
    next: null,
    z: 0,
    // z-order curve value
    prevZ: null,
    // previous and next nodes in z-order
    nextZ: null,
    steiner: !1
    // indicates whether this is a steiner point
  };
}
function tf(i, t, e, s) {
  let r = 0;
  for (let n = t, o = e - s; n < e; n += s)
    r += (i[o] - i[n]) * (i[n + 1] + i[o + 1]), o = n;
  return r;
}
const ef = ea.default || ea;
var dl = /* @__PURE__ */ ((i) => (i[i.NONE = 0] = "NONE", i[i.COLOR = 16384] = "COLOR", i[i.STENCIL = 1024] = "STENCIL", i[i.DEPTH = 256] = "DEPTH", i[i.COLOR_DEPTH = 16640] = "COLOR_DEPTH", i[i.COLOR_STENCIL = 17408] = "COLOR_STENCIL", i[i.DEPTH_STENCIL = 1280] = "DEPTH_STENCIL", i[i.ALL = 17664] = "ALL", i))(dl || {});
class sf {
  /**
   * @param name - The function name that will be executed on the listeners added to this Runner.
   */
  constructor(t) {
    this.items = [], this._name = t;
  }
  /* jsdoc/check-param-names */
  /**
   * Dispatch/Broadcast Runner to all listeners added to the queue.
   * @param {...any} params - (optional) parameters to pass to each listener
   */
  /* jsdoc/check-param-names */
  emit(t, e, s, r, n, o, a, h) {
    const { name: l, items: c } = this;
    for (let u = 0, f = c.length; u < f; u++)
      c[u][l](t, e, s, r, n, o, a, h);
    return this;
  }
  /**
   * Add a listener to the Runner
   *
   * Runners do not need to have scope or functions passed to them.
   * All that is required is to pass the listening object and ensure that it has contains a function that has the same name
   * as the name provided to the Runner when it was created.
   *
   * Eg A listener passed to this Runner will require a 'complete' function.
   *
   * ```ts
   * import { Runner } from 'pixi.js';
   *
   * const complete = new Runner('complete');
   * ```
   *
   * The scope used will be the object itself.
   * @param {any} item - The object that will be listening.
   */
  add(t) {
    return t[this._name] && (this.remove(t), this.items.push(t)), this;
  }
  /**
   * Remove a single listener from the dispatch queue.
   * @param {any} item - The listener that you would like to remove.
   */
  remove(t) {
    const e = this.items.indexOf(t);
    return e !== -1 && this.items.splice(e, 1), this;
  }
  /**
   * Check to see if the listener is already in the Runner
   * @param {any} item - The listener that you would like to check.
   */
  contains(t) {
    return this.items.indexOf(t) !== -1;
  }
  /** Remove all listeners from the Runner */
  removeAll() {
    return this.items.length = 0, this;
  }
  /** Remove all references, don't use after this. */
  destroy() {
    this.removeAll(), this.items = null, this._name = null;
  }
  /**
   * `true` if there are no this Runner contains no listeners
   * @readonly
   */
  get empty() {
    return this.items.length === 0;
  }
  /**
   * The name of the runner.
   * @readonly
   */
  get name() {
    return this._name;
  }
}
const rf = [
  "init",
  "destroy",
  "contextChange",
  "resolutionChange",
  "resetState",
  "renderEnd",
  "renderStart",
  "render",
  "update",
  "postrender",
  "prerender"
], fl = class pl extends Pt {
  /**
   * Set up a system with a collection of SystemClasses and runners.
   * Systems are attached dynamically to this class when added.
   * @param config - the config for the system manager
   */
  constructor(t) {
    super(), this.uid = ot("renderer"), this.runners = /* @__PURE__ */ Object.create(null), this.renderPipes = /* @__PURE__ */ Object.create(null), this._initOptions = {}, this._systemsHash = /* @__PURE__ */ Object.create(null), this.type = t.type, this.name = t.name, this.config = t;
    const e = [...rf, ...this.config.runners ?? []];
    this._addRunners(...e), this._unsafeEvalCheck();
  }
  /**
   * Initialize the renderer.
   * @param options - The options to use to create the renderer.
   */
  async init(t = {}) {
    const e = t.skipExtensionImports === !0 ? !0 : t.manageImports === !1;
    await Dd(e), this._addSystems(this.config.systems), this._addPipes(this.config.renderPipes, this.config.renderPipeAdaptors);
    for (const s in this._systemsHash)
      t = { ...this._systemsHash[s].constructor.defaultOptions, ...t };
    t = { ...pl.defaultOptions, ...t }, this._roundPixels = t.roundPixels ? 1 : 0;
    for (let s = 0; s < this.runners.init.items.length; s++)
      await this.runners.init.items[s].init(t);
    this._initOptions = t;
  }
  render(t, e) {
    let s = t;
    if (s instanceof _t && (s = { container: s }, e && (W(Z, "passing a second argument is deprecated, please use render options instead"), s.target = e.renderTexture)), s.target || (s.target = this.view.renderTarget), s.target === this.view.renderTarget && (this._lastObjectRendered = s.container, s.clearColor ?? (s.clearColor = this.background.colorRgba), s.clear ?? (s.clear = this.background.clearBeforeRender)), s.clearColor) {
      const r = Array.isArray(s.clearColor) && s.clearColor.length === 4;
      s.clearColor = r ? s.clearColor : ft.shared.setValue(s.clearColor).toArray();
    }
    s.transform || (s.container.updateLocalTransform(), s.transform = s.container.localTransform), s.container.visible && (s.container.enableRenderGroup(), this.runners.prerender.emit(s), this.runners.renderStart.emit(s), this.runners.render.emit(s), this.runners.renderEnd.emit(s), this.runners.postrender.emit(s));
  }
  /**
   * Resizes the WebGL view to the specified width and height.
   * @param desiredScreenWidth - The desired width of the screen.
   * @param desiredScreenHeight - The desired height of the screen.
   * @param resolution - The resolution / device pixel ratio of the renderer.
   */
  resize(t, e, s) {
    const r = this.view.resolution;
    this.view.resize(t, e, s), this.emit("resize", this.view.screen.width, this.view.screen.height, this.view.resolution), s !== void 0 && s !== r && this.runners.resolutionChange.emit(s);
  }
  /**
   * Clears the render target.
   * @param options - The options to use when clearing the render target.
   * @param options.target - The render target to clear.
   * @param options.clearColor - The color to clear with.
   * @param options.clear - The clear mode to use.
   * @advanced
   */
  clear(t = {}) {
    const e = this;
    t.target || (t.target = e.renderTarget.renderTarget), t.clearColor || (t.clearColor = this.background.colorRgba), t.clear ?? (t.clear = dl.ALL);
    const { clear: s, clearColor: r, target: n } = t;
    ft.shared.setValue(r ?? this.background.colorRgba), e.renderTarget.clear(n, s, ft.shared.toArray());
  }
  /** The resolution / device pixel ratio of the renderer. */
  get resolution() {
    return this.view.resolution;
  }
  set resolution(t) {
    this.view.resolution = t, this.runners.resolutionChange.emit(t);
  }
  /**
   * Same as view.width, actual number of pixels in the canvas by horizontal.
   * @type {number}
   * @readonly
   * @default 800
   */
  get width() {
    return this.view.texture.frame.width;
  }
  /**
   * Same as view.height, actual number of pixels in the canvas by vertical.
   * @default 600
   */
  get height() {
    return this.view.texture.frame.height;
  }
  // NOTE: this was `view` in v7
  /**
   * The canvas element that everything is drawn to.
   * @type {environment.ICanvas}
   */
  get canvas() {
    return this.view.canvas;
  }
  /**
   * the last object rendered by the renderer. Useful for other plugins like interaction managers
   * @readonly
   */
  get lastObjectRendered() {
    return this._lastObjectRendered;
  }
  /**
   * Flag if we are rendering to the screen vs renderTexture
   * @readonly
   * @default true
   */
  get renderingToScreen() {
    return this.renderTarget.renderingToScreen;
  }
  /**
   * Measurements of the screen. (0, 0, screenWidth, screenHeight).
   *
   * Its safe to use as filterArea or hitArea for the whole stage.
   */
  get screen() {
    return this.view.screen;
  }
  /**
   * Create a bunch of runners based of a collection of ids
   * @param runnerIds - the runner ids to add
   */
  _addRunners(...t) {
    t.forEach((e) => {
      this.runners[e] = new sf(e);
    });
  }
  _addSystems(t) {
    let e;
    for (e in t) {
      const s = t[e];
      this._addSystem(s.value, s.name);
    }
  }
  /**
   * Add a new system to the renderer.
   * @param ClassRef - Class reference
   * @param name - Property name for system, if not specified
   *        will use a static `name` property on the class itself. This
   *        name will be assigned as s property on the Renderer so make
   *        sure it doesn't collide with properties on Renderer.
   * @returns Return instance of renderer
   */
  _addSystem(t, e) {
    const s = new t(this);
    if (this[e])
      throw new Error(`Whoops! The name "${e}" is already in use`);
    this[e] = s, this._systemsHash[e] = s;
    for (const r in this.runners)
      this.runners[r].add(s);
    return this;
  }
  _addPipes(t, e) {
    const s = e.reduce((r, n) => (r[n.name] = n.value, r), {});
    t.forEach((r) => {
      const n = r.value, o = r.name, a = s[o];
      this.renderPipes[o] = new n(
        this,
        a ? new a() : null
      ), this.runners.destroy.add(this.renderPipes[o]);
    });
  }
  destroy(t = !1) {
    this.runners.destroy.items.reverse(), this.runners.destroy.emit(t), Object.values(this.runners).forEach((e) => {
      e.destroy();
    }), (t === !0 || typeof t == "object" && t.releaseGlobalResources) && vi.release(), this._systemsHash = null, this.renderPipes = null;
  }
  /**
   * Generate a texture from a container.
   * @param options - options or container target to use when generating the texture
   * @returns a texture
   */
  generateTexture(t) {
    return this.textureGenerator.generateTexture(t);
  }
  /**
   * Whether the renderer will round coordinates to whole pixels when rendering.
   * Can be overridden on a per scene item basis.
   */
  get roundPixels() {
    return !!this._roundPixels;
  }
  /**
   * Overridable function by `pixi.js/unsafe-eval` to silence
   * throwing an error if platform doesn't support unsafe-evals.
   * @private
   * @ignore
   */
  _unsafeEvalCheck() {
    if (!zd())
      throw new Error("Current environment does not allow unsafe-eval, please use pixi.js/unsafe-eval module to enable support.");
  }
  /**
   * Resets the rendering state of the renderer.
   * This is useful when you want to use the WebGL context directly and need to ensure PixiJS's internal state
   * stays synchronized. When modifying the WebGL context state externally, calling this method before the next Pixi
   * render will reset all internal caches and ensure it executes correctly.
   *
   * This is particularly useful when combining PixiJS with other rendering engines like Three.js:
   * ```js
   * // Reset Three.js state
   * threeRenderer.resetState();
   *
   * // Render a Three.js scene
   * threeRenderer.render(threeScene, threeCamera);
   *
   * // Reset PixiJS state since Three.js modified the WebGL context
   * pixiRenderer.resetState();
   *
   * // Now render Pixi content
   * pixiRenderer.render(pixiScene);
   * ```
   * @advanced
   */
  resetState() {
    this.runners.resetState.emit();
  }
};
fl.defaultOptions = {
  /**
   * Default resolution / device pixel ratio of the renderer.
   * @default 1
   */
  resolution: 1,
  /**
   * Should the `failIfMajorPerformanceCaveat` flag be enabled as a context option used in the `isWebGLSupported`
   * function. If set to true, a WebGL renderer can fail to be created if the browser thinks there could be
   * performance issues when using WebGL.
   *
   * In PixiJS v6 this has changed from true to false by default, to allow WebGL to work in as many
   * scenarios as possible. However, some users may have a poor experience, for example, if a user has a gpu or
   * driver version blacklisted by the
   * browser.
   *
   * If your application requires high performance rendering, you may wish to set this to false.
   * We recommend one of two options if you decide to set this flag to false:
   *
   * 1: Use the Canvas renderer as a fallback in case high performance WebGL is
   *    not supported.
   *
   * 2: Call `isWebGLSupported` (which if found in the utils package) in your code before attempting to create a
   *    PixiJS renderer, and show an error message to the user if the function returns false, explaining that their
   *    device & browser combination does not support high performance WebGL.
   *    This is a much better strategy than trying to create a PixiJS renderer and finding it then fails.
   * @default false
   */
  failIfMajorPerformanceCaveat: !1,
  /**
   * Should round pixels be forced when rendering?
   * @default false
   */
  roundPixels: !1
};
let _l = fl, Oi;
function nf(i) {
  return Oi !== void 0 || (Oi = (() => {
    const t = {
      stencil: !0,
      failIfMajorPerformanceCaveat: i ?? _l.defaultOptions.failIfMajorPerformanceCaveat
    };
    try {
      if (!q.get().getWebGLRenderingContext())
        return !1;
      let s = q.get().createCanvas().getContext("webgl", t);
      const r = !!s?.getContextAttributes()?.stencil;
      if (s) {
        const n = s.getExtension("WEBGL_lose_context");
        n && n.loseContext();
      }
      return s = null, r;
    } catch {
      return !1;
    }
  })()), Oi;
}
let Li;
async function of(i = {}) {
  return Li !== void 0 || (Li = await (async () => {
    const t = q.get().getNavigator().gpu;
    if (!t)
      return !1;
    try {
      return await (await t.requestAdapter(i)).requestDevice(), !0;
    } catch {
      return !1;
    }
  })()), Li;
}
const ia = ["webgl", "webgpu", "canvas"];
async function af(i) {
  let t = [];
  i.preference ? (t.push(i.preference), ia.forEach((n) => {
    n !== i.preference && t.push(n);
  })) : t = ia.slice();
  let e, s = {};
  for (let n = 0; n < t.length; n++) {
    const o = t[n];
    if (o === "webgpu" && await of()) {
      const { WebGPURenderer: a } = await import("./WebGPURenderer-CxYNmea0.js");
      e = a, s = { ...i, ...i.webgpu };
      break;
    } else if (o === "webgl" && nf(
      i.failIfMajorPerformanceCaveat ?? _l.defaultOptions.failIfMajorPerformanceCaveat
    )) {
      const { WebGLRenderer: a } = await import("./WebGLRenderer-BetkIEr8.js");
      e = a, s = { ...i, ...i.webgl };
      break;
    } else if (o === "canvas")
      throw s = { ...i }, new Error("CanvasRenderer is not yet implemented");
  }
  if (delete s.webgpu, delete s.webgl, !e)
    throw new Error("No available renderer for the current environment");
  const r = new e();
  return await r.init(s), r;
}
const ml = "8.14.1";
class gl {
  static init() {
    globalThis.__PIXI_APP_INIT__?.(this, ml);
  }
  static destroy() {
  }
}
gl.extension = F.Application;
class hf {
  constructor(t) {
    this._renderer = t;
  }
  init() {
    globalThis.__PIXI_RENDERER_INIT__?.(this._renderer, ml);
  }
  destroy() {
    this._renderer = null;
  }
}
hf.extension = {
  type: [
    F.WebGLSystem,
    F.WebGPUSystem
  ],
  name: "initHook",
  priority: -10
};
const yl = class Sn {
  constructor(...t) {
    this.stage = new _t(), t[0] !== void 0 && W(Z, "Application constructor options are deprecated, please use Application.init() instead.");
  }
  /**
   * Initializes the PixiJS application with the specified options.
   *
   * This method must be called after creating a new Application instance.
   * @param options - Configuration options for the application and renderer
   * @returns A promise that resolves when initialization is complete
   * @example
   * ```js
   * const app = new Application();
   *
   * // Initialize with custom options
   * await app.init({
   *     width: 800,
   *     height: 600,
   *     backgroundColor: 0x1099bb,
   *     preference: 'webgl', // or 'webgpu'
   * });
   * ```
   */
  async init(t) {
    t = { ...t }, this.renderer = await af(t), Sn._plugins.forEach((e) => {
      e.init.call(this, t);
    });
  }
  /**
   * Renders the current stage to the screen.
   *
   * When using the default setup with {@link TickerPlugin} (enabled by default), you typically don't need to call
   * this method directly as rendering is handled automatically.
   *
   * Only use this method if you've disabled the {@link TickerPlugin} or need custom
   * render timing control.
   * @example
   * ```js
   * // Example 1: Default setup (TickerPlugin handles rendering)
   * const app = new Application();
   * await app.init();
   * // No need to call render() - TickerPlugin handles it
   *
   * // Example 2: Custom rendering loop (if TickerPlugin is disabled)
   * const app = new Application();
   * await app.init({ autoStart: false }); // Disable automatic rendering
   *
   * function animate() {
   *     app.render();
   *     requestAnimationFrame(animate);
   * }
   * animate();
   * ```
   */
  render() {
    this.renderer.render({ container: this.stage });
  }
  /**
   * Reference to the renderer's canvas element. This is the HTML element
   * that displays your application's graphics.
   * @readonly
   * @type {HTMLCanvasElement}
   * @example
   * ```js
   * // Create a new application
   * const app = new Application();
   * // Initialize the application
   * await app.init({...});
   * // Add canvas to the page
   * document.body.appendChild(app.canvas);
   *
   * // Access the canvas directly
   * console.log(app.canvas); // HTMLCanvasElement
   * ```
   */
  get canvas() {
    return this.renderer.canvas;
  }
  /**
   * Reference to the renderer's canvas element.
   * @type {HTMLCanvasElement}
   * @deprecated since 8.0.0
   * @see {@link Application#canvas}
   */
  get view() {
    return W(Z, "Application.view is deprecated, please use Application.canvas instead."), this.renderer.canvas;
  }
  /**
   * Reference to the renderer's screen rectangle. This represents the visible area of your application.
   *
   * It's commonly used for:
   * - Setting filter areas for full-screen effects
   * - Defining hit areas for screen-wide interaction
   * - Determining the visible bounds of your application
   * @readonly
   * @example
   * ```js
   * // Use as filter area for a full-screen effect
   * const blurFilter = new BlurFilter();
   * sprite.filterArea = app.screen;
   *
   * // Use as hit area for screen-wide interaction
   * const screenSprite = new Sprite();
   * screenSprite.hitArea = app.screen;
   *
   * // Get screen dimensions
   * console.log(app.screen.width, app.screen.height);
   * ```
   * @see {@link Rectangle} For all available properties and methods
   */
  get screen() {
    return this.renderer.screen;
  }
  /**
   * Destroys the application and all of its resources.
   *
   * This method should be called when you want to completely
   * clean up the application and free all associated memory.
   * @param rendererDestroyOptions - Options for destroying the renderer:
   *  - `false` or `undefined`: Preserves the canvas element (default)
   *  - `true`: Removes the canvas element
   *  - `{ removeView: boolean }`: Object with removeView property to control canvas removal
   * @param options - Options for destroying the application:
   *  - `false` or `undefined`: Basic cleanup (default)
   *  - `true`: Complete cleanup including children
   *  - Detailed options object:
   *    - `children`: Remove children
   *    - `texture`: Destroy textures
   *    - `textureSource`: Destroy texture sources
   *    - `context`: Destroy WebGL context
   * @example
   * ```js
   * // Basic cleanup
   * app.destroy();
   *
   * // Remove canvas and do complete cleanup
   * app.destroy(true, true);
   *
   * // Remove canvas with explicit options
   * app.destroy({ removeView: true }, true);
   *
   * // Detailed cleanup with specific options
   * app.destroy(
   *     { removeView: true },
   *     {
   *         children: true,
   *         texture: true,
   *         textureSource: true,
   *         context: true
   *     }
   * );
   * ```
   * > [!WARNING] After calling destroy, the application instance should no longer be used.
   * > All properties will be null and further operations will throw errors.
   */
  destroy(t = !1, e = !1) {
    const s = Sn._plugins.slice(0);
    s.reverse(), s.forEach((r) => {
      r.destroy.call(this);
    }), this.stage.destroy(e), this.stage = null, this.renderer.destroy(t), this.renderer = null;
  }
};
yl._plugins = [];
let xl = yl;
pt.handleByList(F.Application, xl._plugins);
pt.add(gl);
class bl extends Pt {
  constructor() {
    super(...arguments), this.chars = /* @__PURE__ */ Object.create(null), this.lineHeight = 0, this.fontFamily = "", this.fontMetrics = { fontSize: 0, ascent: 0, descent: 0 }, this.baseLineOffset = 0, this.distanceField = { type: "none", range: 0 }, this.pages = [], this.applyFillAsTint = !0, this.baseMeasurementFontSize = 100, this.baseRenderedFontSize = 100;
  }
  /**
   * The name of the font face.
   * @deprecated since 8.0.0 Use `fontFamily` instead.
   */
  get font() {
    return W(Z, "BitmapFont.font is deprecated, please use BitmapFont.fontFamily instead."), this.fontFamily;
  }
  /**
   * The map of base page textures (i.e., sheets of glyphs).
   * @deprecated since 8.0.0 Use `pages` instead.
   */
  get pageTextures() {
    return W(Z, "BitmapFont.pageTextures is deprecated, please use BitmapFont.pages instead."), this.pages;
  }
  /**
   * The size of the font face in pixels.
   * @deprecated since 8.0.0 Use `fontMetrics.fontSize` instead.
   */
  get size() {
    return W(Z, "BitmapFont.size is deprecated, please use BitmapFont.fontMetrics.fontSize instead."), this.fontMetrics.fontSize;
  }
  /**
   * The kind of distance field for this font or "none".
   * @deprecated since 8.0.0 Use `distanceField.type` instead.
   */
  get distanceFieldRange() {
    return W(Z, "BitmapFont.distanceFieldRange is deprecated, please use BitmapFont.distanceField.range instead."), this.distanceField.range;
  }
  /**
   * The range of the distance field in pixels.
   * @deprecated since 8.0.0 Use `distanceField.range` instead.
   */
  get distanceFieldType() {
    return W(Z, "BitmapFont.distanceFieldType is deprecated, please use BitmapFont.distanceField.type instead."), this.distanceField.type;
  }
  destroy(t = !1) {
    this.emit("destroy", this), this.removeAllListeners();
    for (const e in this.chars)
      this.chars[e].texture?.destroy();
    this.chars = null, t && (this.pages.forEach((e) => e.texture.destroy(!0)), this.pages = null);
  }
}
class lf {
  /**
   * Creates a new LRU cache instance.
   * Note: Constructor does not validate parameters. Use lru() factory function for parameter validation.
   *
   * @constructor
   * @param {number} [max=0] - Maximum number of items to store. 0 means unlimited.
   * @param {number} [ttl=0] - Time to live in milliseconds. 0 means no expiration.
   * @param {boolean} [resetTtl=false] - Whether to reset TTL when accessing existing items via get().
   * @example
   * const cache = new LRU(1000, 60000, true); // 1000 items, 1 minute TTL, reset on access
   * @see {@link lru} For parameter validation
   * @since 1.0.0
   */
  constructor(t = 0, e = 0, s = !1) {
    this.first = null, this.items = /* @__PURE__ */ Object.create(null), this.last = null, this.max = t, this.resetTtl = s, this.size = 0, this.ttl = e;
  }
  /**
   * Removes all items from the cache.
   *
   * @method clear
   * @memberof LRU
   * @returns {LRU} The LRU instance for method chaining.
   * @example
   * cache.clear();
   * console.log(cache.size); // 0
   * @since 1.0.0
   */
  clear() {
    return this.first = null, this.items = /* @__PURE__ */ Object.create(null), this.last = null, this.size = 0, this;
  }
  /**
   * Removes an item from the cache by key.
   *
   * @method delete
   * @memberof LRU
   * @param {string} key - The key of the item to delete.
   * @returns {LRU} The LRU instance for method chaining.
   * @example
   * cache.set('key1', 'value1');
   * cache.delete('key1');
   * console.log(cache.has('key1')); // false
   * @see {@link LRU#has}
   * @see {@link LRU#clear}
   * @since 1.0.0
   */
  delete(t) {
    if (this.has(t)) {
      const e = this.items[t];
      delete this.items[t], this.size--, e.prev !== null && (e.prev.next = e.next), e.next !== null && (e.next.prev = e.prev), this.first === e && (this.first = e.next), this.last === e && (this.last = e.prev);
    }
    return this;
  }
  /**
   * Returns an array of [key, value] pairs for the specified keys.
   * Order follows LRU order (least to most recently used).
   *
   * @method entries
   * @memberof LRU
   * @param {string[]} [keys=this.keys()] - Array of keys to get entries for. Defaults to all keys.
   * @returns {Array<Array<*>>} Array of [key, value] pairs in LRU order.
   * @example
   * cache.set('a', 1).set('b', 2);
   * console.log(cache.entries()); // [['a', 1], ['b', 2]]
   * console.log(cache.entries(['a'])); // [['a', 1]]
   * @see {@link LRU#keys}
   * @see {@link LRU#values}
   * @since 11.1.0
   */
  entries(t = this.keys()) {
    return t.map((e) => [e, this.get(e)]);
  }
  /**
   * Removes the least recently used item from the cache.
   *
   * @method evict
   * @memberof LRU
   * @param {boolean} [bypass=false] - Whether to force eviction even when cache is empty.
   * @returns {LRU} The LRU instance for method chaining.
   * @example
   * cache.set('old', 'value').set('new', 'value');
   * cache.evict(); // Removes 'old' item
   * @see {@link LRU#setWithEvicted}
   * @since 1.0.0
   */
  evict(t = !1) {
    if (t || this.size > 0) {
      const e = this.first;
      delete this.items[e.key], --this.size === 0 ? (this.first = null, this.last = null) : (this.first = e.next, this.first.prev = null);
    }
    return this;
  }
  /**
   * Returns the expiration timestamp for a given key.
   *
   * @method expiresAt
   * @memberof LRU
   * @param {string} key - The key to check expiration for.
   * @returns {number|undefined} The expiration timestamp in milliseconds, or undefined if key doesn't exist.
   * @example
   * const cache = new LRU(100, 5000); // 5 second TTL
   * cache.set('key1', 'value1');
   * console.log(cache.expiresAt('key1')); // timestamp 5 seconds from now
   * @see {@link LRU#get}
   * @see {@link LRU#has}
   * @since 1.0.0
   */
  expiresAt(t) {
    let e;
    return this.has(t) && (e = this.items[t].expiry), e;
  }
  /**
   * Retrieves a value from the cache by key. Updates the item's position to most recently used.
   *
   * @method get
   * @memberof LRU
   * @param {string} key - The key to retrieve.
   * @returns {*} The value associated with the key, or undefined if not found or expired.
   * @example
   * cache.set('key1', 'value1');
   * console.log(cache.get('key1')); // 'value1'
   * console.log(cache.get('nonexistent')); // undefined
   * @see {@link LRU#set}
   * @see {@link LRU#has}
   * @since 1.0.0
   */
  get(t) {
    const e = this.items[t];
    if (e !== void 0) {
      if (this.ttl > 0 && e.expiry <= Date.now()) {
        this.delete(t);
        return;
      }
      return this.moveToEnd(e), e.value;
    }
  }
  /**
   * Checks if a key exists in the cache.
   *
   * @method has
   * @memberof LRU
   * @param {string} key - The key to check for.
   * @returns {boolean} True if the key exists, false otherwise.
   * @example
   * cache.set('key1', 'value1');
   * console.log(cache.has('key1')); // true
   * console.log(cache.has('nonexistent')); // false
   * @see {@link LRU#get}
   * @see {@link LRU#delete}
   * @since 9.0.0
   */
  has(t) {
    return t in this.items;
  }
  /**
   * Efficiently moves an item to the end of the LRU list (most recently used position).
   * This is an internal optimization method that avoids the overhead of the full set() operation
   * when only LRU position needs to be updated.
   *
   * @method moveToEnd
   * @memberof LRU
   * @param {Object} item - The cache item with prev/next pointers to reposition.
   * @private
   * @since 11.3.5
   */
  moveToEnd(t) {
    this.last !== t && (t.prev !== null && (t.prev.next = t.next), t.next !== null && (t.next.prev = t.prev), this.first === t && (this.first = t.next), t.prev = this.last, t.next = null, this.last !== null && (this.last.next = t), this.last = t, this.first === null && (this.first = t));
  }
  /**
   * Returns an array of all keys in the cache, ordered from least to most recently used.
   *
   * @method keys
   * @memberof LRU
   * @returns {string[]} Array of keys in LRU order.
   * @example
   * cache.set('a', 1).set('b', 2);
   * cache.get('a'); // Move 'a' to most recent
   * console.log(cache.keys()); // ['b', 'a']
   * @see {@link LRU#values}
   * @see {@link LRU#entries}
   * @since 9.0.0
   */
  keys() {
    const t = [];
    let e = this.first;
    for (; e !== null; )
      t.push(e.key), e = e.next;
    return t;
  }
  /**
   * Sets a value in the cache and returns any evicted item.
   *
   * @method setWithEvicted
   * @memberof LRU
   * @param {string} key - The key to set.
   * @param {*} value - The value to store.
   * @param {boolean} [resetTtl=this.resetTtl] - Whether to reset the TTL for this operation.
   * @returns {Object|null} The evicted item (if any) with shape {key, value, expiry, prev, next}, or null.
   * @example
   * const cache = new LRU(2);
   * cache.set('a', 1).set('b', 2);
   * const evicted = cache.setWithEvicted('c', 3); // evicted = {key: 'a', value: 1, ...}
   * @see {@link LRU#set}
   * @see {@link LRU#evict}
   * @since 11.3.0
   */
  setWithEvicted(t, e, s = this.resetTtl) {
    let r = null;
    if (this.has(t))
      this.set(t, e, !0, s);
    else {
      this.max > 0 && this.size === this.max && (r = { ...this.first }, this.evict(!0));
      let n = this.items[t] = {
        expiry: this.ttl > 0 ? Date.now() + this.ttl : this.ttl,
        key: t,
        prev: this.last,
        next: null,
        value: e
      };
      ++this.size === 1 ? this.first = n : this.last.next = n, this.last = n;
    }
    return r;
  }
  /**
   * Sets a value in the cache. Updates the item's position to most recently used.
   *
   * @method set
   * @memberof LRU
   * @param {string} key - The key to set.
   * @param {*} value - The value to store.
   * @param {boolean} [bypass=false] - Internal parameter for setWithEvicted method.
   * @param {boolean} [resetTtl=this.resetTtl] - Whether to reset the TTL for this operation.
   * @returns {LRU} The LRU instance for method chaining.
   * @example
   * cache.set('key1', 'value1')
   *      .set('key2', 'value2')
   *      .set('key3', 'value3');
   * @see {@link LRU#get}
   * @see {@link LRU#setWithEvicted}
   * @since 1.0.0
   */
  set(t, e, s = !1, r = this.resetTtl) {
    let n = this.items[t];
    return s || n !== void 0 ? (n.value = e, s === !1 && r && (n.expiry = this.ttl > 0 ? Date.now() + this.ttl : this.ttl), this.moveToEnd(n)) : (this.max > 0 && this.size === this.max && this.evict(!0), n = this.items[t] = {
      expiry: this.ttl > 0 ? Date.now() + this.ttl : this.ttl,
      key: t,
      prev: this.last,
      next: null,
      value: e
    }, ++this.size === 1 ? this.first = n : this.last.next = n, this.last = n), this;
  }
  /**
   * Returns an array of all values in the cache for the specified keys.
   * Order follows LRU order (least to most recently used).
   *
   * @method values
   * @memberof LRU
   * @param {string[]} [keys=this.keys()] - Array of keys to get values for. Defaults to all keys.
   * @returns {Array<*>} Array of values corresponding to the keys in LRU order.
   * @example
   * cache.set('a', 1).set('b', 2);
   * console.log(cache.values()); // [1, 2]
   * console.log(cache.values(['a'])); // [1]
   * @see {@link LRU#keys}
   * @see {@link LRU#entries}
   * @since 11.1.0
   */
  values(t = this.keys()) {
    return t.map((e) => this.get(e));
  }
}
function wl(i = 1e3, t = 0, e = !1) {
  if (isNaN(i) || i < 0)
    throw new TypeError("Invalid max value");
  if (isNaN(t) || t < 0)
    throw new TypeError("Invalid ttl value");
  if (typeof e != "boolean")
    throw new TypeError("Invalid resetTtl value");
  return new lf(i, t, e);
}
const cf = [
  "serif",
  "sans-serif",
  "monospace",
  "cursive",
  "fantasy",
  "system-ui"
];
function Zi(i) {
  const t = typeof i.fontSize == "number" ? `${i.fontSize}px` : i.fontSize;
  let e = i.fontFamily;
  Array.isArray(i.fontFamily) || (e = i.fontFamily.split(","));
  for (let s = e.length - 1; s >= 0; s--) {
    let r = e[s].trim();
    !/([\"\'])[^\'\"]+\1/.test(r) && !cf.includes(r) && (r = `"${r}"`), e[s] = r;
  }
  return `${i.fontStyle} ${i.fontVariant} ${i.fontWeight} ${t} ${e.join(",")}`;
}
const Gr = {
  // TextMetrics requires getImageData readback for measuring fonts.
  willReadFrequently: !0
}, le = class R {
  /**
   * Checking that we can use modern canvas 2D API.
   *
   * Note: This is an unstable API, Chrome < 94 use `textLetterSpacing`, later versions use `letterSpacing`.
   * @see TextMetrics.experimentalLetterSpacing
   * @see https://developer.mozilla.org/en-US/docs/Web/API/ICanvasRenderingContext2D/letterSpacing
   * @see https://developer.chrome.com/origintrials/#/view_trial/3585991203293757441
   */
  static get experimentalLetterSpacingSupported() {
    let t = R._experimentalLetterSpacingSupported;
    if (t === void 0) {
      const e = q.get().getCanvasRenderingContext2D().prototype;
      t = R._experimentalLetterSpacingSupported = "letterSpacing" in e || "textLetterSpacing" in e;
    }
    return t;
  }
  /**
   * @param text - the text that was measured
   * @param style - the style that was measured
   * @param width - the measured width of the text
   * @param height - the measured height of the text
   * @param lines - an array of the lines of text broken by new lines and wrapping if specified in style
   * @param lineWidths - an array of the line widths for each line matched to `lines`
   * @param lineHeight - the measured line height for this style
   * @param maxLineWidth - the maximum line width for all measured lines
   * @param {FontMetrics} fontProperties - the font properties object from TextMetrics.measureFont
   */
  constructor(t, e, s, r, n, o, a, h, l) {
    this.text = t, this.style = e, this.width = s, this.height = r, this.lines = n, this.lineWidths = o, this.lineHeight = a, this.maxLineWidth = h, this.fontProperties = l;
  }
  /**
   * Measures the supplied string of text and returns a Rectangle.
   * @param text - The text to measure.
   * @param style - The text style to use for measuring
   * @param canvas - optional specification of the canvas to use for measuring.
   * @param wordWrap
   * @returns Measured width and height of the text.
   */
  static measureText(t = " ", e, s = R._canvas, r = e.wordWrap) {
    const n = `${t}-${e.styleKey}-wordWrap-${r}`;
    if (R._measurementCache.has(n))
      return R._measurementCache.get(n);
    const o = Zi(e), a = R.measureFont(o);
    a.fontSize === 0 && (a.fontSize = e.fontSize, a.ascent = e.fontSize);
    const h = R.__context;
    h.font = o;
    const c = (r ? R._wordWrap(t, e, s) : t).split(/(?:\r\n|\r|\n)/), u = new Array(c.length);
    let f = 0;
    for (let y = 0; y < c.length; y++) {
      const x = R._measureText(c[y], e.letterSpacing, h);
      u[y] = x, f = Math.max(f, x);
    }
    const d = e._stroke?.width || 0;
    let _ = f + d;
    e.dropShadow && (_ += e.dropShadow.distance);
    const p = e.lineHeight || a.fontSize;
    let m = Math.max(p, a.fontSize + d) + (c.length - 1) * (p + e.leading);
    e.dropShadow && (m += e.dropShadow.distance);
    const g = new R(
      t,
      e,
      _,
      m,
      c,
      u,
      p + e.leading,
      f,
      a
    );
    return R._measurementCache.set(n, g), g;
  }
  static _measureText(t, e, s) {
    let r = !1;
    R.experimentalLetterSpacingSupported && (R.experimentalLetterSpacing ? (s.letterSpacing = `${e}px`, s.textLetterSpacing = `${e}px`, r = !0) : (s.letterSpacing = "0px", s.textLetterSpacing = "0px"));
    const n = s.measureText(t);
    let o = n.width;
    const a = -n.actualBoundingBoxLeft;
    let l = n.actualBoundingBoxRight - a;
    if (o > 0)
      if (r)
        o -= e, l -= e;
      else {
        const c = (R.graphemeSegmenter(t).length - 1) * e;
        o += c, l += c;
      }
    return Math.max(o, l);
  }
  /**
   * Applies newlines to a string to have it optimally fit into the horizontal
   * bounds set by the Text object's wordWrapWidth property.
   * @param text - String to apply word wrapping to
   * @param style - the style to use when wrapping
   * @param canvas - optional specification of the canvas to use for measuring.
   * @returns New string with new lines applied where required
   */
  static _wordWrap(t, e, s = R._canvas) {
    const r = s.getContext("2d", Gr);
    let n = 0, o = "", a = "";
    const h = /* @__PURE__ */ Object.create(null), { letterSpacing: l, whiteSpace: c } = e, u = R._collapseSpaces(c), f = R._collapseNewlines(c);
    let d = !u;
    const _ = e.wordWrapWidth + l, p = R._tokenize(t);
    for (let m = 0; m < p.length; m++) {
      let g = p[m];
      if (R._isNewline(g)) {
        if (!f) {
          a += R._addLine(o), d = !u, o = "", n = 0;
          continue;
        }
        g = " ";
      }
      if (u) {
        const x = R.isBreakingSpace(g), b = R.isBreakingSpace(o[o.length - 1]);
        if (x && b)
          continue;
      }
      const y = R._getFromCache(g, l, h, r);
      if (y > _)
        if (o !== "" && (a += R._addLine(o), o = "", n = 0), R.canBreakWords(g, e.breakWords)) {
          const x = R.wordWrapSplit(g);
          for (let b = 0; b < x.length; b++) {
            let A = x[b], w = A, v = 1;
            for (; x[b + v]; ) {
              const S = x[b + v];
              if (!R.canBreakChars(w, S, g, b, e.breakWords))
                A += S;
              else
                break;
              w = S, v++;
            }
            b += v - 1;
            const T = R._getFromCache(A, l, h, r);
            T + n > _ && (a += R._addLine(o), d = !1, o = "", n = 0), o += A, n += T;
          }
        } else {
          o.length > 0 && (a += R._addLine(o), o = "", n = 0);
          const x = m === p.length - 1;
          a += R._addLine(g, !x), d = !1, o = "", n = 0;
        }
      else
        y + n > _ && (d = !1, a += R._addLine(o), o = "", n = 0), (o.length > 0 || !R.isBreakingSpace(g) || d) && (o += g, n += y);
    }
    return a += R._addLine(o, !1), a;
  }
  /**
   * Convenience function for logging each line added during the wordWrap method.
   * @param line    - The line of text to add
   * @param newLine - Add new line character to end
   * @returns A formatted line
   */
  static _addLine(t, e = !0) {
    return t = R._trimRight(t), t = e ? `${t}
` : t, t;
  }
  /**
   * Gets & sets the widths of calculated characters in a cache object
   * @param key            - The key
   * @param letterSpacing  - The letter spacing
   * @param cache          - The cache
   * @param context        - The canvas context
   * @returns The from cache.
   */
  static _getFromCache(t, e, s, r) {
    let n = s[t];
    return typeof n != "number" && (n = R._measureText(t, e, r) + e, s[t] = n), n;
  }
  /**
   * Determines whether we should collapse breaking spaces.
   * @param whiteSpace - The TextStyle property whiteSpace
   * @returns Should collapse
   */
  static _collapseSpaces(t) {
    return t === "normal" || t === "pre-line";
  }
  /**
   * Determines whether we should collapse newLine chars.
   * @param whiteSpace - The white space
   * @returns should collapse
   */
  static _collapseNewlines(t) {
    return t === "normal";
  }
  /**
   * Trims breaking whitespaces from string.
   * @param text - The text
   * @returns Trimmed string
   */
  static _trimRight(t) {
    if (typeof t != "string")
      return "";
    for (let e = t.length - 1; e >= 0; e--) {
      const s = t[e];
      if (!R.isBreakingSpace(s))
        break;
      t = t.slice(0, -1);
    }
    return t;
  }
  /**
   * Determines if char is a newline.
   * @param char - The character
   * @returns True if newline, False otherwise.
   */
  static _isNewline(t) {
    return typeof t != "string" ? !1 : R._newlines.includes(t.charCodeAt(0));
  }
  /**
   * Determines if char is a breaking whitespace.
   *
   * It allows one to determine whether char should be a breaking whitespace
   * For example certain characters in CJK langs or numbers.
   * It must return a boolean.
   * @param char - The character
   * @param [_nextChar] - The next character
   * @returns True if whitespace, False otherwise.
   */
  static isBreakingSpace(t, e) {
    return typeof t != "string" ? !1 : R._breakingSpaces.includes(t.charCodeAt(0));
  }
  /**
   * Splits a string into words, breaking-spaces and newLine characters
   * @param text - The text
   * @returns A tokenized array
   */
  static _tokenize(t) {
    const e = [];
    let s = "";
    if (typeof t != "string")
      return e;
    for (let r = 0; r < t.length; r++) {
      const n = t[r], o = t[r + 1];
      if (R.isBreakingSpace(n, o) || R._isNewline(n)) {
        s !== "" && (e.push(s), s = ""), n === "\r" && o === `
` ? (e.push(`\r
`), r++) : e.push(n);
        continue;
      }
      s += n;
    }
    return s !== "" && e.push(s), e;
  }
  /**
   * Overridable helper method used internally by TextMetrics, exposed to allow customizing the class's behavior.
   *
   * It allows one to customise which words should break
   * Examples are if the token is CJK or numbers.
   * It must return a boolean.
   * @param _token - The token
   * @param breakWords - The style attr break words
   * @returns Whether to break word or not
   */
  static canBreakWords(t, e) {
    return e;
  }
  /**
   * Overridable helper method used internally by TextMetrics, exposed to allow customizing the class's behavior.
   *
   * It allows one to determine whether a pair of characters
   * should be broken by newlines
   * For example certain characters in CJK langs or numbers.
   * It must return a boolean.
   * @param _char - The character
   * @param _nextChar - The next character
   * @param _token - The token/word the characters are from
   * @param _index - The index in the token of the char
   * @param _breakWords - The style attr break words
   * @returns whether to break word or not
   */
  static canBreakChars(t, e, s, r, n) {
    return !0;
  }
  /**
   * Overridable helper method used internally by TextMetrics, exposed to allow customizing the class's behavior.
   *
   * It is called when a token (usually a word) has to be split into separate pieces
   * in order to determine the point to break a word.
   * It must return an array of characters.
   * @param token - The token to split
   * @returns The characters of the token
   * @see CanvasTextMetrics.graphemeSegmenter
   */
  static wordWrapSplit(t) {
    return R.graphemeSegmenter(t);
  }
  /**
   * Calculates the ascent, descent and fontSize of a given font-style
   * @param font - String representing the style of the font
   * @returns Font properties object
   */
  static measureFont(t) {
    if (R._fonts[t])
      return R._fonts[t];
    const e = R._context;
    e.font = t;
    const s = e.measureText(R.METRICS_STRING + R.BASELINE_SYMBOL), r = {
      ascent: s.actualBoundingBoxAscent,
      descent: s.actualBoundingBoxDescent,
      fontSize: s.actualBoundingBoxAscent + s.actualBoundingBoxDescent
    };
    return R._fonts[t] = r, r;
  }
  /**
   * Clear font metrics in metrics cache.
   * @param {string} [font] - font name. If font name not set then clear cache for all fonts.
   */
  static clearMetrics(t = "") {
    t ? delete R._fonts[t] : R._fonts = {};
  }
  /**
   * Cached canvas element for measuring text
   * TODO: this should be private, but isn't because of backward compat, will fix later.
   * @ignore
   */
  static get _canvas() {
    if (!R.__canvas) {
      let t;
      try {
        const e = new OffscreenCanvas(0, 0);
        if (e.getContext("2d", Gr)?.measureText)
          return R.__canvas = e, e;
        t = q.get().createCanvas();
      } catch {
        t = q.get().createCanvas();
      }
      t.width = t.height = 10, R.__canvas = t;
    }
    return R.__canvas;
  }
  /**
   * TODO: this should be private, but isn't because of backward compat, will fix later.
   * @ignore
   */
  static get _context() {
    return R.__context || (R.__context = R._canvas.getContext("2d", Gr)), R.__context;
  }
};
le.METRICS_STRING = "|ÉqÅ";
le.BASELINE_SYMBOL = "M";
le.BASELINE_MULTIPLIER = 1.4;
le.HEIGHT_MULTIPLIER = 2;
le.graphemeSegmenter = (() => {
  if (typeof Intl?.Segmenter == "function") {
    const i = new Intl.Segmenter();
    return (t) => {
      const e = i.segment(t), s = [];
      let r = 0;
      for (const n of e)
        s[r++] = n.segment;
      return s;
    };
  }
  return (i) => [...i];
})();
le.experimentalLetterSpacing = !1;
le._fonts = {};
le._newlines = [
  10,
  // line feed
  13
  // carriage return
];
le._breakingSpaces = [
  9,
  // character tabulation
  32,
  // space
  8192,
  // en quad
  8193,
  // em quad
  8194,
  // en space
  8195,
  // em space
  8196,
  // three-per-em space
  8197,
  // four-per-em space
  8198,
  // six-per-em space
  8200,
  // punctuation space
  8201,
  // thin space
  8202,
  // hair space
  8287,
  // medium mathematical space
  12288
  // ideographic space
];
le._measurementCache = wl(1e3);
let pe = le;
const ra = [{ offset: 0, color: "white" }, { offset: 1, color: "black" }], to = class Tn {
  constructor(...t) {
    this.uid = ot("fillGradient"), this._tick = 0, this.type = "linear", this.colorStops = [];
    let e = uf(t);
    e = { ...e.type === "radial" ? Tn.defaultRadialOptions : Tn.defaultLinearOptions, ...Th(e) }, this._textureSize = e.textureSize, this._wrapMode = e.wrapMode, e.type === "radial" ? (this.center = e.center, this.outerCenter = e.outerCenter ?? this.center, this.innerRadius = e.innerRadius, this.outerRadius = e.outerRadius, this.scale = e.scale, this.rotation = e.rotation) : (this.start = e.start, this.end = e.end), this.textureSpace = e.textureSpace, this.type = e.type, e.colorStops.forEach((r) => {
      this.addColorStop(r.offset, r.color);
    });
  }
  /**
   * Adds a color stop to the gradient
   * @param offset - Position of the stop (0-1)
   * @param color - Color of the stop
   * @returns This gradient instance for chaining
   */
  addColorStop(t, e) {
    return this.colorStops.push({ offset: t, color: ft.shared.setValue(e).toHexa() }), this;
  }
  /**
   * Builds the internal texture and transform for the gradient.
   * Called automatically when the gradient is first used.
   * @internal
   */
  buildLinearGradient() {
    if (this.texture)
      return;
    let { x: t, y: e } = this.start, { x: s, y: r } = this.end, n = s - t, o = r - e;
    const a = n < 0 || o < 0;
    if (this._wrapMode === "clamp-to-edge") {
      if (n < 0) {
        const m = t;
        t = s, s = m, n *= -1;
      }
      if (o < 0) {
        const m = e;
        e = r, r = m, o *= -1;
      }
    }
    const h = this.colorStops.length ? this.colorStops : ra, l = this._textureSize, { canvas: c, context: u } = oa(l, 1), f = a ? u.createLinearGradient(this._textureSize, 0, 0, 0) : u.createLinearGradient(0, 0, this._textureSize, 0);
    na(f, h), u.fillStyle = f, u.fillRect(0, 0, l, 1), this.texture = new O({
      source: new rs({
        resource: c,
        addressMode: this._wrapMode
      })
    });
    const d = Math.sqrt(n * n + o * o), _ = Math.atan2(o, n), p = new z();
    p.scale(d / l, 1), p.rotate(_), p.translate(t, e), this.textureSpace === "local" && p.scale(l, l), this.transform = p;
  }
  /**
   * Builds the internal texture and transform for the gradient.
   * Called automatically when the gradient is first used.
   * @internal
   */
  buildGradient() {
    this.texture || this._tick++, this.type === "linear" ? this.buildLinearGradient() : this.buildRadialGradient();
  }
  /**
   * Builds the internal texture and transform for the radial gradient.
   * Called automatically when the gradient is first used.
   * @internal
   */
  buildRadialGradient() {
    if (this.texture)
      return;
    const t = this.colorStops.length ? this.colorStops : ra, e = this._textureSize, { canvas: s, context: r } = oa(e, e), { x: n, y: o } = this.center, { x: a, y: h } = this.outerCenter, l = this.innerRadius, c = this.outerRadius, u = a - c, f = h - c, d = e / (c * 2), _ = (n - u) * d, p = (o - f) * d, m = r.createRadialGradient(
      _,
      p,
      l * d,
      (a - u) * d,
      (h - f) * d,
      c * d
    );
    na(m, t), r.fillStyle = t[t.length - 1].color, r.fillRect(0, 0, e, e), r.fillStyle = m, r.translate(_, p), r.rotate(this.rotation), r.scale(1, this.scale), r.translate(-_, -p), r.fillRect(0, 0, e, e), this.texture = new O({
      source: new rs({
        resource: s,
        addressMode: this._wrapMode
      })
    });
    const g = new z();
    g.scale(1 / d, 1 / d), g.translate(u, f), this.textureSpace === "local" && g.scale(e, e), this.transform = g;
  }
  /** Destroys the gradient, releasing resources. This will also destroy the internal texture. */
  destroy() {
    this.texture?.destroy(!0), this.texture = null, this.transform = null, this.colorStops = [], this.start = null, this.end = null, this.center = null, this.outerCenter = null;
  }
  /**
   * Returns a unique key for this gradient instance.
   * This key is used for caching and texture management.
   * @returns {string} Unique key for the gradient
   */
  get styleKey() {
    return `fill-gradient-${this.uid}-${this._tick}`;
  }
};
to.defaultLinearOptions = {
  start: { x: 0, y: 0 },
  end: { x: 0, y: 1 },
  colorStops: [],
  textureSpace: "local",
  type: "linear",
  textureSize: 256,
  wrapMode: "clamp-to-edge"
};
to.defaultRadialOptions = {
  center: { x: 0.5, y: 0.5 },
  innerRadius: 0,
  outerRadius: 0.5,
  colorStops: [],
  scale: 1,
  textureSpace: "local",
  type: "radial",
  textureSize: 256,
  wrapMode: "clamp-to-edge"
};
let Te = to;
function na(i, t) {
  for (let e = 0; e < t.length; e++) {
    const s = t[e];
    i.addColorStop(s.offset, s.color);
  }
}
function oa(i, t) {
  const e = q.get().createCanvas(i, t), s = e.getContext("2d");
  return { canvas: e, context: s };
}
function uf(i) {
  let t = i[0] ?? {};
  return (typeof t == "number" || i[1]) && (W("8.5.2", "use options object instead"), t = {
    type: "linear",
    start: { x: i[0], y: i[1] },
    end: { x: i[2], y: i[3] },
    textureSpace: i[4],
    textureSize: i[5] ?? Te.defaultLinearOptions.textureSize
  }), t;
}
const aa = {
  repeat: {
    addressModeU: "repeat",
    addressModeV: "repeat"
  },
  "repeat-x": {
    addressModeU: "repeat",
    addressModeV: "clamp-to-edge"
  },
  "repeat-y": {
    addressModeU: "clamp-to-edge",
    addressModeV: "repeat"
  },
  "no-repeat": {
    addressModeU: "clamp-to-edge",
    addressModeV: "clamp-to-edge"
  }
};
class _r {
  constructor(t, e) {
    this.uid = ot("fillPattern"), this._tick = 0, this.transform = new z(), this.texture = t, this.transform.scale(
      1 / t.frame.width,
      1 / t.frame.height
    ), e && (t.source.style.addressModeU = aa[e].addressModeU, t.source.style.addressModeV = aa[e].addressModeV);
  }
  /**
   * Sets the transform for the pattern
   * @param transform - The transform matrix to apply to the pattern.
   * If not provided, the pattern will use the default transform.
   */
  setTransform(t) {
    const e = this.texture;
    this.transform.copyFrom(t), this.transform.invert(), this.transform.scale(
      1 / e.frame.width,
      1 / e.frame.height
    ), this._tick++;
  }
  /** Internal texture used to render the gradient */
  get texture() {
    return this._texture;
  }
  set texture(t) {
    this._texture !== t && (this._texture = t, this._tick++);
  }
  /**
   * Returns a unique key for this instance.
   * This key is used for caching.
   * @returns {string} Unique key for the instance
   */
  get styleKey() {
    return `fill-pattern-${this.uid}-${this._tick}`;
  }
  /** Destroys the fill pattern, releasing resources. This will also destroy the internal texture. */
  destroy() {
    this.texture.destroy(!0), this.texture = null;
  }
}
var Ur, ha;
function df() {
  if (ha) return Ur;
  ha = 1, Ur = e;
  var i = { a: 7, c: 6, h: 1, l: 2, m: 2, q: 4, s: 4, t: 2, v: 1, z: 0 }, t = /([astvzqmhlc])([^astvzqmhlc]*)/ig;
  function e(n) {
    var o = [];
    return n.replace(t, function(a, h, l) {
      var c = h.toLowerCase();
      for (l = r(l), c == "m" && l.length > 2 && (o.push([h].concat(l.splice(0, 2))), c = "l", h = h == "m" ? "l" : "L"); ; ) {
        if (l.length == i[c])
          return l.unshift(h), o.push(l);
        if (l.length < i[c]) throw new Error("malformed path data");
        o.push([h].concat(l.splice(0, i[c])));
      }
    }), o;
  }
  var s = /-?[0-9]*\.?[0-9]+(?:e[-+]?\d+)?/ig;
  function r(n) {
    var o = n.match(s);
    return o ? o.map(Number) : [];
  }
  return Ur;
}
var ff = df();
const pf = /* @__PURE__ */ vh(ff);
function _f(i, t) {
  const e = pf(i), s = [];
  let r = null, n = 0, o = 0;
  for (let a = 0; a < e.length; a++) {
    const h = e[a], l = h[0], c = h;
    switch (l) {
      case "M":
        n = c[1], o = c[2], t.moveTo(n, o);
        break;
      case "m":
        n += c[1], o += c[2], t.moveTo(n, o);
        break;
      case "H":
        n = c[1], t.lineTo(n, o);
        break;
      case "h":
        n += c[1], t.lineTo(n, o);
        break;
      case "V":
        o = c[1], t.lineTo(n, o);
        break;
      case "v":
        o += c[1], t.lineTo(n, o);
        break;
      case "L":
        n = c[1], o = c[2], t.lineTo(n, o);
        break;
      case "l":
        n += c[1], o += c[2], t.lineTo(n, o);
        break;
      case "C":
        n = c[5], o = c[6], t.bezierCurveTo(
          c[1],
          c[2],
          // First control point
          c[3],
          c[4],
          // Second control point
          n,
          o
          // End point
        );
        break;
      case "c":
        t.bezierCurveTo(
          n + c[1],
          o + c[2],
          // First control point
          n + c[3],
          o + c[4],
          // Second control point
          n + c[5],
          o + c[6]
          // End point
        ), n += c[5], o += c[6];
        break;
      case "S":
        n = c[3], o = c[4], t.bezierCurveToShort(
          c[1],
          c[2],
          // Control point
          n,
          o
          // End point
        );
        break;
      case "s":
        t.bezierCurveToShort(
          n + c[1],
          o + c[2],
          // Control point
          n + c[3],
          o + c[4]
          // End point
        ), n += c[3], o += c[4];
        break;
      case "Q":
        n = c[3], o = c[4], t.quadraticCurveTo(
          c[1],
          c[2],
          // Control point
          n,
          o
          // End point
        );
        break;
      case "q":
        t.quadraticCurveTo(
          n + c[1],
          o + c[2],
          // Control point
          n + c[3],
          o + c[4]
          // End point
        ), n += c[3], o += c[4];
        break;
      case "T":
        n = c[1], o = c[2], t.quadraticCurveToShort(
          n,
          o
          // End point
        );
        break;
      case "t":
        n += c[1], o += c[2], t.quadraticCurveToShort(
          n,
          o
          // End point
        );
        break;
      case "A":
        n = c[6], o = c[7], t.arcToSvg(
          c[1],
          // rx
          c[2],
          // ry
          c[3],
          // x-axis-rotation
          c[4],
          // large-arc-flag
          c[5],
          // sweep-flag
          n,
          o
          // End point
        );
        break;
      case "a":
        n += c[6], o += c[7], t.arcToSvg(
          c[1],
          // rx
          c[2],
          // ry
          c[3],
          // x-axis-rotation
          c[4],
          // large-arc-flag
          c[5],
          // sweep-flag
          n,
          o
          // End point
        );
        break;
      case "Z":
      case "z":
        t.closePath(), s.length > 0 && (r = s.pop(), r ? (n = r.startX, o = r.startY) : (n = 0, o = 0)), r = null;
        break;
      default:
        Q(`Unknown SVG path command: ${l}`);
    }
    l !== "Z" && l !== "z" && r === null && (r = { startX: n, startY: o }, s.push(r));
  }
  return t;
}
class eo {
  /**
   * @param x - The X coordinate of the center of this circle
   * @param y - The Y coordinate of the center of this circle
   * @param radius - The radius of the circle
   */
  constructor(t = 0, e = 0, s = 0) {
    this.type = "circle", this.x = t, this.y = e, this.radius = s;
  }
  /**
   * Creates a clone of this Circle instance.
   * @example
   * ```ts
   * // Basic circle cloning
   * const original = new Circle(100, 100, 50);
   * const copy = original.clone();
   *
   * // Clone and modify
   * const modified = original.clone();
   * modified.radius = 75;
   *
   * // Verify independence
   * console.log(original.radius); // 50
   * console.log(modified.radius); // 75
   * ```
   * @returns A copy of the Circle
   * @see {@link Circle.copyFrom} For copying into existing circle
   * @see {@link Circle.copyTo} For copying to another circle
   */
  clone() {
    return new eo(this.x, this.y, this.radius);
  }
  /**
   * Checks whether the x and y coordinates given are contained within this circle.
   *
   * Uses the distance formula to determine if a point is inside the circle's radius.
   *
   * Commonly used for hit testing in PixiJS events and graphics.
   * @example
   * ```ts
   * // Basic containment check
   * const circle = new Circle(100, 100, 50);
   * const isInside = circle.contains(120, 120);
   *
   * // Check mouse position
   * const circle = new Circle(0, 0, 100);
   * container.hitArea = circle;
   * container.on('pointermove', (e) => {
   *     // only called if pointer is within circle
   * });
   * ```
   * @param x - The X coordinate of the point to test
   * @param y - The Y coordinate of the point to test
   * @returns Whether the x/y coordinates are within this Circle
   * @see {@link Circle.strokeContains} For checking stroke intersection
   * @see {@link Circle.getBounds} For getting bounding box
   */
  contains(t, e) {
    if (this.radius <= 0)
      return !1;
    const s = this.radius * this.radius;
    let r = this.x - t, n = this.y - e;
    return r *= r, n *= n, r + n <= s;
  }
  /**
   * Checks whether the x and y coordinates given are contained within this circle including the stroke.
   * @example
   * ```ts
   * // Basic stroke check
   * const circle = new Circle(100, 100, 50);
   * const isOnStroke = circle.strokeContains(150, 100, 4); // 4px line width
   *
   * // Check with different alignments
   * const innerStroke = circle.strokeContains(150, 100, 4, 1);   // Inside
   * const centerStroke = circle.strokeContains(150, 100, 4, 0.5); // Centered
   * const outerStroke = circle.strokeContains(150, 100, 4, 0);   // Outside
   * ```
   * @param x - The X coordinate of the point to test
   * @param y - The Y coordinate of the point to test
   * @param width - The width of the line to check
   * @param alignment - The alignment of the stroke, 0.5 by default
   * @returns Whether the x/y coordinates are within this Circle's stroke
   * @see {@link Circle.contains} For checking fill containment
   * @see {@link Circle.getBounds} For getting stroke bounds
   */
  strokeContains(t, e, s, r = 0.5) {
    if (this.radius === 0)
      return !1;
    const n = this.x - t, o = this.y - e, a = this.radius, h = (1 - r) * s, l = Math.sqrt(n * n + o * o);
    return l <= a + h && l > a - (s - h);
  }
  /**
   * Returns the framing rectangle of the circle as a Rectangle object.
   * @example
   * ```ts
   * // Basic bounds calculation
   * const circle = new Circle(100, 100, 50);
   * const bounds = circle.getBounds();
   * // bounds: x=50, y=50, width=100, height=100
   *
   * // Reuse existing rectangle
   * const rect = new Rectangle();
   * circle.getBounds(rect);
   * ```
   * @param out - Optional Rectangle object to store the result
   * @returns The framing rectangle
   * @see {@link Rectangle} For rectangle properties
   * @see {@link Circle.contains} For point containment
   */
  getBounds(t) {
    return t || (t = new tt()), t.x = this.x - this.radius, t.y = this.y - this.radius, t.width = this.radius * 2, t.height = this.radius * 2, t;
  }
  /**
   * Copies another circle to this one.
   * @example
   * ```ts
   * // Basic copying
   * const source = new Circle(100, 100, 50);
   * const target = new Circle();
   * target.copyFrom(source);
   * ```
   * @param circle - The circle to copy from
   * @returns Returns itself
   * @see {@link Circle.copyTo} For copying to another circle
   * @see {@link Circle.clone} For creating new circle copy
   */
  copyFrom(t) {
    return this.x = t.x, this.y = t.y, this.radius = t.radius, this;
  }
  /**
   * Copies this circle to another one.
   * @example
   * ```ts
   * // Basic copying
   * const source = new Circle(100, 100, 50);
   * const target = new Circle();
   * source.copyTo(target);
   * ```
   * @param circle - The circle to copy to
   * @returns Returns given parameter
   * @see {@link Circle.copyFrom} For copying from another circle
   * @see {@link Circle.clone} For creating new circle copy
   */
  copyTo(t) {
    return t.copyFrom(this), t;
  }
  toString() {
    return `[pixi.js/math:Circle x=${this.x} y=${this.y} radius=${this.radius}]`;
  }
}
class so {
  /**
   * @param x - The X coordinate of the center of this ellipse
   * @param y - The Y coordinate of the center of this ellipse
   * @param halfWidth - The half width of this ellipse
   * @param halfHeight - The half height of this ellipse
   */
  constructor(t = 0, e = 0, s = 0, r = 0) {
    this.type = "ellipse", this.x = t, this.y = e, this.halfWidth = s, this.halfHeight = r;
  }
  /**
   * Creates a clone of this Ellipse instance.
   * @example
   * ```ts
   * // Basic cloning
   * const original = new Ellipse(100, 100, 50, 25);
   * const copy = original.clone();
   *
   * // Clone and modify
   * const modified = original.clone();
   * modified.halfWidth *= 2;
   * modified.halfHeight *= 2;
   *
   * // Verify independence
   * console.log(original.halfWidth);  // 50
   * console.log(modified.halfWidth);  // 100
   * ```
   * @returns A copy of the ellipse
   * @see {@link Ellipse.copyFrom} For copying into existing ellipse
   * @see {@link Ellipse.copyTo} For copying to another ellipse
   */
  clone() {
    return new so(this.x, this.y, this.halfWidth, this.halfHeight);
  }
  /**
   * Checks whether the x and y coordinates given are contained within this ellipse.
   * Uses normalized coordinates and the ellipse equation to determine containment.
   * @example
   * ```ts
   * // Basic containment check
   * const ellipse = new Ellipse(100, 100, 50, 25);
   * const isInside = ellipse.contains(120, 110);
   * ```
   * @remarks
   * - Uses ellipse equation (x²/a² + y²/b² ≤ 1)
   * - Returns false if dimensions are 0 or negative
   * - Normalized to center (0,0) for calculation
   * @param x - The X coordinate of the point to test
   * @param y - The Y coordinate of the point to test
   * @returns Whether the x/y coords are within this ellipse
   * @see {@link Ellipse.strokeContains} For checking stroke intersection
   * @see {@link Ellipse.getBounds} For getting containing rectangle
   */
  contains(t, e) {
    if (this.halfWidth <= 0 || this.halfHeight <= 0)
      return !1;
    let s = (t - this.x) / this.halfWidth, r = (e - this.y) / this.halfHeight;
    return s *= s, r *= r, s + r <= 1;
  }
  /**
   * Checks whether the x and y coordinates given are contained within this ellipse including stroke.
   * @example
   * ```ts
   * // Basic stroke check
   * const ellipse = new Ellipse(100, 100, 50, 25);
   * const isOnStroke = ellipse.strokeContains(150, 100, 4); // 4px line width
   *
   * // Check with different alignments
   * const innerStroke = ellipse.strokeContains(150, 100, 4, 1);   // Inside
   * const centerStroke = ellipse.strokeContains(150, 100, 4, 0.5); // Centered
   * const outerStroke = ellipse.strokeContains(150, 100, 4, 0);   // Outside
   * ```
   * @remarks
   * - Uses normalized ellipse equations
   * - Considers stroke alignment
   * - Returns false if dimensions are 0
   * @param x - The X coordinate of the point to test
   * @param y - The Y coordinate of the point to test
   * @param strokeWidth - The width of the line to check
   * @param alignment - The alignment of the stroke (1 = inner, 0.5 = centered, 0 = outer)
   * @returns Whether the x/y coords are within this ellipse's stroke
   * @see {@link Ellipse.contains} For checking fill containment
   * @see {@link Ellipse.getBounds} For getting stroke bounds
   */
  strokeContains(t, e, s, r = 0.5) {
    const { halfWidth: n, halfHeight: o } = this;
    if (n <= 0 || o <= 0)
      return !1;
    const a = s * (1 - r), h = s - a, l = n - h, c = o - h, u = n + a, f = o + a, d = t - this.x, _ = e - this.y, p = d * d / (l * l) + _ * _ / (c * c), m = d * d / (u * u) + _ * _ / (f * f);
    return p > 1 && m <= 1;
  }
  /**
   * Returns the framing rectangle of the ellipse as a Rectangle object.
   * @example
   * ```ts
   * // Basic bounds calculation
   * const ellipse = new Ellipse(100, 100, 50, 25);
   * const bounds = ellipse.getBounds();
   * // bounds: x=50, y=75, width=100, height=50
   *
   * // Reuse existing rectangle
   * const rect = new Rectangle();
   * ellipse.getBounds(rect);
   * ```
   * @remarks
   * - Creates Rectangle if none provided
   * - Top-left is (x-halfWidth, y-halfHeight)
   * - Width is halfWidth * 2
   * - Height is halfHeight * 2
   * @param out - Optional Rectangle object to store the result
   * @returns The framing rectangle
   * @see {@link Rectangle} For rectangle properties
   * @see {@link Ellipse.contains} For checking if a point is inside
   */
  getBounds(t) {
    return t || (t = new tt()), t.x = this.x - this.halfWidth, t.y = this.y - this.halfHeight, t.width = this.halfWidth * 2, t.height = this.halfHeight * 2, t;
  }
  /**
   * Copies another ellipse to this one.
   * @example
   * ```ts
   * // Basic copying
   * const source = new Ellipse(100, 100, 50, 25);
   * const target = new Ellipse();
   * target.copyFrom(source);
   * ```
   * @param ellipse - The ellipse to copy from
   * @returns Returns itself
   * @see {@link Ellipse.copyTo} For copying to another ellipse
   * @see {@link Ellipse.clone} For creating new ellipse copy
   */
  copyFrom(t) {
    return this.x = t.x, this.y = t.y, this.halfWidth = t.halfWidth, this.halfHeight = t.halfHeight, this;
  }
  /**
   * Copies this ellipse to another one.
   * @example
   * ```ts
   * // Basic copying
   * const source = new Ellipse(100, 100, 50, 25);
   * const target = new Ellipse();
   * source.copyTo(target);
   * ```
   * @param ellipse - The ellipse to copy to
   * @returns Returns given parameter
   * @see {@link Ellipse.copyFrom} For copying from another ellipse
   * @see {@link Ellipse.clone} For creating new ellipse copy
   */
  copyTo(t) {
    return t.copyFrom(this), t;
  }
  toString() {
    return `[pixi.js/math:Ellipse x=${this.x} y=${this.y} halfWidth=${this.halfWidth} halfHeight=${this.halfHeight}]`;
  }
}
function mf(i, t, e, s, r, n) {
  const o = i - e, a = t - s, h = r - e, l = n - s, c = o * h + a * l, u = h * h + l * l;
  let f = -1;
  u !== 0 && (f = c / u);
  let d, _;
  f < 0 ? (d = e, _ = s) : f > 1 ? (d = r, _ = n) : (d = e + f * h, _ = s + f * l);
  const p = i - d, m = t - _;
  return p * p + m * m;
}
let gf, yf;
class ei {
  /**
   * @param points - This can be an array of Points
   *  that form the polygon, a flat array of numbers that will be interpreted as [x,y, x,y, ...], or
   *  the arguments passed can be all the points of the polygon e.g.
   *  `new Polygon(new Point(), new Point(), ...)`, or the arguments passed can be flat
   *  x,y values e.g. `new Polygon(x,y, x,y, x,y, ...)` where `x` and `y` are Numbers.
   */
  constructor(...t) {
    this.type = "polygon";
    let e = Array.isArray(t[0]) ? t[0] : t;
    if (typeof e[0] != "number") {
      const s = [];
      for (let r = 0, n = e.length; r < n; r++)
        s.push(e[r].x, e[r].y);
      e = s;
    }
    this.points = e, this.closePath = !0;
  }
  /**
   * Determines whether the polygon's points are arranged in a clockwise direction.
   * Uses the shoelace formula (surveyor's formula) to calculate the signed area.
   *
   * A positive area indicates clockwise winding, while negative indicates counter-clockwise.
   *
   * The formula sums up the cross products of adjacent vertices:
   * For each pair of adjacent points (x1,y1) and (x2,y2), we calculate (x1*y2 - x2*y1)
   * The final sum divided by 2 gives the signed area - positive for clockwise.
   * @example
   * ```ts
   * // Check polygon winding
   * const polygon = new Polygon([0, 0, 100, 0, 50, 100]);
   * console.log(polygon.isClockwise()); // Check direction
   *
   * // Use in path construction
   * const hole = new Polygon([25, 25, 75, 25, 75, 75, 25, 75]);
   * if (hole.isClockwise() === shape.isClockwise()) {
   *     hole.points.reverse(); // Reverse for proper hole winding
   * }
   * ```
   * @returns `true` if the polygon's points are arranged clockwise, `false` if counter-clockwise
   */
  isClockwise() {
    let t = 0;
    const e = this.points, s = e.length;
    for (let r = 0; r < s; r += 2) {
      const n = e[r], o = e[r + 1], a = e[(r + 2) % s], h = e[(r + 3) % s];
      t += (a - n) * (h + o);
    }
    return t < 0;
  }
  /**
   * Checks if this polygon completely contains another polygon.
   * Used for detecting holes in shapes, like when parsing SVG paths.
   * @example
   * ```ts
   * // Basic containment check
   * const outerSquare = new Polygon([0,0, 100,0, 100,100, 0,100]); // A square
   * const innerSquare = new Polygon([25,25, 75,25, 75,75, 25,75]); // A smaller square inside
   *
   * outerSquare.containsPolygon(innerSquare); // Returns true
   * innerSquare.containsPolygon(outerSquare); // Returns false
   * ```
   * @remarks
   * - Uses bounds check for quick rejection
   * - Tests all points for containment
   * @param polygon - The polygon to test for containment
   * @returns True if this polygon completely contains the other polygon
   * @see {@link Polygon.contains} For single point testing
   * @see {@link Polygon.getBounds} For bounds calculation
   */
  containsPolygon(t) {
    const e = this.getBounds(gf), s = t.getBounds(yf);
    if (!e.containsRect(s))
      return !1;
    const r = t.points;
    for (let n = 0; n < r.length; n += 2) {
      const o = r[n], a = r[n + 1];
      if (!this.contains(o, a))
        return !1;
    }
    return !0;
  }
  /**
   * Creates a clone of this polygon.
   * @example
   * ```ts
   * // Basic cloning
   * const original = new Polygon([0, 0, 100, 0, 50, 100]);
   * const copy = original.clone();
   *
   * // Clone and modify
   * const modified = original.clone();
   * modified.points[0] = 10; // Modify first x coordinate
   * ```
   * @returns A copy of the polygon
   * @see {@link Polygon.copyFrom} For copying into existing polygon
   * @see {@link Polygon.copyTo} For copying to another polygon
   */
  clone() {
    const t = this.points.slice(), e = new ei(t);
    return e.closePath = this.closePath, e;
  }
  /**
   * Checks whether the x and y coordinates passed to this function are contained within this polygon.
   * Uses raycasting algorithm for point-in-polygon testing.
   * @example
   * ```ts
   * // Basic containment check
   * const polygon = new Polygon([0, 0, 100, 0, 50, 100]);
   * const isInside = polygon.contains(25, 25); // true
   * ```
   * @param x - The X coordinate of the point to test
   * @param y - The Y coordinate of the point to test
   * @returns Whether the x/y coordinates are within this polygon
   * @see {@link Polygon.strokeContains} For checking stroke intersection
   * @see {@link Polygon.containsPolygon} For polygon-in-polygon testing
   */
  contains(t, e) {
    let s = !1;
    const r = this.points.length / 2;
    for (let n = 0, o = r - 1; n < r; o = n++) {
      const a = this.points[n * 2], h = this.points[n * 2 + 1], l = this.points[o * 2], c = this.points[o * 2 + 1];
      h > e != c > e && t < (l - a) * ((e - h) / (c - h)) + a && (s = !s);
    }
    return s;
  }
  /**
   * Checks whether the x and y coordinates given are contained within this polygon including the stroke.
   * @example
   * ```ts
   * // Basic stroke check
   * const polygon = new Polygon([0, 0, 100, 0, 50, 100]);
   * const isOnStroke = polygon.strokeContains(25, 25, 4); // 4px line width
   *
   * // Check with different alignments
   * const innerStroke = polygon.strokeContains(25, 25, 4, 1);   // Inside
   * const centerStroke = polygon.strokeContains(25, 25, 4, 0.5); // Centered
   * const outerStroke = polygon.strokeContains(25, 25, 4, 0);   // Outside
   * ```
   * @param x - The X coordinate of the point to test
   * @param y - The Y coordinate of the point to test
   * @param strokeWidth - The width of the line to check
   * @param alignment - The alignment of the stroke (1 = inner, 0.5 = centered, 0 = outer)
   * @returns Whether the x/y coordinates are within this polygon's stroke
   * @see {@link Polygon.contains} For checking fill containment
   * @see {@link Polygon.getBounds} For getting stroke bounds
   */
  strokeContains(t, e, s, r = 0.5) {
    const n = s * s, o = n * (1 - r), a = n - o, { points: h } = this, l = h.length - (this.closePath ? 0 : 2);
    for (let c = 0; c < l; c += 2) {
      const u = h[c], f = h[c + 1], d = h[(c + 2) % h.length], _ = h[(c + 3) % h.length], p = mf(t, e, u, f, d, _), m = Math.sign((d - u) * (e - f) - (_ - f) * (t - u));
      if (p <= (m < 0 ? a : o))
        return !0;
    }
    return !1;
  }
  /**
   * Returns the framing rectangle of the polygon as a Rectangle object.
   * @example
   * ```ts
   * // Basic bounds calculation
   * const polygon = new Polygon([0, 0, 100, 0, 50, 100]);
   * const bounds = polygon.getBounds();
   * // bounds: x=0, y=0, width=100, height=100
   *
   * // Reuse existing rectangle
   * const rect = new Rectangle();
   * polygon.getBounds(rect);
   * ```
   * @param out - Optional rectangle to store the result
   * @returns The framing rectangle
   * @see {@link Rectangle} For rectangle properties
   * @see {@link Polygon.contains} For checking if a point is inside
   */
  getBounds(t) {
    t || (t = new tt());
    const e = this.points;
    let s = 1 / 0, r = -1 / 0, n = 1 / 0, o = -1 / 0;
    for (let a = 0, h = e.length; a < h; a += 2) {
      const l = e[a], c = e[a + 1];
      s = l < s ? l : s, r = l > r ? l : r, n = c < n ? c : n, o = c > o ? c : o;
    }
    return t.x = s, t.width = r - s, t.y = n, t.height = o - n, t;
  }
  /**
   * Copies another polygon to this one.
   * @example
   * ```ts
   * // Basic copying
   * const source = new Polygon([0, 0, 100, 0, 50, 100]);
   * const target = new Polygon();
   * target.copyFrom(source);
   * ```
   * @param polygon - The polygon to copy from
   * @returns Returns itself
   * @see {@link Polygon.copyTo} For copying to another polygon
   * @see {@link Polygon.clone} For creating new polygon copy
   */
  copyFrom(t) {
    return this.points = t.points.slice(), this.closePath = t.closePath, this;
  }
  /**
   * Copies this polygon to another one.
   * @example
   * ```ts
   * // Basic copying
   * const source = new Polygon([0, 0, 100, 0, 50, 100]);
   * const target = new Polygon();
   * source.copyTo(target);
   * ```
   * @param polygon - The polygon to copy to
   * @returns Returns given parameter
   * @see {@link Polygon.copyFrom} For copying from another polygon
   * @see {@link Polygon.clone} For creating new polygon copy
   */
  copyTo(t) {
    return t.copyFrom(this), t;
  }
  toString() {
    return `[pixi.js/math:PolygoncloseStroke=${this.closePath}points=${this.points.reduce((t, e) => `${t}, ${e}`, "")}]`;
  }
  /**
   * Get the last X coordinate of the polygon.
   * @example
   * ```ts
   * // Basic coordinate access
   * const polygon = new Polygon([0, 0, 100, 200, 300, 400]);
   * console.log(polygon.lastX); // 300
   * ```
   * @readonly
   * @returns The x-coordinate of the last vertex
   * @see {@link Polygon.lastY} For last Y coordinate
   * @see {@link Polygon.points} For raw points array
   */
  get lastX() {
    return this.points[this.points.length - 2];
  }
  /**
   * Get the last Y coordinate of the polygon.
   * @example
   * ```ts
   * // Basic coordinate access
   * const polygon = new Polygon([0, 0, 100, 200, 300, 400]);
   * console.log(polygon.lastY); // 400
   * ```
   * @readonly
   * @returns The y-coordinate of the last vertex
   * @see {@link Polygon.lastX} For last X coordinate
   * @see {@link Polygon.points} For raw points array
   */
  get lastY() {
    return this.points[this.points.length - 1];
  }
  /**
   * Get the last X coordinate of the polygon.
   * @readonly
   * @deprecated since 8.11.0, use {@link Polygon.lastX} instead.
   */
  get x() {
    return W("8.11.0", "Polygon.lastX is deprecated, please use Polygon.lastX instead."), this.points[this.points.length - 2];
  }
  /**
   * Get the last Y coordinate of the polygon.
   * @readonly
   * @deprecated since 8.11.0, use {@link Polygon.lastY} instead.
   */
  get y() {
    return W("8.11.0", "Polygon.y is deprecated, please use Polygon.lastY instead."), this.points[this.points.length - 1];
  }
  /**
   * Get the first X coordinate of the polygon.
   * @example
   * ```ts
   * // Basic coordinate access
   * const polygon = new Polygon([0, 0, 100, 200, 300, 400]);
   * console.log(polygon.x); // 0
   * ```
   * @readonly
   * @returns The x-coordinate of the first vertex
   * @see {@link Polygon.startY} For first Y coordinate
   * @see {@link Polygon.points} For raw points array
   */
  get startX() {
    return this.points[0];
  }
  /**
   * Get the first Y coordinate of the polygon.
   * @example
   * ```ts
   * // Basic coordinate access
   * const polygon = new Polygon([0, 0, 100, 200, 300, 400]);
   * console.log(polygon.y); // 0
   * ```
   * @readonly
   * @returns The y-coordinate of the first vertex
   * @see {@link Polygon.startX} For first X coordinate
   * @see {@link Polygon.points} For raw points array
   */
  get startY() {
    return this.points[1];
  }
}
const Di = (i, t, e, s, r, n, o) => {
  const a = i - e, h = t - s, l = Math.sqrt(a * a + h * h);
  return l >= r - n && l <= r + o;
};
class io {
  /**
   * @param x - The X coordinate of the upper-left corner of the rounded rectangle
   * @param y - The Y coordinate of the upper-left corner of the rounded rectangle
   * @param width - The overall width of this rounded rectangle
   * @param height - The overall height of this rounded rectangle
   * @param radius - Controls the radius of the rounded corners
   */
  constructor(t = 0, e = 0, s = 0, r = 0, n = 20) {
    this.type = "roundedRectangle", this.x = t, this.y = e, this.width = s, this.height = r, this.radius = n;
  }
  /**
   * Returns the framing rectangle of the rounded rectangle as a Rectangle object
   * @example
   * ```ts
   * // Basic bounds calculation
   * const rect = new RoundedRectangle(100, 100, 200, 150, 20);
   * const bounds = rect.getBounds();
   * // bounds: x=100, y=100, width=200, height=150
   *
   * // Reuse existing rectangle
   * const out = new Rectangle();
   * rect.getBounds(out);
   * ```
   * @remarks
   * - Rectangle matches outer dimensions
   * - Ignores corner radius
   * @param out - Optional rectangle to store the result
   * @returns The framing rectangle
   * @see {@link Rectangle} For rectangle properties
   * @see {@link RoundedRectangle.contains} For checking if a point is inside
   */
  getBounds(t) {
    return t || (t = new tt()), t.x = this.x, t.y = this.y, t.width = this.width, t.height = this.height, t;
  }
  /**
   * Creates a clone of this Rounded Rectangle.
   * @example
   * ```ts
   * // Basic cloning
   * const original = new RoundedRectangle(100, 100, 200, 150, 20);
   * const copy = original.clone();
   *
   * // Clone and modify
   * const modified = original.clone();
   * modified.radius = 30;
   * modified.width *= 2;
   *
   * // Verify independence
   * console.log(original.radius);  // 20
   * console.log(modified.radius);  // 30
   * ```
   * @returns A copy of the rounded rectangle
   * @see {@link RoundedRectangle.copyFrom} For copying into existing rectangle
   * @see {@link RoundedRectangle.copyTo} For copying to another rectangle
   */
  clone() {
    return new io(this.x, this.y, this.width, this.height, this.radius);
  }
  /**
   * Copies another rectangle to this one.
   * @example
   * ```ts
   * // Basic copying
   * const source = new RoundedRectangle(100, 100, 200, 150, 20);
   * const target = new RoundedRectangle();
   * target.copyFrom(source);
   *
   * // Chain with other operations
   * const rect = new RoundedRectangle()
   *     .copyFrom(source)
   *     .getBounds(rect);
   * ```
   * @param rectangle - The rectangle to copy from
   * @returns Returns itself
   * @see {@link RoundedRectangle.copyTo} For copying to another rectangle
   * @see {@link RoundedRectangle.clone} For creating new rectangle copy
   */
  copyFrom(t) {
    return this.x = t.x, this.y = t.y, this.width = t.width, this.height = t.height, this;
  }
  /**
   * Copies this rectangle to another one.
   * @example
   * ```ts
   * // Basic copying
   * const source = new RoundedRectangle(100, 100, 200, 150, 20);
   * const target = new RoundedRectangle();
   * source.copyTo(target);
   *
   * // Chain with other operations
   * const result = source
   *     .copyTo(new RoundedRectangle())
   *     .getBounds();
   * ```
   * @param rectangle - The rectangle to copy to
   * @returns Returns given parameter
   * @see {@link RoundedRectangle.copyFrom} For copying from another rectangle
   * @see {@link RoundedRectangle.clone} For creating new rectangle copy
   */
  copyTo(t) {
    return t.copyFrom(this), t;
  }
  /**
   * Checks whether the x and y coordinates given are contained within this Rounded Rectangle
   * @example
   * ```ts
   * // Basic containment check
   * const rect = new RoundedRectangle(100, 100, 200, 150, 20);
   * const isInside = rect.contains(150, 125); // true
   * // Check corner radius
   * const corner = rect.contains(100, 100); // false if within corner curve
   * ```
   * @remarks
   * - Returns false if width/height is 0 or negative
   * - Handles rounded corners with radius check
   * @param x - The X coordinate of the point to test
   * @param y - The Y coordinate of the point to test
   * @returns Whether the x/y coordinates are within this Rounded Rectangle
   * @see {@link RoundedRectangle.strokeContains} For checking stroke intersection
   * @see {@link RoundedRectangle.getBounds} For getting containing rectangle
   */
  contains(t, e) {
    if (this.width <= 0 || this.height <= 0)
      return !1;
    if (t >= this.x && t <= this.x + this.width && e >= this.y && e <= this.y + this.height) {
      const s = Math.max(0, Math.min(this.radius, Math.min(this.width, this.height) / 2));
      if (e >= this.y + s && e <= this.y + this.height - s || t >= this.x + s && t <= this.x + this.width - s)
        return !0;
      let r = t - (this.x + s), n = e - (this.y + s);
      const o = s * s;
      if (r * r + n * n <= o || (r = t - (this.x + this.width - s), r * r + n * n <= o) || (n = e - (this.y + this.height - s), r * r + n * n <= o) || (r = t - (this.x + s), r * r + n * n <= o))
        return !0;
    }
    return !1;
  }
  /**
   * Checks whether the x and y coordinates given are contained within this rectangle including the stroke.
   * @example
   * ```ts
   * // Basic stroke check
   * const rect = new RoundedRectangle(100, 100, 200, 150, 20);
   * const isOnStroke = rect.strokeContains(150, 100, 4); // 4px line width
   *
   * // Check with different alignments
   * const innerStroke = rect.strokeContains(150, 100, 4, 1);   // Inside
   * const centerStroke = rect.strokeContains(150, 100, 4, 0.5); // Centered
   * const outerStroke = rect.strokeContains(150, 100, 4, 0);   // Outside
   * ```
   * @param pX - The X coordinate of the point to test
   * @param pY - The Y coordinate of the point to test
   * @param strokeWidth - The width of the line to check
   * @param alignment - The alignment of the stroke (1 = inner, 0.5 = centered, 0 = outer)
   * @returns Whether the x/y coordinates are within this rectangle's stroke
   * @see {@link RoundedRectangle.contains} For checking fill containment
   * @see {@link RoundedRectangle.getBounds} For getting stroke bounds
   */
  strokeContains(t, e, s, r = 0.5) {
    const { x: n, y: o, width: a, height: h, radius: l } = this, c = s * (1 - r), u = s - c, f = n + l, d = o + l, _ = a - l * 2, p = h - l * 2, m = n + a, g = o + h;
    return (t >= n - c && t <= n + u || t >= m - u && t <= m + c) && e >= d && e <= d + p || (e >= o - c && e <= o + u || e >= g - u && e <= g + c) && t >= f && t <= f + _ ? !0 : (
      // Top-left
      t < f && e < d && Di(
        t,
        e,
        f,
        d,
        l,
        u,
        c
      ) || t > m - l && e < d && Di(
        t,
        e,
        m - l,
        d,
        l,
        u,
        c
      ) || t > m - l && e > g - l && Di(
        t,
        e,
        m - l,
        g - l,
        l,
        u,
        c
      ) || t < f && e > g - l && Di(
        t,
        e,
        f,
        g - l,
        l,
        u,
        c
      )
    );
  }
  toString() {
    return `[pixi.js/math:RoundedRectangle x=${this.x} y=${this.y}width=${this.width} height=${this.height} radius=${this.radius}]`;
  }
}
const vl = {};
function xf(i, t, e) {
  let s = 2166136261;
  for (let r = 0; r < t; r++)
    s ^= i[r].uid, s = Math.imul(s, 16777619), s >>>= 0;
  return vl[s] || bf(i, t, s, e);
}
function bf(i, t, e, s) {
  const r = {};
  let n = 0;
  for (let a = 0; a < s; a++) {
    const h = a < t ? i[a] : O.EMPTY.source;
    r[n++] = h.source, r[n++] = h.style;
  }
  const o = new Hi(r);
  return vl[e] = o, o;
}
class la {
  constructor(t) {
    typeof t == "number" ? this.rawBinaryData = new ArrayBuffer(t) : t instanceof Uint8Array ? this.rawBinaryData = t.buffer : this.rawBinaryData = t, this.uint32View = new Uint32Array(this.rawBinaryData), this.float32View = new Float32Array(this.rawBinaryData), this.size = this.rawBinaryData.byteLength;
  }
  /** View on the raw binary data as a `Int8Array`. */
  get int8View() {
    return this._int8View || (this._int8View = new Int8Array(this.rawBinaryData)), this._int8View;
  }
  /** View on the raw binary data as a `Uint8Array`. */
  get uint8View() {
    return this._uint8View || (this._uint8View = new Uint8Array(this.rawBinaryData)), this._uint8View;
  }
  /**  View on the raw binary data as a `Int16Array`. */
  get int16View() {
    return this._int16View || (this._int16View = new Int16Array(this.rawBinaryData)), this._int16View;
  }
  /** View on the raw binary data as a `Int32Array`. */
  get int32View() {
    return this._int32View || (this._int32View = new Int32Array(this.rawBinaryData)), this._int32View;
  }
  /** View on the raw binary data as a `Float64Array`. */
  get float64View() {
    return this._float64Array || (this._float64Array = new Float64Array(this.rawBinaryData)), this._float64Array;
  }
  /** View on the raw binary data as a `BigUint64Array`. */
  get bigUint64View() {
    return this._bigUint64Array || (this._bigUint64Array = new BigUint64Array(this.rawBinaryData)), this._bigUint64Array;
  }
  /**
   * Returns the view of the given type.
   * @param type - One of `int8`, `uint8`, `int16`,
   *    `uint16`, `int32`, `uint32`, and `float32`.
   * @returns - typed array of given type
   */
  view(t) {
    return this[`${t}View`];
  }
  /** Destroys all buffer references. Do not use after calling this. */
  destroy() {
    this.rawBinaryData = null, this._int8View = null, this._uint8View = null, this._int16View = null, this.uint16View = null, this._int32View = null, this.uint32View = null, this.float32View = null;
  }
  /**
   * Returns the size of the given type in bytes.
   * @param type - One of `int8`, `uint8`, `int16`,
   *   `uint16`, `int32`, `uint32`, and `float32`.
   * @returns - size of the type in bytes
   */
  static sizeOf(t) {
    switch (t) {
      case "int8":
      case "uint8":
        return 1;
      case "int16":
      case "uint16":
        return 2;
      case "int32":
      case "uint32":
      case "float32":
        return 4;
      default:
        throw new Error(`${t} isn't a valid view type`);
    }
  }
}
function ca(i, t) {
  const e = i.byteLength / 8 | 0, s = new Float64Array(i, 0, e);
  new Float64Array(t, 0, e).set(s);
  const n = i.byteLength - e * 8;
  if (n > 0) {
    const o = new Uint8Array(i, e * 8, n);
    new Uint8Array(t, e * 8, n).set(o);
  }
}
const wf = {
  normal: "normal-npm",
  add: "add-npm",
  screen: "screen-npm"
};
var vf = /* @__PURE__ */ ((i) => (i[i.DISABLED = 0] = "DISABLED", i[i.RENDERING_MASK_ADD = 1] = "RENDERING_MASK_ADD", i[i.MASK_ACTIVE = 2] = "MASK_ACTIVE", i[i.INVERSE_MASK_ACTIVE = 3] = "INVERSE_MASK_ACTIVE", i[i.RENDERING_MASK_REMOVE = 4] = "RENDERING_MASK_REMOVE", i[i.NONE = 5] = "NONE", i))(vf || {});
function ua(i, t) {
  return t.alphaMode === "no-premultiply-alpha" && wf[i] || i;
}
const Af = [
  "precision mediump float;",
  "void main(void){",
  "float test = 0.1;",
  "%forloop%",
  "gl_FragColor = vec4(0.0);",
  "}"
].join(`
`);
function Sf(i) {
  let t = "";
  for (let e = 0; e < i; ++e)
    e > 0 && (t += `
else `), e < i - 1 && (t += `if(test == ${e}.0){}`);
  return t;
}
function Tf(i, t) {
  if (i === 0)
    throw new Error("Invalid value of `0` passed to `checkMaxIfStatementsInShader`");
  const e = t.createShader(t.FRAGMENT_SHADER);
  try {
    for (; ; ) {
      const s = Af.replace(/%forloop%/gi, Sf(i));
      if (t.shaderSource(e, s), t.compileShader(e), !t.getShaderParameter(e, t.COMPILE_STATUS))
        i = i / 2 | 0;
      else
        break;
    }
  } finally {
    t.deleteShader(e);
  }
  return i;
}
let ls = null;
function Cf() {
  if (ls)
    return ls;
  const i = el();
  return ls = i.getParameter(i.MAX_TEXTURE_IMAGE_UNITS), ls = Tf(
    ls,
    i
  ), i.getExtension("WEBGL_lose_context")?.loseContext(), ls;
}
class Pf {
  constructor() {
    this.ids = /* @__PURE__ */ Object.create(null), this.textures = [], this.count = 0;
  }
  /** Clear the textures and their locations. */
  clear() {
    for (let t = 0; t < this.count; t++) {
      const e = this.textures[t];
      this.textures[t] = null, this.ids[e.uid] = null;
    }
    this.count = 0;
  }
}
class Mf {
  constructor() {
    this.renderPipeId = "batch", this.action = "startBatch", this.start = 0, this.size = 0, this.textures = new Pf(), this.blendMode = "normal", this.topology = "triangle-strip", this.canBundle = !0;
  }
  destroy() {
    this.textures = null, this.gpuBindGroup = null, this.bindGroup = null, this.batcher = null;
  }
}
const si = [];
let Qi = 0;
vi.register({
  clear: () => {
    if (si.length > 0)
      for (const i of si)
        i && i.destroy();
    si.length = 0, Qi = 0;
  }
});
function da() {
  return Qi > 0 ? si[--Qi] : new Mf();
}
function fa(i) {
  si[Qi++] = i;
}
let Us = 0;
const Al = class Sl {
  constructor(t) {
    this.uid = ot("batcher"), this.dirty = !0, this.batchIndex = 0, this.batches = [], this._elements = [], t = { ...Sl.defaultOptions, ...t }, t.maxTextures || (W("v8.8.0", "maxTextures is a required option for Batcher now, please pass it in the options"), t.maxTextures = Cf());
    const { maxTextures: e, attributesInitialSize: s, indicesInitialSize: r } = t;
    this.attributeBuffer = new la(s * 4), this.indexBuffer = new Uint16Array(r), this.maxTextures = e;
  }
  begin() {
    this.elementSize = 0, this.elementStart = 0, this.indexSize = 0, this.attributeSize = 0;
    for (let t = 0; t < this.batchIndex; t++)
      fa(this.batches[t]);
    this.batchIndex = 0, this._batchIndexStart = 0, this._batchIndexSize = 0, this.dirty = !0;
  }
  add(t) {
    this._elements[this.elementSize++] = t, t._indexStart = this.indexSize, t._attributeStart = this.attributeSize, t._batcher = this, this.indexSize += t.indexSize, this.attributeSize += t.attributeSize * this.vertexSize;
  }
  checkAndUpdateTexture(t, e) {
    const s = t._batch.textures.ids[e._source.uid];
    return !s && s !== 0 ? !1 : (t._textureId = s, t.texture = e, !0);
  }
  updateElement(t) {
    this.dirty = !0;
    const e = this.attributeBuffer;
    t.packAsQuad ? this.packQuadAttributes(
      t,
      e.float32View,
      e.uint32View,
      t._attributeStart,
      t._textureId
    ) : this.packAttributes(
      t,
      e.float32View,
      e.uint32View,
      t._attributeStart,
      t._textureId
    );
  }
  /**
   * breaks the batcher. This happens when a batch gets too big,
   * or we need to switch to a different type of rendering (a filter for example)
   * @param instructionSet
   */
  break(t) {
    const e = this._elements;
    if (!e[this.elementStart])
      return;
    let s = da(), r = s.textures;
    r.clear();
    const n = e[this.elementStart];
    let o = ua(n.blendMode, n.texture._source), a = n.topology;
    this.attributeSize * 4 > this.attributeBuffer.size && this._resizeAttributeBuffer(this.attributeSize * 4), this.indexSize > this.indexBuffer.length && this._resizeIndexBuffer(this.indexSize);
    const h = this.attributeBuffer.float32View, l = this.attributeBuffer.uint32View, c = this.indexBuffer;
    let u = this._batchIndexSize, f = this._batchIndexStart, d = "startBatch";
    const _ = this.maxTextures;
    for (let p = this.elementStart; p < this.elementSize; ++p) {
      const m = e[p];
      e[p] = null;
      const y = m.texture._source, x = ua(m.blendMode, y), b = o !== x || a !== m.topology;
      if (y._batchTick === Us && !b) {
        m._textureId = y._textureBindLocation, u += m.indexSize, m.packAsQuad ? (this.packQuadAttributes(
          m,
          h,
          l,
          m._attributeStart,
          m._textureId
        ), this.packQuadIndex(
          c,
          m._indexStart,
          m._attributeStart / this.vertexSize
        )) : (this.packAttributes(
          m,
          h,
          l,
          m._attributeStart,
          m._textureId
        ), this.packIndex(
          m,
          c,
          m._indexStart,
          m._attributeStart / this.vertexSize
        )), m._batch = s;
        continue;
      }
      y._batchTick = Us, (r.count >= _ || b) && (this._finishBatch(
        s,
        f,
        u - f,
        r,
        o,
        a,
        t,
        d
      ), d = "renderBatch", f = u, o = x, a = m.topology, s = da(), r = s.textures, r.clear(), ++Us), m._textureId = y._textureBindLocation = r.count, r.ids[y.uid] = r.count, r.textures[r.count++] = y, m._batch = s, u += m.indexSize, m.packAsQuad ? (this.packQuadAttributes(
        m,
        h,
        l,
        m._attributeStart,
        m._textureId
      ), this.packQuadIndex(
        c,
        m._indexStart,
        m._attributeStart / this.vertexSize
      )) : (this.packAttributes(
        m,
        h,
        l,
        m._attributeStart,
        m._textureId
      ), this.packIndex(
        m,
        c,
        m._indexStart,
        m._attributeStart / this.vertexSize
      ));
    }
    r.count > 0 && (this._finishBatch(
      s,
      f,
      u - f,
      r,
      o,
      a,
      t,
      d
    ), f = u, ++Us), this.elementStart = this.elementSize, this._batchIndexStart = f, this._batchIndexSize = u;
  }
  _finishBatch(t, e, s, r, n, o, a, h) {
    t.gpuBindGroup = null, t.bindGroup = null, t.action = h, t.batcher = this, t.textures = r, t.blendMode = n, t.topology = o, t.start = e, t.size = s, ++Us, this.batches[this.batchIndex++] = t, a.add(t);
  }
  finish(t) {
    this.break(t);
  }
  /**
   * Resizes the attribute buffer to the given size (1 = 1 float32)
   * @param size - the size in vertices to ensure (not bytes!)
   */
  ensureAttributeBuffer(t) {
    t * 4 <= this.attributeBuffer.size || this._resizeAttributeBuffer(t * 4);
  }
  /**
   * Resizes the index buffer to the given size (1 = 1 float32)
   * @param size - the size in vertices to ensure (not bytes!)
   */
  ensureIndexBuffer(t) {
    t <= this.indexBuffer.length || this._resizeIndexBuffer(t);
  }
  _resizeAttributeBuffer(t) {
    const e = Math.max(t, this.attributeBuffer.size * 2), s = new la(e);
    ca(this.attributeBuffer.rawBinaryData, s.rawBinaryData), this.attributeBuffer = s;
  }
  _resizeIndexBuffer(t) {
    const e = this.indexBuffer;
    let s = Math.max(t, e.length * 1.5);
    s += s % 2;
    const r = s > 65535 ? new Uint32Array(s) : new Uint16Array(s);
    if (r.BYTES_PER_ELEMENT !== e.BYTES_PER_ELEMENT)
      for (let n = 0; n < e.length; n++)
        r[n] = e[n];
    else
      ca(e.buffer, r.buffer);
    this.indexBuffer = r;
  }
  packQuadIndex(t, e, s) {
    t[e] = s + 0, t[e + 1] = s + 1, t[e + 2] = s + 2, t[e + 3] = s + 0, t[e + 4] = s + 2, t[e + 5] = s + 3;
  }
  packIndex(t, e, s, r) {
    const n = t.indices, o = t.indexSize, a = t.indexOffset, h = t.attributeOffset;
    for (let l = 0; l < o; l++)
      e[s++] = r + n[l + a] - h;
  }
  destroy() {
    if (this.batches !== null) {
      for (let t = 0; t < this.batches.length; t++)
        fa(this.batches[t]);
      this.batches = null;
      for (let t = 0; t < this._elements.length; t++)
        this._elements[t] && (this._elements[t]._batch = null);
      this._elements = null, this.indexBuffer = null, this.attributeBuffer.destroy(), this.attributeBuffer = null;
    }
  }
};
Al.defaultOptions = {
  maxTextures: null,
  attributesInitialSize: 4,
  indicesInitialSize: 6
};
let kf = Al;
var dt = /* @__PURE__ */ ((i) => (i[i.MAP_READ = 1] = "MAP_READ", i[i.MAP_WRITE = 2] = "MAP_WRITE", i[i.COPY_SRC = 4] = "COPY_SRC", i[i.COPY_DST = 8] = "COPY_DST", i[i.INDEX = 16] = "INDEX", i[i.VERTEX = 32] = "VERTEX", i[i.UNIFORM = 64] = "UNIFORM", i[i.STORAGE = 128] = "STORAGE", i[i.INDIRECT = 256] = "INDIRECT", i[i.QUERY_RESOLVE = 512] = "QUERY_RESOLVE", i[i.STATIC = 1024] = "STATIC", i))(dt || {});
class Be extends Pt {
  /**
   * Creates a new Buffer with the given options
   * @param options - the options for the buffer
   */
  constructor(t) {
    let { data: e, size: s } = t;
    const { usage: r, label: n, shrinkToFit: o } = t;
    super(), this.uid = ot("buffer"), this._resourceType = "buffer", this._resourceId = ot("resource"), this._touched = 0, this._updateID = 1, this._dataInt32 = null, this.shrinkToFit = !0, this.destroyed = !1, e instanceof Array && (e = new Float32Array(e)), this._data = e, s ?? (s = e?.byteLength);
    const a = !!e;
    this.descriptor = {
      size: s,
      usage: r,
      mappedAtCreation: a,
      label: n
    }, this.shrinkToFit = o ?? !0;
  }
  /** the data in the buffer */
  get data() {
    return this._data;
  }
  set data(t) {
    this.setDataWithSize(t, t.length, !0);
  }
  get dataInt32() {
    return this._dataInt32 || (this._dataInt32 = new Int32Array(this.data.buffer)), this._dataInt32;
  }
  /** whether the buffer is static or not */
  get static() {
    return !!(this.descriptor.usage & dt.STATIC);
  }
  set static(t) {
    t ? this.descriptor.usage |= dt.STATIC : this.descriptor.usage &= ~dt.STATIC;
  }
  /**
   * Sets the data in the buffer to the given value. This will immediately update the buffer on the GPU.
   * If you only want to update a subset of the buffer, you can pass in the size of the data.
   * @param value - the data to set
   * @param size - the size of the data in bytes
   * @param syncGPU - should the buffer be updated on the GPU immediately?
   */
  setDataWithSize(t, e, s) {
    if (this._updateID++, this._updateSize = e * t.BYTES_PER_ELEMENT, this._data === t) {
      s && this.emit("update", this);
      return;
    }
    const r = this._data;
    if (this._data = t, this._dataInt32 = null, !r || r.length !== t.length) {
      !this.shrinkToFit && r && t.byteLength < r.byteLength ? s && this.emit("update", this) : (this.descriptor.size = t.byteLength, this._resourceId = ot("resource"), this.emit("change", this));
      return;
    }
    s && this.emit("update", this);
  }
  /**
   * updates the buffer on the GPU to reflect the data in the buffer.
   * By default it will update the entire buffer. If you only want to update a subset of the buffer,
   * you can pass in the size of the buffer to update.
   * @param sizeInBytes - the new size of the buffer in bytes
   */
  update(t) {
    this._updateSize = t ?? this._updateSize, this._updateID++, this.emit("update", this);
  }
  /** Destroys the buffer */
  destroy() {
    this.destroyed = !0, this.emit("destroy", this), this.emit("change", this), this._data = null, this.descriptor = null, this.removeAllListeners();
  }
}
function Tl(i, t) {
  if (!(i instanceof Be)) {
    let e = t ? dt.INDEX : dt.VERTEX;
    i instanceof Array && (t ? (i = new Uint32Array(i), e = dt.INDEX | dt.COPY_DST) : (i = new Float32Array(i), e = dt.VERTEX | dt.COPY_DST)), i = new Be({
      data: i,
      label: t ? "index-mesh-buffer" : "vertex-mesh-buffer",
      usage: e
    });
  }
  return i;
}
function Ef(i, t, e) {
  const s = i.getAttribute(t);
  if (!s)
    return e.minX = 0, e.minY = 0, e.maxX = 0, e.maxY = 0, e;
  const r = s.buffer.data;
  let n = 1 / 0, o = 1 / 0, a = -1 / 0, h = -1 / 0;
  const l = r.BYTES_PER_ELEMENT, c = (s.offset || 0) / l, u = (s.stride || 8) / l;
  for (let f = c; f < r.length; f += u) {
    const d = r[f], _ = r[f + 1];
    d > a && (a = d), _ > h && (h = _), d < n && (n = d), _ < o && (o = _);
  }
  return e.minX = n, e.minY = o, e.maxX = a, e.maxY = h, e;
}
function If(i) {
  return (i instanceof Be || Array.isArray(i) || i.BYTES_PER_ELEMENT) && (i = {
    buffer: i
  }), i.buffer = Tl(i.buffer, !1), i;
}
class Cl extends Pt {
  /**
   * Create a new instance of a geometry
   * @param options - The options for the geometry.
   */
  constructor(t = {}) {
    super(), this.uid = ot("geometry"), this._layoutKey = 0, this.instanceCount = 1, this._bounds = new ae(), this._boundsDirty = !0;
    const { attributes: e, indexBuffer: s, topology: r } = t;
    if (this.buffers = [], this.attributes = {}, e)
      for (const n in e)
        this.addAttribute(n, e[n]);
    this.instanceCount = t.instanceCount ?? 1, s && this.addIndex(s), this.topology = r || "triangle-list";
  }
  onBufferUpdate() {
    this._boundsDirty = !0, this.emit("update", this);
  }
  /**
   * Returns the requested attribute.
   * @param id - The name of the attribute required
   * @returns - The attribute requested.
   */
  getAttribute(t) {
    return this.attributes[t];
  }
  /**
   * Returns the index buffer
   * @returns - The index buffer.
   */
  getIndex() {
    return this.indexBuffer;
  }
  /**
   * Returns the requested buffer.
   * @param id - The name of the buffer required.
   * @returns - The buffer requested.
   */
  getBuffer(t) {
    return this.getAttribute(t).buffer;
  }
  /**
   * Used to figure out how many vertices there are in this geometry
   * @returns the number of vertices in the geometry
   */
  getSize() {
    for (const t in this.attributes) {
      const e = this.attributes[t];
      return e.buffer.data.length / (e.stride / 4 || e.size);
    }
    return 0;
  }
  /**
   * Adds an attribute to the geometry.
   * @param name - The name of the attribute to add.
   * @param attributeOption - The attribute option to add.
   */
  addAttribute(t, e) {
    const s = If(e);
    this.buffers.indexOf(s.buffer) === -1 && (this.buffers.push(s.buffer), s.buffer.on("update", this.onBufferUpdate, this), s.buffer.on("change", this.onBufferUpdate, this)), this.attributes[t] = s;
  }
  /**
   * Adds an index buffer to the geometry.
   * @param indexBuffer - The index buffer to add. Can be a Buffer, TypedArray, or an array of numbers.
   */
  addIndex(t) {
    this.indexBuffer = Tl(t, !0), this.buffers.push(this.indexBuffer);
  }
  /** Returns the bounds of the geometry. */
  get bounds() {
    return this._boundsDirty ? (this._boundsDirty = !1, Ef(this, "aPosition", this._bounds)) : this._bounds;
  }
  /**
   * destroys the geometry.
   * @param destroyBuffers - destroy the buffers associated with this geometry
   */
  destroy(t = !1) {
    this.emit("destroy", this), this.removeAllListeners(), t && this.buffers.forEach((e) => e.destroy()), this.attributes = null, this.buffers = null, this.indexBuffer = null, this._bounds = null;
  }
}
const Rf = new Float32Array(1), Bf = new Uint32Array(1);
class Ff extends Cl {
  constructor() {
    const e = new Be({
      data: Rf,
      label: "attribute-batch-buffer",
      usage: dt.VERTEX | dt.COPY_DST,
      shrinkToFit: !1
    }), s = new Be({
      data: Bf,
      label: "index-batch-buffer",
      usage: dt.INDEX | dt.COPY_DST,
      // | BufferUsage.STATIC,
      shrinkToFit: !1
    }), r = 24;
    super({
      attributes: {
        aPosition: {
          buffer: e,
          format: "float32x2",
          stride: r,
          offset: 0
        },
        aUV: {
          buffer: e,
          format: "float32x2",
          stride: r,
          offset: 8
        },
        aColor: {
          buffer: e,
          format: "unorm8x4",
          stride: r,
          offset: 16
        },
        aTextureIdAndRound: {
          buffer: e,
          format: "uint16x2",
          stride: r,
          offset: 20
        }
      },
      indexBuffer: s
    });
  }
}
function pa(i, t, e) {
  if (i)
    for (const s in i) {
      const r = s.toLocaleLowerCase(), n = t[r];
      if (n) {
        let o = i[s];
        s === "header" && (o = o.replace(/@in\s+[^;]+;\s*/g, "").replace(/@out\s+[^;]+;\s*/g, "")), e && n.push(`//----${e}----//`), n.push(o);
      } else
        Q(`${s} placement hook does not exist in shader`);
    }
}
const Of = /\{\{(.*?)\}\}/g;
function _a(i) {
  const t = {};
  return (i.match(Of)?.map((s) => s.replace(/[{()}]/g, "")) ?? []).forEach((s) => {
    t[s] = [];
  }), t;
}
function ma(i, t) {
  let e;
  const s = /@in\s+([^;]+);/g;
  for (; (e = s.exec(i)) !== null; )
    t.push(e[1]);
}
function ga(i, t, e = !1) {
  const s = [];
  ma(t, s), i.forEach((a) => {
    a.header && ma(a.header, s);
  });
  const r = s;
  e && r.sort();
  const n = r.map((a, h) => `       @location(${h}) ${a},`).join(`
`);
  let o = t.replace(/@in\s+[^;]+;\s*/g, "");
  return o = o.replace("{{in}}", `
${n}
`), o;
}
function ya(i, t) {
  let e;
  const s = /@out\s+([^;]+);/g;
  for (; (e = s.exec(i)) !== null; )
    t.push(e[1]);
}
function Lf(i) {
  const e = /\b(\w+)\s*:/g.exec(i);
  return e ? e[1] : "";
}
function Df(i) {
  const t = /@.*?\s+/g;
  return i.replace(t, "");
}
function zf(i, t) {
  const e = [];
  ya(t, e), i.forEach((h) => {
    h.header && ya(h.header, e);
  });
  let s = 0;
  const r = e.sort().map((h) => h.indexOf("builtin") > -1 ? h : `@location(${s++}) ${h}`).join(`,
`), n = e.sort().map((h) => `       var ${Df(h)};`).join(`
`), o = `return VSOutput(
            ${e.sort().map((h) => ` ${Lf(h)}`).join(`,
`)});`;
  let a = t.replace(/@out\s+[^;]+;\s*/g, "");
  return a = a.replace("{{struct}}", `
${r}
`), a = a.replace("{{start}}", `
${n}
`), a = a.replace("{{return}}", `
${o}
`), a;
}
function xa(i, t) {
  let e = i;
  for (const s in t) {
    const r = t[s];
    r.join(`
`).length ? e = e.replace(`{{${s}}}`, `//-----${s} START-----//
${r.join(`
`)}
//----${s} FINISH----//`) : e = e.replace(`{{${s}}}`, "");
  }
  return e;
}
const ke = /* @__PURE__ */ Object.create(null), Wr = /* @__PURE__ */ new Map();
let Gf = 0;
function Uf({
  template: i,
  bits: t
}) {
  const e = Pl(i, t);
  if (ke[e])
    return ke[e];
  const { vertex: s, fragment: r } = Vf(i, t);
  return ke[e] = Ml(s, r, t), ke[e];
}
function Wf({
  template: i,
  bits: t
}) {
  const e = Pl(i, t);
  return ke[e] || (ke[e] = Ml(i.vertex, i.fragment, t)), ke[e];
}
function Vf(i, t) {
  const e = t.map((o) => o.vertex).filter((o) => !!o), s = t.map((o) => o.fragment).filter((o) => !!o);
  let r = ga(e, i.vertex, !0);
  r = zf(e, r);
  const n = ga(s, i.fragment, !0);
  return {
    vertex: r,
    fragment: n
  };
}
function Pl(i, t) {
  return t.map((e) => (Wr.has(e) || Wr.set(e, Gf++), Wr.get(e))).sort((e, s) => e - s).join("-") + i.vertex + i.fragment;
}
function Ml(i, t, e) {
  const s = _a(i), r = _a(t);
  return e.forEach((n) => {
    pa(n.vertex, s, n.name), pa(n.fragment, r, n.name);
  }), {
    vertex: xa(i, s),
    fragment: xa(t, r)
  };
}
const Nf = (
  /* wgsl */
  `
    @in aPosition: vec2<f32>;
    @in aUV: vec2<f32>;

    @out @builtin(position) vPosition: vec4<f32>;
    @out vUV : vec2<f32>;
    @out vColor : vec4<f32>;

    {{header}}

    struct VSOutput {
        {{struct}}
    };

    @vertex
    fn main( {{in}} ) -> VSOutput {

        var worldTransformMatrix = globalUniforms.uWorldTransformMatrix;
        var modelMatrix = mat3x3<f32>(
            1.0, 0.0, 0.0,
            0.0, 1.0, 0.0,
            0.0, 0.0, 1.0
          );
        var position = aPosition;
        var uv = aUV;

        {{start}}

        vColor = vec4<f32>(1., 1., 1., 1.);

        {{main}}

        vUV = uv;

        var modelViewProjectionMatrix = globalUniforms.uProjectionMatrix * worldTransformMatrix * modelMatrix;

        vPosition =  vec4<f32>((modelViewProjectionMatrix *  vec3<f32>(position, 1.0)).xy, 0.0, 1.0);

        vColor *= globalUniforms.uWorldColorAlpha;

        {{end}}

        {{return}}
    };
`
), Hf = (
  /* wgsl */
  `
    @in vUV : vec2<f32>;
    @in vColor : vec4<f32>;

    {{header}}

    @fragment
    fn main(
        {{in}}
      ) -> @location(0) vec4<f32> {

        {{start}}

        var outColor:vec4<f32>;

        {{main}}

        var finalColor:vec4<f32> = outColor * vColor;

        {{end}}

        return finalColor;
      };
`
), $f = (
  /* glsl */
  `
    in vec2 aPosition;
    in vec2 aUV;

    out vec4 vColor;
    out vec2 vUV;

    {{header}}

    void main(void){

        mat3 worldTransformMatrix = uWorldTransformMatrix;
        mat3 modelMatrix = mat3(
            1.0, 0.0, 0.0,
            0.0, 1.0, 0.0,
            0.0, 0.0, 1.0
          );
        vec2 position = aPosition;
        vec2 uv = aUV;

        {{start}}

        vColor = vec4(1.);

        {{main}}

        vUV = uv;

        mat3 modelViewProjectionMatrix = uProjectionMatrix * worldTransformMatrix * modelMatrix;

        gl_Position = vec4((modelViewProjectionMatrix * vec3(position, 1.0)).xy, 0.0, 1.0);

        vColor *= uWorldColorAlpha;

        {{end}}
    }
`
), Yf = (
  /* glsl */
  `

    in vec4 vColor;
    in vec2 vUV;

    out vec4 finalColor;

    {{header}}

    void main(void) {

        {{start}}

        vec4 outColor;

        {{main}}

        finalColor = outColor * vColor;

        {{end}}
    }
`
), Xf = {
  name: "global-uniforms-bit",
  vertex: {
    header: (
      /* wgsl */
      `
        struct GlobalUniforms {
            uProjectionMatrix:mat3x3<f32>,
            uWorldTransformMatrix:mat3x3<f32>,
            uWorldColorAlpha: vec4<f32>,
            uResolution: vec2<f32>,
        }

        @group(0) @binding(0) var<uniform> globalUniforms : GlobalUniforms;
        `
    )
  }
}, jf = {
  name: "global-uniforms-bit",
  vertex: {
    header: (
      /* glsl */
      `
          uniform mat3 uProjectionMatrix;
          uniform mat3 uWorldTransformMatrix;
          uniform vec4 uWorldColorAlpha;
          uniform vec2 uResolution;
        `
    )
  }
};
function qf({ bits: i, name: t }) {
  const e = Uf({
    template: {
      fragment: Hf,
      vertex: Nf
    },
    bits: [
      Xf,
      ...i
    ]
  });
  return pr.from({
    name: t,
    vertex: {
      source: e.vertex,
      entryPoint: "main"
    },
    fragment: {
      source: e.fragment,
      entryPoint: "main"
    }
  });
}
function Kf({ bits: i, name: t }) {
  return new il({
    name: t,
    ...Wf({
      template: {
        vertex: $f,
        fragment: Yf
      },
      bits: [
        jf,
        ...i
      ]
    })
  });
}
const Zf = {
  name: "color-bit",
  vertex: {
    header: (
      /* wgsl */
      `
            @in aColor: vec4<f32>;
        `
    ),
    main: (
      /* wgsl */
      `
            vColor *= vec4<f32>(aColor.rgb * aColor.a, aColor.a);
        `
    )
  }
}, Qf = {
  name: "color-bit",
  vertex: {
    header: (
      /* glsl */
      `
            in vec4 aColor;
        `
    ),
    main: (
      /* glsl */
      `
            vColor *= vec4(aColor.rgb * aColor.a, aColor.a);
        `
    )
  }
}, Vr = {};
function Jf(i) {
  const t = [];
  if (i === 1)
    t.push("@group(1) @binding(0) var textureSource1: texture_2d<f32>;"), t.push("@group(1) @binding(1) var textureSampler1: sampler;");
  else {
    let e = 0;
    for (let s = 0; s < i; s++)
      t.push(`@group(1) @binding(${e++}) var textureSource${s + 1}: texture_2d<f32>;`), t.push(`@group(1) @binding(${e++}) var textureSampler${s + 1}: sampler;`);
  }
  return t.join(`
`);
}
function tp(i) {
  const t = [];
  if (i === 1)
    t.push("outColor = textureSampleGrad(textureSource1, textureSampler1, vUV, uvDx, uvDy);");
  else {
    t.push("switch vTextureId {");
    for (let e = 0; e < i; e++)
      e === i - 1 ? t.push("  default:{") : t.push(`  case ${e}:{`), t.push(`      outColor = textureSampleGrad(textureSource${e + 1}, textureSampler${e + 1}, vUV, uvDx, uvDy);`), t.push("      break;}");
    t.push("}");
  }
  return t.join(`
`);
}
function ep(i) {
  return Vr[i] || (Vr[i] = {
    name: "texture-batch-bit",
    vertex: {
      header: `
                @in aTextureIdAndRound: vec2<u32>;
                @out @interpolate(flat) vTextureId : u32;
            `,
      main: `
                vTextureId = aTextureIdAndRound.y;
            `,
      end: `
                if(aTextureIdAndRound.x == 1)
                {
                    vPosition = vec4<f32>(roundPixels(vPosition.xy, globalUniforms.uResolution), vPosition.zw);
                }
            `
    },
    fragment: {
      header: `
                @in @interpolate(flat) vTextureId: u32;

                ${Jf(i)}
            `,
      main: `
                var uvDx = dpdx(vUV);
                var uvDy = dpdy(vUV);

                ${tp(i)}
            `
    }
  }), Vr[i];
}
const Nr = {};
function sp(i) {
  const t = [];
  for (let e = 0; e < i; e++)
    e > 0 && t.push("else"), e < i - 1 && t.push(`if(vTextureId < ${e}.5)`), t.push("{"), t.push(`	outColor = texture(uTextures[${e}], vUV);`), t.push("}");
  return t.join(`
`);
}
function ip(i) {
  return Nr[i] || (Nr[i] = {
    name: "texture-batch-bit",
    vertex: {
      header: `
                in vec2 aTextureIdAndRound;
                out float vTextureId;

            `,
      main: `
                vTextureId = aTextureIdAndRound.y;
            `,
      end: `
                if(aTextureIdAndRound.x == 1.)
                {
                    gl_Position.xy = roundPixels(gl_Position.xy, uResolution);
                }
            `
    },
    fragment: {
      header: `
                in float vTextureId;

                uniform sampler2D uTextures[${i}];

            `,
      main: `

                ${sp(i)}
            `
    }
  }), Nr[i];
}
const rp = {
  name: "round-pixels-bit",
  vertex: {
    header: (
      /* wgsl */
      `
            fn roundPixels(position: vec2<f32>, targetSize: vec2<f32>) -> vec2<f32>
            {
                return (floor(((position * 0.5 + 0.5) * targetSize) + 0.5) / targetSize) * 2.0 - 1.0;
            }
        `
    )
  }
}, np = {
  name: "round-pixels-bit",
  vertex: {
    header: (
      /* glsl */
      `
            vec2 roundPixels(vec2 position, vec2 targetSize)
            {
                return (floor(((position * 0.5 + 0.5) * targetSize) + 0.5) / targetSize) * 2.0 - 1.0;
            }
        `
    )
  }
}, ba = {};
function op(i) {
  let t = ba[i];
  if (t)
    return t;
  const e = new Int32Array(i);
  for (let s = 0; s < i; s++)
    e[s] = s;
  return t = ba[i] = new al({
    uTextures: { value: e, type: "i32", size: i }
  }, { isStatic: !0 }), t;
}
class ap extends Jn {
  constructor(t) {
    const e = Kf({
      name: "batch",
      bits: [
        Qf,
        ip(t),
        np
      ]
    }), s = qf({
      name: "batch",
      bits: [
        Zf,
        ep(t),
        rp
      ]
    });
    super({
      glProgram: e,
      gpuProgram: s,
      resources: {
        batchSamplers: op(t)
      }
    });
  }
}
let Hr = null;
const kl = class El extends kf {
  constructor(t) {
    super(t), this.geometry = new Ff(), this.name = El.extension.name, this.vertexSize = 6, Hr ?? (Hr = new ap(t.maxTextures)), this.shader = Hr;
  }
  /**
   * Packs the attributes of a DefaultBatchableMeshElement into the provided views.
   * @param element - The DefaultBatchableMeshElement to pack.
   * @param float32View - The Float32Array view to pack into.
   * @param uint32View - The Uint32Array view to pack into.
   * @param index - The starting index in the views.
   * @param textureId - The texture ID to use.
   */
  packAttributes(t, e, s, r, n) {
    const o = n << 16 | t.roundPixels & 65535, a = t.transform, h = a.a, l = a.b, c = a.c, u = a.d, f = a.tx, d = a.ty, { positions: _, uvs: p } = t, m = t.color, g = t.attributeOffset, y = g + t.attributeSize;
    for (let x = g; x < y; x++) {
      const b = x * 2, A = _[b], w = _[b + 1];
      e[r++] = h * A + c * w + f, e[r++] = u * w + l * A + d, e[r++] = p[b], e[r++] = p[b + 1], s[r++] = m, s[r++] = o;
    }
  }
  /**
   * Packs the attributes of a DefaultBatchableQuadElement into the provided views.
   * @param element - The DefaultBatchableQuadElement to pack.
   * @param float32View - The Float32Array view to pack into.
   * @param uint32View - The Uint32Array view to pack into.
   * @param index - The starting index in the views.
   * @param textureId - The texture ID to use.
   */
  packQuadAttributes(t, e, s, r, n) {
    const o = t.texture, a = t.transform, h = a.a, l = a.b, c = a.c, u = a.d, f = a.tx, d = a.ty, _ = t.bounds, p = _.maxX, m = _.minX, g = _.maxY, y = _.minY, x = o.uvs, b = t.color, A = n << 16 | t.roundPixels & 65535;
    e[r + 0] = h * m + c * y + f, e[r + 1] = u * y + l * m + d, e[r + 2] = x.x0, e[r + 3] = x.y0, s[r + 4] = b, s[r + 5] = A, e[r + 6] = h * p + c * y + f, e[r + 7] = u * y + l * p + d, e[r + 8] = x.x1, e[r + 9] = x.y1, s[r + 10] = b, s[r + 11] = A, e[r + 12] = h * p + c * g + f, e[r + 13] = u * g + l * p + d, e[r + 14] = x.x2, e[r + 15] = x.y2, s[r + 16] = b, s[r + 17] = A, e[r + 18] = h * m + c * g + f, e[r + 19] = u * g + l * m + d, e[r + 20] = x.x3, e[r + 21] = x.y3, s[r + 22] = b, s[r + 23] = A;
  }
};
kl.extension = {
  type: [
    F.Batcher
  ],
  name: "default"
};
let hp = kl;
function lp(i, t, e, s, r, n, o, a = null) {
  let h = 0;
  e *= t, r *= n;
  const l = a.a, c = a.b, u = a.c, f = a.d, d = a.tx, _ = a.ty;
  for (; h < o; ) {
    const p = i[e], m = i[e + 1];
    s[r] = l * p + u * m + d, s[r + 1] = c * p + f * m + _, r += n, e += t, h++;
  }
}
function cp(i, t, e, s) {
  let r = 0;
  for (t *= e; r < s; )
    i[t] = 0, i[t + 1] = 0, t += e, r++;
}
function Il(i, t, e, s, r) {
  const n = t.a, o = t.b, a = t.c, h = t.d, l = t.tx, c = t.ty;
  e || (e = 0), s || (s = 2), r || (r = i.length / s - e);
  let u = e * s;
  for (let f = 0; f < r; f++) {
    const d = i[u], _ = i[u + 1];
    i[u] = n * d + a * _ + l, i[u + 1] = o * d + h * _ + c, u += s;
  }
}
const up = new z();
class Rl {
  constructor() {
    this.packAsQuad = !1, this.batcherName = "default", this.topology = "triangle-list", this.applyTransform = !0, this.roundPixels = 0, this._batcher = null, this._batch = null;
  }
  get uvs() {
    return this.geometryData.uvs;
  }
  get positions() {
    return this.geometryData.vertices;
  }
  get indices() {
    return this.geometryData.indices;
  }
  get blendMode() {
    return this.renderable && this.applyTransform ? this.renderable.groupBlendMode : "normal";
  }
  get color() {
    const t = this.baseColor, e = t >> 16 | t & 65280 | (t & 255) << 16, s = this.renderable;
    return s ? Oh(e, s.groupColor) + (this.alpha * s.groupAlpha * 255 << 24) : e + (this.alpha * 255 << 24);
  }
  get transform() {
    return this.renderable?.groupTransform || up;
  }
  copyTo(t) {
    t.indexOffset = this.indexOffset, t.indexSize = this.indexSize, t.attributeOffset = this.attributeOffset, t.attributeSize = this.attributeSize, t.baseColor = this.baseColor, t.alpha = this.alpha, t.texture = this.texture, t.geometryData = this.geometryData, t.topology = this.topology;
  }
  reset() {
    this.applyTransform = !0, this.renderable = null, this.topology = "triangle-list";
  }
  destroy() {
    this.renderable = null, this.texture = null, this.geometryData = null, this._batcher = null, this._batch = null;
  }
}
const ci = {
  extension: {
    type: F.ShapeBuilder,
    name: "circle"
  },
  build(i, t) {
    let e, s, r, n, o, a;
    if (i.type === "circle") {
      const b = i;
      if (o = a = b.radius, o <= 0)
        return !1;
      e = b.x, s = b.y, r = n = 0;
    } else if (i.type === "ellipse") {
      const b = i;
      if (o = b.halfWidth, a = b.halfHeight, o <= 0 || a <= 0)
        return !1;
      e = b.x, s = b.y, r = n = 0;
    } else {
      const b = i, A = b.width / 2, w = b.height / 2;
      e = b.x + A, s = b.y + w, o = a = Math.max(0, Math.min(b.radius, Math.min(A, w))), r = A - o, n = w - a;
    }
    if (r < 0 || n < 0)
      return !1;
    const h = Math.ceil(2.3 * Math.sqrt(o + a)), l = h * 8 + (r ? 4 : 0) + (n ? 4 : 0);
    if (l === 0)
      return !1;
    if (h === 0)
      return t[0] = t[6] = e + r, t[1] = t[3] = s + n, t[2] = t[4] = e - r, t[5] = t[7] = s - n, !0;
    let c = 0, u = h * 4 + (r ? 2 : 0) + 2, f = u, d = l, _ = r + o, p = n, m = e + _, g = e - _, y = s + p;
    if (t[c++] = m, t[c++] = y, t[--u] = y, t[--u] = g, n) {
      const b = s - p;
      t[f++] = g, t[f++] = b, t[--d] = b, t[--d] = m;
    }
    for (let b = 1; b < h; b++) {
      const A = Math.PI / 2 * (b / h), w = r + Math.cos(A) * o, v = n + Math.sin(A) * a, T = e + w, S = e - w, C = s + v, P = s - v;
      t[c++] = T, t[c++] = C, t[--u] = C, t[--u] = S, t[f++] = S, t[f++] = P, t[--d] = P, t[--d] = T;
    }
    _ = r, p = n + a, m = e + _, g = e - _, y = s + p;
    const x = s - p;
    return t[c++] = m, t[c++] = y, t[--d] = x, t[--d] = m, r && (t[c++] = g, t[c++] = y, t[--d] = x, t[--d] = g), !0;
  },
  triangulate(i, t, e, s, r, n) {
    if (i.length === 0)
      return;
    let o = 0, a = 0;
    for (let c = 0; c < i.length; c += 2)
      o += i[c], a += i[c + 1];
    o /= i.length / 2, a /= i.length / 2;
    let h = s;
    t[h * e] = o, t[h * e + 1] = a;
    const l = h++;
    for (let c = 0; c < i.length; c += 2)
      t[h * e] = i[c], t[h * e + 1] = i[c + 1], c > 0 && (r[n++] = h, r[n++] = l, r[n++] = h - 1), h++;
    r[n++] = l + 1, r[n++] = l, r[n++] = h - 1;
  }
}, dp = { ...ci, extension: { ...ci.extension, name: "ellipse" } }, fp = { ...ci, extension: { ...ci.extension, name: "roundedRectangle" } }, Bl = 1e-4, wa = 1e-4;
function pp(i) {
  const t = i.length;
  if (t < 6)
    return 1;
  let e = 0;
  for (let s = 0, r = i[t - 2], n = i[t - 1]; s < t; s += 2) {
    const o = i[s], a = i[s + 1];
    e += (o - r) * (a + n), r = o, n = a;
  }
  return e < 0 ? -1 : 1;
}
function va(i, t, e, s, r, n, o, a) {
  const h = i - e * r, l = t - s * r, c = i + e * n, u = t + s * n;
  let f, d;
  o ? (f = s, d = -e) : (f = -s, d = e);
  const _ = h + f, p = l + d, m = c + f, g = u + d;
  return a.push(_, p), a.push(m, g), 2;
}
function We(i, t, e, s, r, n, o, a) {
  const h = e - i, l = s - t;
  let c = Math.atan2(h, l), u = Math.atan2(r - i, n - t);
  a && c < u ? c += Math.PI * 2 : !a && c > u && (u += Math.PI * 2);
  let f = c;
  const d = u - c, _ = Math.abs(d), p = Math.sqrt(h * h + l * l), m = (15 * _ * Math.sqrt(p) / Math.PI >> 0) + 1, g = d / m;
  if (f += g, a) {
    o.push(i, t), o.push(e, s);
    for (let y = 1, x = f; y < m; y++, x += g)
      o.push(i, t), o.push(
        i + Math.sin(x) * p,
        t + Math.cos(x) * p
      );
    o.push(i, t), o.push(r, n);
  } else {
    o.push(e, s), o.push(i, t);
    for (let y = 1, x = f; y < m; y++, x += g)
      o.push(
        i + Math.sin(x) * p,
        t + Math.cos(x) * p
      ), o.push(i, t);
    o.push(r, n), o.push(i, t);
  }
  return m * 2;
}
function _p(i, t, e, s, r, n) {
  const o = Bl;
  if (i.length === 0)
    return;
  const a = t;
  let h = a.alignment;
  if (t.alignment !== 0.5) {
    let D = pp(i);
    h = (h - 0.5) * D + 0.5;
  }
  const l = new Tt(i[0], i[1]), c = new Tt(i[i.length - 2], i[i.length - 1]), u = s, f = Math.abs(l.x - c.x) < o && Math.abs(l.y - c.y) < o;
  if (u) {
    i = i.slice(), f && (i.pop(), i.pop(), c.set(i[i.length - 2], i[i.length - 1]));
    const D = (l.x + c.x) * 0.5, mt = (c.y + l.y) * 0.5;
    i.unshift(D, mt), i.push(D, mt);
  }
  const d = r, _ = i.length / 2;
  let p = i.length;
  const m = d.length / 2, g = a.width / 2, y = g * g, x = a.miterLimit * a.miterLimit;
  let b = i[0], A = i[1], w = i[2], v = i[3], T = 0, S = 0, C = -(A - v), P = b - w, B = 0, I = 0, L = Math.sqrt(C * C + P * P);
  C /= L, P /= L, C *= g, P *= g;
  const H = h, M = (1 - H) * 2, k = H * 2;
  u || (a.cap === "round" ? p += We(
    b - C * (M - k) * 0.5,
    A - P * (M - k) * 0.5,
    b - C * M,
    A - P * M,
    b + C * k,
    A + P * k,
    d,
    !0
  ) + 2 : a.cap === "square" && (p += va(b, A, C, P, M, k, !0, d))), d.push(
    b - C * M,
    A - P * M
  ), d.push(
    b + C * k,
    A + P * k
  );
  for (let D = 1; D < _ - 1; ++D) {
    b = i[(D - 1) * 2], A = i[(D - 1) * 2 + 1], w = i[D * 2], v = i[D * 2 + 1], T = i[(D + 1) * 2], S = i[(D + 1) * 2 + 1], C = -(A - v), P = b - w, L = Math.sqrt(C * C + P * P), C /= L, P /= L, C *= g, P *= g, B = -(v - S), I = w - T, L = Math.sqrt(B * B + I * I), B /= L, I /= L, B *= g, I *= g;
    const mt = w - b, Gt = A - v, Mt = w - T, Kt = S - v, Rt = mt * Mt + Gt * Kt, Bt = Gt * Mt - Kt * mt, Ge = Bt < 0;
    if (Math.abs(Bt) < 1e-3 * Math.abs(Rt)) {
      d.push(
        w - C * M,
        v - P * M
      ), d.push(
        w + C * k,
        v + P * k
      ), Rt >= 0 && (a.join === "round" ? p += We(
        w,
        v,
        w - C * M,
        v - P * M,
        w - B * M,
        v - I * M,
        d,
        !1
      ) + 4 : p += 2, d.push(
        w - B * k,
        v - I * k
      ), d.push(
        w + B * M,
        v + I * M
      ));
      continue;
    }
    const E = (-C + b) * (-P + v) - (-C + w) * (-P + A), V = (-B + T) * (-I + v) - (-B + w) * (-I + S), N = (mt * V - Mt * E) / Bt, Y = (Kt * E - Gt * V) / Bt, Ut = (N - w) * (N - w) + (Y - v) * (Y - v), Wt = w + (N - w) * M, Zt = v + (Y - v) * M, gt = w - (N - w) * k, kt = v - (Y - v) * k, Vt = Math.min(mt * mt + Gt * Gt, Mt * Mt + Kt * Kt), Ue = Ge ? M : k, Si = Vt + Ue * Ue * y;
    Ut <= Si ? a.join === "bevel" || Ut / y > x ? (Ge ? (d.push(Wt, Zt), d.push(w + C * k, v + P * k), d.push(Wt, Zt), d.push(w + B * k, v + I * k)) : (d.push(w - C * M, v - P * M), d.push(gt, kt), d.push(w - B * M, v - I * M), d.push(gt, kt)), p += 2) : a.join === "round" ? Ge ? (d.push(Wt, Zt), d.push(w + C * k, v + P * k), p += We(
      w,
      v,
      w + C * k,
      v + P * k,
      w + B * k,
      v + I * k,
      d,
      !0
    ) + 4, d.push(Wt, Zt), d.push(w + B * k, v + I * k)) : (d.push(w - C * M, v - P * M), d.push(gt, kt), p += We(
      w,
      v,
      w - C * M,
      v - P * M,
      w - B * M,
      v - I * M,
      d,
      !1
    ) + 4, d.push(w - B * M, v - I * M), d.push(gt, kt)) : (d.push(Wt, Zt), d.push(gt, kt)) : (d.push(w - C * M, v - P * M), d.push(w + C * k, v + P * k), a.join === "round" ? Ge ? p += We(
      w,
      v,
      w + C * k,
      v + P * k,
      w + B * k,
      v + I * k,
      d,
      !0
    ) + 2 : p += We(
      w,
      v,
      w - C * M,
      v - P * M,
      w - B * M,
      v - I * M,
      d,
      !1
    ) + 2 : a.join === "miter" && Ut / y <= x && (Ge ? (d.push(gt, kt), d.push(gt, kt)) : (d.push(Wt, Zt), d.push(Wt, Zt)), p += 2), d.push(w - B * M, v - I * M), d.push(w + B * k, v + I * k), p += 2);
  }
  b = i[(_ - 2) * 2], A = i[(_ - 2) * 2 + 1], w = i[(_ - 1) * 2], v = i[(_ - 1) * 2 + 1], C = -(A - v), P = b - w, L = Math.sqrt(C * C + P * P), C /= L, P /= L, C *= g, P *= g, d.push(w - C * M, v - P * M), d.push(w + C * k, v + P * k), u || (a.cap === "round" ? p += We(
    w - C * (M - k) * 0.5,
    v - P * (M - k) * 0.5,
    w - C * M,
    v - P * M,
    w + C * k,
    v + P * k,
    d,
    !1
  ) + 2 : a.cap === "square" && (p += va(w, v, C, P, M, k, !1, d)));
  const lt = wa * wa;
  for (let D = m; D < p + m - 2; ++D)
    b = d[D * 2], A = d[D * 2 + 1], w = d[(D + 1) * 2], v = d[(D + 1) * 2 + 1], T = d[(D + 2) * 2], S = d[(D + 2) * 2 + 1], !(Math.abs(b * (v - S) + w * (S - A) + T * (A - v)) < lt) && n.push(D, D + 1, D + 2);
}
function mp(i, t, e, s) {
  const r = Bl;
  if (i.length === 0)
    return;
  const n = i[0], o = i[1], a = i[i.length - 2], h = i[i.length - 1], l = t || Math.abs(n - a) < r && Math.abs(o - h) < r, c = e, u = i.length / 2, f = c.length / 2;
  for (let d = 0; d < u; d++)
    c.push(i[d * 2]), c.push(i[d * 2 + 1]);
  for (let d = 0; d < u - 1; d++)
    s.push(f + d, f + d + 1);
  l && s.push(f + u - 1, f);
}
function Fl(i, t, e, s, r, n, o) {
  const a = ef(i, t, 2);
  if (!a)
    return;
  for (let l = 0; l < a.length; l += 3)
    n[o++] = a[l] + r, n[o++] = a[l + 1] + r, n[o++] = a[l + 2] + r;
  let h = r * s;
  for (let l = 0; l < i.length; l += 2)
    e[h] = i[l], e[h + 1] = i[l + 1], h += s;
}
const gp = [], yp = {
  extension: {
    type: F.ShapeBuilder,
    name: "polygon"
  },
  build(i, t) {
    for (let e = 0; e < i.points.length; e++)
      t[e] = i.points[e];
    return !0;
  },
  triangulate(i, t, e, s, r, n) {
    Fl(i, gp, t, e, s, r, n);
  }
}, xp = {
  extension: {
    type: F.ShapeBuilder,
    name: "rectangle"
  },
  build(i, t) {
    const e = i, s = e.x, r = e.y, n = e.width, o = e.height;
    return n > 0 && o > 0 ? (t[0] = s, t[1] = r, t[2] = s + n, t[3] = r, t[4] = s + n, t[5] = r + o, t[6] = s, t[7] = r + o, !0) : !1;
  },
  triangulate(i, t, e, s, r, n) {
    let o = 0;
    s *= e, t[s + o] = i[0], t[s + o + 1] = i[1], o += e, t[s + o] = i[2], t[s + o + 1] = i[3], o += e, t[s + o] = i[6], t[s + o + 1] = i[7], o += e, t[s + o] = i[4], t[s + o + 1] = i[5], o += e;
    const a = s / e;
    r[n++] = a, r[n++] = a + 1, r[n++] = a + 2, r[n++] = a + 1, r[n++] = a + 3, r[n++] = a + 2;
  }
}, bp = {
  extension: {
    type: F.ShapeBuilder,
    name: "triangle"
  },
  build(i, t) {
    return t[0] = i.x, t[1] = i.y, t[2] = i.x2, t[3] = i.y2, t[4] = i.x3, t[5] = i.y3, !0;
  },
  triangulate(i, t, e, s, r, n) {
    let o = 0;
    s *= e, t[s + o] = i[0], t[s + o + 1] = i[1], o += e, t[s + o] = i[2], t[s + o + 1] = i[3], o += e, t[s + o] = i[4], t[s + o + 1] = i[5];
    const a = s / e;
    r[n++] = a, r[n++] = a + 1, r[n++] = a + 2;
  }
}, wp = new z(), vp = new tt();
function Ap(i, t, e, s) {
  const r = t.matrix ? i.copyFrom(t.matrix).invert() : i.identity();
  if (t.textureSpace === "local") {
    const o = e.getBounds(vp);
    t.width && o.pad(t.width);
    const { x: a, y: h } = o, l = 1 / o.width, c = 1 / o.height, u = -a * l, f = -h * c, d = r.a, _ = r.b, p = r.c, m = r.d;
    r.a *= l, r.b *= l, r.c *= c, r.d *= c, r.tx = u * d + f * p + r.tx, r.ty = u * _ + f * m + r.ty;
  } else
    r.translate(t.texture.frame.x, t.texture.frame.y), r.scale(1 / t.texture.source.width, 1 / t.texture.source.height);
  const n = t.texture.source.style;
  return !(t.fill instanceof Te) && n.addressMode === "clamp-to-edge" && (n.addressMode = "repeat", n.update()), s && r.append(wp.copyFrom(s).invert()), r;
}
const mr = {};
pt.handleByMap(F.ShapeBuilder, mr);
pt.add(xp, yp, bp, ci, dp, fp);
const Sp = new tt(), Tp = new z();
function Cp(i, t) {
  const { geometryData: e, batches: s } = t;
  s.length = 0, e.indices.length = 0, e.vertices.length = 0, e.uvs.length = 0;
  for (let r = 0; r < i.instructions.length; r++) {
    const n = i.instructions[r];
    if (n.action === "texture")
      Pp(n.data, s, e);
    else if (n.action === "fill" || n.action === "stroke") {
      const o = n.action === "stroke", a = n.data.path.shapePath, h = n.data.style, l = n.data.hole;
      o && l && Aa(l.shapePath, h, !0, s, e), l && (a.shapePrimitives[a.shapePrimitives.length - 1].holes = l.shapePath.shapePrimitives), Aa(a, h, o, s, e);
    }
  }
}
function Pp(i, t, e) {
  const s = [], r = mr.rectangle, n = Sp;
  n.x = i.dx, n.y = i.dy, n.width = i.dw, n.height = i.dh;
  const o = i.transform;
  if (!r.build(n, s))
    return;
  const { vertices: a, uvs: h, indices: l } = e, c = l.length, u = a.length / 2;
  o && Il(s, o), r.triangulate(s, a, 2, u, l, c);
  const f = i.image, d = f.uvs;
  h.push(
    d.x0,
    d.y0,
    d.x1,
    d.y1,
    d.x3,
    d.y3,
    d.x2,
    d.y2
  );
  const _ = ie.get(Rl);
  _.indexOffset = c, _.indexSize = l.length - c, _.attributeOffset = u, _.attributeSize = a.length / 2 - u, _.baseColor = i.style, _.alpha = i.alpha, _.texture = f, _.geometryData = e, t.push(_);
}
function Aa(i, t, e, s, r) {
  const { vertices: n, uvs: o, indices: a } = r;
  i.shapePrimitives.forEach(({ shape: h, transform: l, holes: c }) => {
    const u = [], f = mr[h.type];
    if (!f.build(h, u))
      return;
    const d = a.length, _ = n.length / 2;
    let p = "triangle-list";
    if (l && Il(u, l), e) {
      const x = h.closePath ?? !0, b = t;
      b.pixelLine ? (mp(u, x, n, a), p = "line-list") : _p(u, b, !1, x, n, a);
    } else if (c) {
      const x = [], b = u.slice();
      Mp(c).forEach((w) => {
        x.push(b.length / 2), b.push(...w);
      }), Fl(b, x, n, 2, _, a, d);
    } else
      f.triangulate(u, n, 2, _, a, d);
    const m = o.length / 2, g = t.texture;
    if (g !== O.WHITE) {
      const x = Ap(Tp, t, h, l);
      lp(n, 2, _, o, m, 2, n.length / 2 - _, x);
    } else
      cp(o, m, 2, n.length / 2 - _);
    const y = ie.get(Rl);
    y.indexOffset = d, y.indexSize = a.length - d, y.attributeOffset = _, y.attributeSize = n.length / 2 - _, y.baseColor = t.color, y.alpha = t.alpha, y.texture = g, y.geometryData = r, y.topology = p, s.push(y);
  });
}
function Mp(i) {
  const t = [];
  for (let e = 0; e < i.length; e++) {
    const s = i[e].shape, r = [];
    mr[s.type].build(s, r) && t.push(r);
  }
  return t;
}
class kp {
  constructor() {
    this.batches = [], this.geometryData = {
      vertices: [],
      uvs: [],
      indices: []
    };
  }
}
class Ep {
  constructor() {
    this.instructions = new Gh();
  }
  init(t) {
    this.batcher = new hp({
      maxTextures: t
    }), this.instructions.reset();
  }
  /**
   * @deprecated since version 8.0.0
   * Use `batcher.geometry` instead.
   * @see {Batcher#geometry}
   */
  get geometry() {
    return W(Cu, "GraphicsContextRenderData#geometry is deprecated, please use batcher.geometry instead."), this.batcher.geometry;
  }
  destroy() {
    this.batcher.destroy(), this.instructions.destroy(), this.batcher = null, this.instructions = null;
  }
}
const ro = class Cn {
  constructor(t) {
    this._gpuContextHash = {}, this._graphicsDataContextHash = /* @__PURE__ */ Object.create(null), this._renderer = t, t.renderableGC.addManagedHash(this, "_gpuContextHash"), t.renderableGC.addManagedHash(this, "_graphicsDataContextHash");
  }
  /**
   * Runner init called, update the default options
   * @ignore
   */
  init(t) {
    Cn.defaultOptions.bezierSmoothness = t?.bezierSmoothness ?? Cn.defaultOptions.bezierSmoothness;
  }
  /**
   * Returns the render data for a given GraphicsContext.
   * @param context - The GraphicsContext to get the render data for.
   * @internal
   */
  getContextRenderData(t) {
    return this._graphicsDataContextHash[t.uid] || this._initContextRenderData(t);
  }
  /**
   * Updates the GPU context for a given GraphicsContext.
   * If the context is dirty, it will rebuild the batches and geometry data.
   * @param context - The GraphicsContext to update.
   * @returns The updated GpuGraphicsContext.
   * @internal
   */
  updateGpuContext(t) {
    let e = this._gpuContextHash[t.uid] || this._initContext(t);
    if (t.dirty) {
      e ? this._cleanGraphicsContextData(t) : e = this._initContext(t), Cp(t, e);
      const s = t.batchMode;
      t.customShader || s === "no-batch" ? e.isBatchable = !1 : s === "auto" ? e.isBatchable = e.geometryData.vertices.length < 400 : e.isBatchable = !0, t.dirty = !1;
    }
    return e;
  }
  /**
   * Returns the GpuGraphicsContext for a given GraphicsContext.
   * If it does not exist, it will initialize a new one.
   * @param context - The GraphicsContext to get the GpuGraphicsContext for.
   * @returns The GpuGraphicsContext for the given GraphicsContext.
   * @internal
   */
  getGpuContext(t) {
    return this._gpuContextHash[t.uid] || this._initContext(t);
  }
  _initContextRenderData(t) {
    const e = ie.get(Ep, {
      maxTextures: this._renderer.limits.maxBatchableTextures
    }), { batches: s, geometryData: r } = this._gpuContextHash[t.uid], n = r.vertices.length, o = r.indices.length;
    for (let c = 0; c < s.length; c++)
      s[c].applyTransform = !1;
    const a = e.batcher;
    a.ensureAttributeBuffer(n), a.ensureIndexBuffer(o), a.begin();
    for (let c = 0; c < s.length; c++) {
      const u = s[c];
      a.add(u);
    }
    a.finish(e.instructions);
    const h = a.geometry;
    h.indexBuffer.setDataWithSize(a.indexBuffer, a.indexSize, !0), h.buffers[0].setDataWithSize(a.attributeBuffer.float32View, a.attributeSize, !0);
    const l = a.batches;
    for (let c = 0; c < l.length; c++) {
      const u = l[c];
      u.bindGroup = xf(
        u.textures.textures,
        u.textures.count,
        this._renderer.limits.maxBatchableTextures
      );
    }
    return this._graphicsDataContextHash[t.uid] = e, e;
  }
  _initContext(t) {
    const e = new kp();
    return e.context = t, this._gpuContextHash[t.uid] = e, t.on("destroy", this.onGraphicsContextDestroy, this), this._gpuContextHash[t.uid];
  }
  onGraphicsContextDestroy(t) {
    this._cleanGraphicsContextData(t), t.off("destroy", this.onGraphicsContextDestroy, this), this._gpuContextHash[t.uid] = null;
  }
  _cleanGraphicsContextData(t) {
    const e = this._gpuContextHash[t.uid];
    e.isBatchable || this._graphicsDataContextHash[t.uid] && (ie.return(this.getContextRenderData(t)), this._graphicsDataContextHash[t.uid] = null), e.batches && e.batches.forEach((s) => {
      ie.return(s);
    });
  }
  destroy() {
    for (const t in this._gpuContextHash)
      this._gpuContextHash[t] && this.onGraphicsContextDestroy(this._gpuContextHash[t].context);
  }
};
ro.extension = {
  type: [
    F.WebGLSystem,
    F.WebGPUSystem,
    F.CanvasSystem
  ],
  name: "graphicsContext"
};
ro.defaultOptions = {
  /**
   * A value from 0 to 1 that controls the smoothness of bezier curves (the higher the smoother)
   * @default 0.5
   */
  bezierSmoothness: 0.5
};
let Ol = ro;
const Ip = 8, zi = 11920929e-14, Rp = 1;
function Ll(i, t, e, s, r, n, o, a, h, l) {
  const u = Math.min(
    0.99,
    // a value of 1.0 actually inverts smoothing, so we cap it at 0.99
    Math.max(0, l ?? Ol.defaultOptions.bezierSmoothness)
  );
  let f = (Rp - u) / 1;
  return f *= f, Bp(t, e, s, r, n, o, a, h, i, f), i;
}
function Bp(i, t, e, s, r, n, o, a, h, l) {
  Pn(i, t, e, s, r, n, o, a, h, l, 0), h.push(o, a);
}
function Pn(i, t, e, s, r, n, o, a, h, l, c) {
  if (c > Ip)
    return;
  const u = (i + e) / 2, f = (t + s) / 2, d = (e + r) / 2, _ = (s + n) / 2, p = (r + o) / 2, m = (n + a) / 2, g = (u + d) / 2, y = (f + _) / 2, x = (d + p) / 2, b = (_ + m) / 2, A = (g + x) / 2, w = (y + b) / 2;
  if (c > 0) {
    let v = o - i, T = a - t;
    const S = Math.abs((e - o) * T - (s - a) * v), C = Math.abs((r - o) * T - (n - a) * v);
    if (S > zi && C > zi) {
      if ((S + C) * (S + C) <= l * (v * v + T * T)) {
        h.push(A, w);
        return;
      }
    } else if (S > zi) {
      if (S * S <= l * (v * v + T * T)) {
        h.push(A, w);
        return;
      }
    } else if (C > zi) {
      if (C * C <= l * (v * v + T * T)) {
        h.push(A, w);
        return;
      }
    } else if (v = A - (i + o) / 2, T = w - (t + a) / 2, v * v + T * T <= l) {
      h.push(A, w);
      return;
    }
  }
  Pn(i, t, u, f, g, y, A, w, h, l, c + 1), Pn(A, w, x, b, p, m, o, a, h, l, c + 1);
}
const Fp = 8, Op = 11920929e-14, Lp = 1;
function Dp(i, t, e, s, r, n, o, a) {
  const l = Math.min(
    0.99,
    // a value of 1.0 actually inverts smoothing, so we cap it at 0.99
    Math.max(0, a ?? Ol.defaultOptions.bezierSmoothness)
  );
  let c = (Lp - l) / 1;
  return c *= c, zp(t, e, s, r, n, o, i, c), i;
}
function zp(i, t, e, s, r, n, o, a) {
  Mn(o, i, t, e, s, r, n, a, 0), o.push(r, n);
}
function Mn(i, t, e, s, r, n, o, a, h) {
  if (h > Fp)
    return;
  const l = (t + s) / 2, c = (e + r) / 2, u = (s + n) / 2, f = (r + o) / 2, d = (l + u) / 2, _ = (c + f) / 2;
  let p = n - t, m = o - e;
  const g = Math.abs((s - n) * m - (r - o) * p);
  if (g > Op) {
    if (g * g <= a * (p * p + m * m)) {
      i.push(d, _);
      return;
    }
  } else if (p = d - (t + n) / 2, m = _ - (e + o) / 2, p * p + m * m <= a) {
    i.push(d, _);
    return;
  }
  Mn(i, t, e, l, c, d, _, a, h + 1), Mn(i, d, _, u, f, n, o, a, h + 1);
}
function Dl(i, t, e, s, r, n, o, a) {
  let h = Math.abs(r - n);
  (!o && r > n || o && n > r) && (h = 2 * Math.PI - h), a || (a = Math.max(6, Math.floor(6 * Math.pow(s, 1 / 3) * (h / Math.PI)))), a = Math.max(a, 3);
  let l = h / a, c = r;
  l *= o ? -1 : 1;
  for (let u = 0; u < a + 1; u++) {
    const f = Math.cos(c), d = Math.sin(c), _ = t + f * s, p = e + d * s;
    i.push(_, p), c += l;
  }
}
function Gp(i, t, e, s, r, n) {
  const o = i[i.length - 2], h = i[i.length - 1] - e, l = o - t, c = r - e, u = s - t, f = Math.abs(h * u - l * c);
  if (f < 1e-8 || n === 0) {
    (i[i.length - 2] !== t || i[i.length - 1] !== e) && i.push(t, e);
    return;
  }
  const d = h * h + l * l, _ = c * c + u * u, p = h * c + l * u, m = n * Math.sqrt(d) / f, g = n * Math.sqrt(_) / f, y = m * p / d, x = g * p / _, b = m * u + g * l, A = m * c + g * h, w = l * (g + y), v = h * (g + y), T = u * (m + x), S = c * (m + x), C = Math.atan2(v - A, w - b), P = Math.atan2(S - A, T - b);
  Dl(
    i,
    b + t,
    A + e,
    n,
    C,
    P,
    l * c > u * h
  );
}
const ii = Math.PI * 2, $r = {
  centerX: 0,
  centerY: 0,
  ang1: 0,
  ang2: 0
}, Yr = ({ x: i, y: t }, e, s, r, n, o, a, h) => {
  i *= e, t *= s;
  const l = r * i - n * t, c = n * i + r * t;
  return h.x = l + o, h.y = c + a, h;
};
function Up(i, t) {
  const e = t === -1.5707963267948966 ? -0.551915024494 : 1.3333333333333333 * Math.tan(t / 4), s = t === 1.5707963267948966 ? 0.551915024494 : e, r = Math.cos(i), n = Math.sin(i), o = Math.cos(i + t), a = Math.sin(i + t);
  return [
    {
      x: r - n * s,
      y: n + r * s
    },
    {
      x: o + a * s,
      y: a - o * s
    },
    {
      x: o,
      y: a
    }
  ];
}
const Sa = (i, t, e, s) => {
  const r = i * s - t * e < 0 ? -1 : 1;
  let n = i * e + t * s;
  return n > 1 && (n = 1), n < -1 && (n = -1), r * Math.acos(n);
}, Wp = (i, t, e, s, r, n, o, a, h, l, c, u, f) => {
  const d = Math.pow(r, 2), _ = Math.pow(n, 2), p = Math.pow(c, 2), m = Math.pow(u, 2);
  let g = d * _ - d * m - _ * p;
  g < 0 && (g = 0), g /= d * m + _ * p, g = Math.sqrt(g) * (o === a ? -1 : 1);
  const y = g * r / n * u, x = g * -n / r * c, b = l * y - h * x + (i + e) / 2, A = h * y + l * x + (t + s) / 2, w = (c - y) / r, v = (u - x) / n, T = (-c - y) / r, S = (-u - x) / n, C = Sa(1, 0, w, v);
  let P = Sa(w, v, T, S);
  a === 0 && P > 0 && (P -= ii), a === 1 && P < 0 && (P += ii), f.centerX = b, f.centerY = A, f.ang1 = C, f.ang2 = P;
};
function Vp(i, t, e, s, r, n, o, a = 0, h = 0, l = 0) {
  if (n === 0 || o === 0)
    return;
  const c = Math.sin(a * ii / 360), u = Math.cos(a * ii / 360), f = u * (t - s) / 2 + c * (e - r) / 2, d = -c * (t - s) / 2 + u * (e - r) / 2;
  if (f === 0 && d === 0)
    return;
  n = Math.abs(n), o = Math.abs(o);
  const _ = Math.pow(f, 2) / Math.pow(n, 2) + Math.pow(d, 2) / Math.pow(o, 2);
  _ > 1 && (n *= Math.sqrt(_), o *= Math.sqrt(_)), Wp(
    t,
    e,
    s,
    r,
    n,
    o,
    h,
    l,
    c,
    u,
    f,
    d,
    $r
  );
  let { ang1: p, ang2: m } = $r;
  const { centerX: g, centerY: y } = $r;
  let x = Math.abs(m) / (ii / 4);
  Math.abs(1 - x) < 1e-7 && (x = 1);
  const b = Math.max(Math.ceil(x), 1);
  m /= b;
  let A = i[i.length - 2], w = i[i.length - 1];
  const v = { x: 0, y: 0 };
  for (let T = 0; T < b; T++) {
    const S = Up(p, m), { x: C, y: P } = Yr(S[0], n, o, u, c, g, y, v), { x: B, y: I } = Yr(S[1], n, o, u, c, g, y, v), { x: L, y: H } = Yr(S[2], n, o, u, c, g, y, v);
    Ll(
      i,
      A,
      w,
      C,
      P,
      B,
      I,
      L,
      H
    ), A = L, w = H, p += m;
  }
}
function Np(i, t, e) {
  const s = (o, a) => {
    const h = a.x - o.x, l = a.y - o.y, c = Math.sqrt(h * h + l * l), u = h / c, f = l / c;
    return { len: c, nx: u, ny: f };
  }, r = (o, a) => {
    o === 0 ? i.moveTo(a.x, a.y) : i.lineTo(a.x, a.y);
  };
  let n = t[t.length - 1];
  for (let o = 0; o < t.length; o++) {
    const a = t[o % t.length], h = a.radius ?? e;
    if (h <= 0) {
      r(o, a), n = a;
      continue;
    }
    const l = t[(o + 1) % t.length], c = s(a, n), u = s(a, l);
    if (c.len < 1e-4 || u.len < 1e-4) {
      r(o, a), n = a;
      continue;
    }
    let f = Math.asin(c.nx * u.ny - c.ny * u.nx), d = 1, _ = !1;
    c.nx * u.nx - c.ny * -u.ny < 0 ? f < 0 ? f = Math.PI + f : (f = Math.PI - f, d = -1, _ = !0) : f > 0 && (d = -1, _ = !0);
    const p = f / 2;
    let m, g = Math.abs(
      Math.cos(p) * h / Math.sin(p)
    );
    g > Math.min(c.len / 2, u.len / 2) ? (g = Math.min(c.len / 2, u.len / 2), m = Math.abs(g * Math.sin(p) / Math.cos(p))) : m = h;
    const y = a.x + u.nx * g + -u.ny * m * d, x = a.y + u.ny * g + u.nx * m * d, b = Math.atan2(c.ny, c.nx) + Math.PI / 2 * d, A = Math.atan2(u.ny, u.nx) - Math.PI / 2 * d;
    o === 0 && i.moveTo(
      y + Math.cos(b) * m,
      x + Math.sin(b) * m
    ), i.arc(y, x, m, b, A, _), n = a;
  }
}
function Hp(i, t, e, s) {
  const r = (a, h) => Math.sqrt((a.x - h.x) ** 2 + (a.y - h.y) ** 2), n = (a, h, l) => ({
    x: a.x + (h.x - a.x) * l,
    y: a.y + (h.y - a.y) * l
  }), o = t.length;
  for (let a = 0; a < o; a++) {
    const h = t[(a + 1) % o], l = h.radius ?? e;
    if (l <= 0) {
      a === 0 ? i.moveTo(h.x, h.y) : i.lineTo(h.x, h.y);
      continue;
    }
    const c = t[a], u = t[(a + 2) % o], f = r(c, h);
    let d;
    if (f < 1e-4)
      d = h;
    else {
      const m = Math.min(f / 2, l);
      d = n(
        h,
        c,
        m / f
      );
    }
    const _ = r(u, h);
    let p;
    if (_ < 1e-4)
      p = h;
    else {
      const m = Math.min(_ / 2, l);
      p = n(
        h,
        u,
        m / _
      );
    }
    a === 0 ? i.moveTo(d.x, d.y) : i.lineTo(d.x, d.y), i.quadraticCurveTo(h.x, h.y, p.x, p.y, s);
  }
}
const $p = new tt();
class Yp {
  constructor(t) {
    this.shapePrimitives = [], this._currentPoly = null, this._bounds = new ae(), this._graphicsPath2D = t, this.signed = t.checkForHoles;
  }
  /**
   * Sets the starting point for a new sub-path. Any subsequent drawing commands are considered part of this path.
   * @param x - The x-coordinate for the starting point.
   * @param y - The y-coordinate for the starting point.
   * @returns The instance of the current object for chaining.
   */
  moveTo(t, e) {
    return this.startPoly(t, e), this;
  }
  /**
   * Connects the current point to a new point with a straight line. This method updates the current path.
   * @param x - The x-coordinate of the new point to connect to.
   * @param y - The y-coordinate of the new point to connect to.
   * @returns The instance of the current object for chaining.
   */
  lineTo(t, e) {
    this._ensurePoly();
    const s = this._currentPoly.points, r = s[s.length - 2], n = s[s.length - 1];
    return (r !== t || n !== e) && s.push(t, e), this;
  }
  /**
   * Adds an arc to the path. The arc is centered at (x, y)
   *  position with radius `radius` starting at `startAngle` and ending at `endAngle`.
   * @param x - The x-coordinate of the arc's center.
   * @param y - The y-coordinate of the arc's center.
   * @param radius - The radius of the arc.
   * @param startAngle - The starting angle of the arc, in radians.
   * @param endAngle - The ending angle of the arc, in radians.
   * @param counterclockwise - Specifies whether the arc should be drawn in the anticlockwise direction. False by default.
   * @returns The instance of the current object for chaining.
   */
  arc(t, e, s, r, n, o) {
    this._ensurePoly(!1);
    const a = this._currentPoly.points;
    return Dl(a, t, e, s, r, n, o), this;
  }
  /**
   * Adds an arc to the path with the arc tangent to the line joining two specified points.
   * The arc radius is specified by `radius`.
   * @param x1 - The x-coordinate of the first point.
   * @param y1 - The y-coordinate of the first point.
   * @param x2 - The x-coordinate of the second point.
   * @param y2 - The y-coordinate of the second point.
   * @param radius - The radius of the arc.
   * @returns The instance of the current object for chaining.
   */
  arcTo(t, e, s, r, n) {
    this._ensurePoly();
    const o = this._currentPoly.points;
    return Gp(o, t, e, s, r, n), this;
  }
  /**
   * Adds an SVG-style arc to the path, allowing for elliptical arcs based on the SVG spec.
   * @param rx - The x-radius of the ellipse.
   * @param ry - The y-radius of the ellipse.
   * @param xAxisRotation - The rotation of the ellipse's x-axis relative
   * to the x-axis of the coordinate system, in degrees.
   * @param largeArcFlag - Determines if the arc should be greater than or less than 180 degrees.
   * @param sweepFlag - Determines if the arc should be swept in a positive angle direction.
   * @param x - The x-coordinate of the arc's end point.
   * @param y - The y-coordinate of the arc's end point.
   * @returns The instance of the current object for chaining.
   */
  arcToSvg(t, e, s, r, n, o, a) {
    const h = this._currentPoly.points;
    return Vp(
      h,
      this._currentPoly.lastX,
      this._currentPoly.lastY,
      o,
      a,
      t,
      e,
      s,
      r,
      n
    ), this;
  }
  /**
   * Adds a cubic Bezier curve to the path.
   * It requires three points: the first two are control points and the third one is the end point.
   * The starting point is the last point in the current path.
   * @param cp1x - The x-coordinate of the first control point.
   * @param cp1y - The y-coordinate of the first control point.
   * @param cp2x - The x-coordinate of the second control point.
   * @param cp2y - The y-coordinate of the second control point.
   * @param x - The x-coordinate of the end point.
   * @param y - The y-coordinate of the end point.
   * @param smoothness - Optional parameter to adjust the smoothness of the curve.
   * @returns The instance of the current object for chaining.
   */
  bezierCurveTo(t, e, s, r, n, o, a) {
    this._ensurePoly();
    const h = this._currentPoly;
    return Ll(
      this._currentPoly.points,
      h.lastX,
      h.lastY,
      t,
      e,
      s,
      r,
      n,
      o,
      a
    ), this;
  }
  /**
   * Adds a quadratic curve to the path. It requires two points: the control point and the end point.
   * The starting point is the last point in the current path.
   * @param cp1x - The x-coordinate of the control point.
   * @param cp1y - The y-coordinate of the control point.
   * @param x - The x-coordinate of the end point.
   * @param y - The y-coordinate of the end point.
   * @param smoothing - Optional parameter to adjust the smoothness of the curve.
   * @returns The instance of the current object for chaining.
   */
  quadraticCurveTo(t, e, s, r, n) {
    this._ensurePoly();
    const o = this._currentPoly;
    return Dp(
      this._currentPoly.points,
      o.lastX,
      o.lastY,
      t,
      e,
      s,
      r,
      n
    ), this;
  }
  /**
   * Closes the current path by drawing a straight line back to the start.
   * If the shape is already closed or there are no points in the path, this method does nothing.
   * @returns The instance of the current object for chaining.
   */
  closePath() {
    return this.endPoly(!0), this;
  }
  /**
   * Adds another path to the current path. This method allows for the combination of multiple paths into one.
   * @param path - The `GraphicsPath` object representing the path to add.
   * @param transform - An optional `Matrix` object to apply a transformation to the path before adding it.
   * @returns The instance of the current object for chaining.
   */
  addPath(t, e) {
    this.endPoly(), e && !e.isIdentity() && (t = t.clone(!0), t.transform(e));
    const s = this.shapePrimitives, r = s.length;
    for (let n = 0; n < t.instructions.length; n++) {
      const o = t.instructions[n];
      this[o.action](...o.data);
    }
    if (t.checkForHoles && s.length - r > 1) {
      let n = null;
      for (let o = r; o < s.length; o++) {
        const a = s[o];
        if (a.shape.type === "polygon") {
          const h = a.shape, l = n?.shape;
          l && l.containsPolygon(h) ? (n.holes || (n.holes = []), n.holes.push(a), s.copyWithin(o, o + 1), s.length--, o--) : n = a;
        }
      }
    }
    return this;
  }
  /**
   * Finalizes the drawing of the current path. Optionally, it can close the path.
   * @param closePath - A boolean indicating whether to close the path after finishing. False by default.
   */
  finish(t = !1) {
    this.endPoly(t);
  }
  /**
   * Draws a rectangle shape. This method adds a new rectangle path to the current drawing.
   * @param x - The x-coordinate of the top-left corner of the rectangle.
   * @param y - The y-coordinate of the top-left corner of the rectangle.
   * @param w - The width of the rectangle.
   * @param h - The height of the rectangle.
   * @param transform - An optional `Matrix` object to apply a transformation to the rectangle.
   * @returns The instance of the current object for chaining.
   */
  rect(t, e, s, r, n) {
    return this.drawShape(new tt(t, e, s, r), n), this;
  }
  /**
   * Draws a circle shape. This method adds a new circle path to the current drawing.
   * @param x - The x-coordinate of the center of the circle.
   * @param y - The y-coordinate of the center of the circle.
   * @param radius - The radius of the circle.
   * @param transform - An optional `Matrix` object to apply a transformation to the circle.
   * @returns The instance of the current object for chaining.
   */
  circle(t, e, s, r) {
    return this.drawShape(new eo(t, e, s), r), this;
  }
  /**
   * Draws a polygon shape. This method allows for the creation of complex polygons by specifying a sequence of points.
   * @param points - An array of numbers, or or an array of PointData objects eg [{x,y}, {x,y}, {x,y}]
   * representing the x and y coordinates of the polygon's vertices, in sequence.
   * @param close - A boolean indicating whether to close the polygon path. True by default.
   * @param transform - An optional `Matrix` object to apply a transformation to the polygon.
   * @returns The instance of the current object for chaining.
   */
  poly(t, e, s) {
    const r = new ei(t);
    return r.closePath = e, this.drawShape(r, s), this;
  }
  /**
   * Draws a regular polygon with a specified number of sides. All sides and angles are equal.
   * @param x - The x-coordinate of the center of the polygon.
   * @param y - The y-coordinate of the center of the polygon.
   * @param radius - The radius of the circumscribed circle of the polygon.
   * @param sides - The number of sides of the polygon. Must be 3 or more.
   * @param rotation - The rotation angle of the polygon, in radians. Zero by default.
   * @param transform - An optional `Matrix` object to apply a transformation to the polygon.
   * @returns The instance of the current object for chaining.
   */
  regularPoly(t, e, s, r, n = 0, o) {
    r = Math.max(r | 0, 3);
    const a = -1 * Math.PI / 2 + n, h = Math.PI * 2 / r, l = [];
    for (let c = 0; c < r; c++) {
      const u = a - c * h;
      l.push(
        t + s * Math.cos(u),
        e + s * Math.sin(u)
      );
    }
    return this.poly(l, !0, o), this;
  }
  /**
   * Draws a polygon with rounded corners.
   * Similar to `regularPoly` but with the ability to round the corners of the polygon.
   * @param x - The x-coordinate of the center of the polygon.
   * @param y - The y-coordinate of the center of the polygon.
   * @param radius - The radius of the circumscribed circle of the polygon.
   * @param sides - The number of sides of the polygon. Must be 3 or more.
   * @param corner - The radius of the rounding of the corners.
   * @param rotation - The rotation angle of the polygon, in radians. Zero by default.
   * @param smoothness - Optional parameter to adjust the smoothness of the rounding.
   * @returns The instance of the current object for chaining.
   */
  roundPoly(t, e, s, r, n, o = 0, a) {
    if (r = Math.max(r | 0, 3), n <= 0)
      return this.regularPoly(t, e, s, r, o);
    const h = s * Math.sin(Math.PI / r) - 1e-3;
    n = Math.min(n, h);
    const l = -1 * Math.PI / 2 + o, c = Math.PI * 2 / r, u = (r - 2) * Math.PI / r / 2;
    for (let f = 0; f < r; f++) {
      const d = f * c + l, _ = t + s * Math.cos(d), p = e + s * Math.sin(d), m = d + Math.PI + u, g = d - Math.PI - u, y = _ + n * Math.cos(m), x = p + n * Math.sin(m), b = _ + n * Math.cos(g), A = p + n * Math.sin(g);
      f === 0 ? this.moveTo(y, x) : this.lineTo(y, x), this.quadraticCurveTo(_, p, b, A, a);
    }
    return this.closePath();
  }
  /**
   * Draws a shape with rounded corners. This function supports custom radius for each corner of the shape.
   * Optionally, corners can be rounded using a quadratic curve instead of an arc, providing a different aesthetic.
   * @param points - An array of `RoundedPoint` representing the corners of the shape to draw.
   * A minimum of 3 points is required.
   * @param radius - The default radius for the corners.
   * This radius is applied to all corners unless overridden in `points`.
   * @param useQuadratic - If set to true, rounded corners are drawn using a quadraticCurve
   *  method instead of an arc method. Defaults to false.
   * @param smoothness - Specifies the smoothness of the curve when `useQuadratic` is true.
   * Higher values make the curve smoother.
   * @returns The instance of the current object for chaining.
   */
  roundShape(t, e, s = !1, r) {
    return t.length < 3 ? this : (s ? Hp(this, t, e, r) : Np(this, t, e), this.closePath());
  }
  /**
   * Draw Rectangle with fillet corners. This is much like rounded rectangle
   * however it support negative numbers as well for the corner radius.
   * @param x - Upper left corner of rect
   * @param y - Upper right corner of rect
   * @param width - Width of rect
   * @param height - Height of rect
   * @param fillet - accept negative or positive values
   */
  filletRect(t, e, s, r, n) {
    if (n === 0)
      return this.rect(t, e, s, r);
    const o = Math.min(s, r) / 2, a = Math.min(o, Math.max(-o, n)), h = t + s, l = e + r, c = a < 0 ? -a : 0, u = Math.abs(a);
    return this.moveTo(t, e + u).arcTo(t + c, e + c, t + u, e, u).lineTo(h - u, e).arcTo(h - c, e + c, h, e + u, u).lineTo(h, l - u).arcTo(h - c, l - c, t + s - u, l, u).lineTo(t + u, l).arcTo(t + c, l - c, t, l - u, u).closePath();
  }
  /**
   * Draw Rectangle with chamfer corners. These are angled corners.
   * @param x - Upper left corner of rect
   * @param y - Upper right corner of rect
   * @param width - Width of rect
   * @param height - Height of rect
   * @param chamfer - non-zero real number, size of corner cutout
   * @param transform
   */
  chamferRect(t, e, s, r, n, o) {
    if (n <= 0)
      return this.rect(t, e, s, r);
    const a = Math.min(n, Math.min(s, r) / 2), h = t + s, l = e + r, c = [
      t + a,
      e,
      h - a,
      e,
      h,
      e + a,
      h,
      l - a,
      h - a,
      l,
      t + a,
      l,
      t,
      l - a,
      t,
      e + a
    ];
    for (let u = c.length - 1; u >= 2; u -= 2)
      c[u] === c[u - 2] && c[u - 1] === c[u - 3] && c.splice(u - 1, 2);
    return this.poly(c, !0, o);
  }
  /**
   * Draws an ellipse at the specified location and with the given x and y radii.
   * An optional transformation can be applied, allowing for rotation, scaling, and translation.
   * @param x - The x-coordinate of the center of the ellipse.
   * @param y - The y-coordinate of the center of the ellipse.
   * @param radiusX - The horizontal radius of the ellipse.
   * @param radiusY - The vertical radius of the ellipse.
   * @param transform - An optional `Matrix` object to apply a transformation to the ellipse. This can include rotations.
   * @returns The instance of the current object for chaining.
   */
  ellipse(t, e, s, r, n) {
    return this.drawShape(new so(t, e, s, r), n), this;
  }
  /**
   * Draws a rectangle with rounded corners.
   * The corner radius can be specified to determine how rounded the corners should be.
   * An optional transformation can be applied, which allows for rotation, scaling, and translation of the rectangle.
   * @param x - The x-coordinate of the top-left corner of the rectangle.
   * @param y - The y-coordinate of the top-left corner of the rectangle.
   * @param w - The width of the rectangle.
   * @param h - The height of the rectangle.
   * @param radius - The radius of the rectangle's corners. If not specified, corners will be sharp.
   * @param transform - An optional `Matrix` object to apply a transformation to the rectangle.
   * @returns The instance of the current object for chaining.
   */
  roundRect(t, e, s, r, n, o) {
    return this.drawShape(new io(t, e, s, r, n), o), this;
  }
  /**
   * Draws a given shape on the canvas.
   * This is a generic method that can draw any type of shape specified by the `ShapePrimitive` parameter.
   * An optional transformation matrix can be applied to the shape, allowing for complex transformations.
   * @param shape - The shape to draw, defined as a `ShapePrimitive` object.
   * @param matrix - An optional `Matrix` for transforming the shape. This can include rotations,
   * scaling, and translations.
   * @returns The instance of the current object for chaining.
   */
  drawShape(t, e) {
    return this.endPoly(), this.shapePrimitives.push({ shape: t, transform: e }), this;
  }
  /**
   * Starts a new polygon path from the specified starting point.
   * This method initializes a new polygon or ends the current one if it exists.
   * @param x - The x-coordinate of the starting point of the new polygon.
   * @param y - The y-coordinate of the starting point of the new polygon.
   * @returns The instance of the current object for chaining.
   */
  startPoly(t, e) {
    let s = this._currentPoly;
    return s && this.endPoly(), s = new ei(), s.points.push(t, e), this._currentPoly = s, this;
  }
  /**
   * Ends the current polygon path. If `closePath` is set to true,
   * the path is closed by connecting the last point to the first one.
   * This method finalizes the current polygon and prepares it for drawing or adding to the shape primitives.
   * @param closePath - A boolean indicating whether to close the polygon by connecting the last point
   *  back to the starting point. False by default.
   * @returns The instance of the current object for chaining.
   */
  endPoly(t = !1) {
    const e = this._currentPoly;
    return e && e.points.length > 2 && (e.closePath = t, this.shapePrimitives.push({ shape: e })), this._currentPoly = null, this;
  }
  _ensurePoly(t = !0) {
    if (!this._currentPoly && (this._currentPoly = new ei(), t)) {
      const e = this.shapePrimitives[this.shapePrimitives.length - 1];
      if (e) {
        let s = e.shape.x, r = e.shape.y;
        if (e.transform && !e.transform.isIdentity()) {
          const n = e.transform, o = s;
          s = n.a * s + n.c * r + n.tx, r = n.b * o + n.d * r + n.ty;
        }
        this._currentPoly.points.push(s, r);
      } else
        this._currentPoly.points.push(0, 0);
    }
  }
  /** Builds the path. */
  buildPath() {
    const t = this._graphicsPath2D;
    this.shapePrimitives.length = 0, this._currentPoly = null;
    for (let e = 0; e < t.instructions.length; e++) {
      const s = t.instructions[e];
      this[s.action](...s.data);
    }
    this.finish();
  }
  /** Gets the bounds of the path. */
  get bounds() {
    const t = this._bounds;
    t.clear();
    const e = this.shapePrimitives;
    for (let s = 0; s < e.length; s++) {
      const r = e[s], n = r.shape.getBounds($p);
      r.transform ? t.addRect(n, r.transform) : t.addRect(n);
    }
    return t;
  }
}
class Se {
  /**
   * Creates a `GraphicsPath` instance optionally from an SVG path string or an array of `PathInstruction`.
   * @param instructions - An SVG path string or an array of `PathInstruction` objects.
   * @param signed
   */
  constructor(t, e = !1) {
    this.instructions = [], this.uid = ot("graphicsPath"), this._dirty = !0, this.checkForHoles = e, typeof t == "string" ? _f(t, this) : this.instructions = t?.slice() ?? [];
  }
  /**
   * Provides access to the internal shape path, ensuring it is up-to-date with the current instructions.
   * @returns The `ShapePath` instance associated with this `GraphicsPath`.
   */
  get shapePath() {
    return this._shapePath || (this._shapePath = new Yp(this)), this._dirty && (this._dirty = !1, this._shapePath.buildPath()), this._shapePath;
  }
  /**
   * Adds another `GraphicsPath` to this path, optionally applying a transformation.
   * @param path - The `GraphicsPath` to add.
   * @param transform - An optional transformation to apply to the added path.
   * @returns The instance of the current object for chaining.
   */
  addPath(t, e) {
    return t = t.clone(), this.instructions.push({ action: "addPath", data: [t, e] }), this._dirty = !0, this;
  }
  arc(...t) {
    return this.instructions.push({ action: "arc", data: t }), this._dirty = !0, this;
  }
  arcTo(...t) {
    return this.instructions.push({ action: "arcTo", data: t }), this._dirty = !0, this;
  }
  arcToSvg(...t) {
    return this.instructions.push({ action: "arcToSvg", data: t }), this._dirty = !0, this;
  }
  bezierCurveTo(...t) {
    return this.instructions.push({ action: "bezierCurveTo", data: t }), this._dirty = !0, this;
  }
  /**
   * Adds a cubic Bezier curve to the path.
   * It requires two points: the second control point and the end point. The first control point is assumed to be
   * The starting point is the last point in the current path.
   * @param cp2x - The x-coordinate of the second control point.
   * @param cp2y - The y-coordinate of the second control point.
   * @param x - The x-coordinate of the end point.
   * @param y - The y-coordinate of the end point.
   * @param smoothness - Optional parameter to adjust the smoothness of the curve.
   * @returns The instance of the current object for chaining.
   */
  bezierCurveToShort(t, e, s, r, n) {
    const o = this.instructions[this.instructions.length - 1], a = this.getLastPoint(Tt.shared);
    let h = 0, l = 0;
    if (!o || o.action !== "bezierCurveTo")
      h = a.x, l = a.y;
    else {
      h = o.data[2], l = o.data[3];
      const c = a.x, u = a.y;
      h = c + (c - h), l = u + (u - l);
    }
    return this.instructions.push({ action: "bezierCurveTo", data: [h, l, t, e, s, r, n] }), this._dirty = !0, this;
  }
  /**
   * Closes the current path by drawing a straight line back to the start.
   * If the shape is already closed or there are no points in the path, this method does nothing.
   * @returns The instance of the current object for chaining.
   */
  closePath() {
    return this.instructions.push({ action: "closePath", data: [] }), this._dirty = !0, this;
  }
  ellipse(...t) {
    return this.instructions.push({ action: "ellipse", data: t }), this._dirty = !0, this;
  }
  lineTo(...t) {
    return this.instructions.push({ action: "lineTo", data: t }), this._dirty = !0, this;
  }
  moveTo(...t) {
    return this.instructions.push({ action: "moveTo", data: t }), this;
  }
  quadraticCurveTo(...t) {
    return this.instructions.push({ action: "quadraticCurveTo", data: t }), this._dirty = !0, this;
  }
  /**
   * Adds a quadratic curve to the path. It uses the previous point as the control point.
   * @param x - The x-coordinate of the end point.
   * @param y - The y-coordinate of the end point.
   * @param smoothness - Optional parameter to adjust the smoothness of the curve.
   * @returns The instance of the current object for chaining.
   */
  quadraticCurveToShort(t, e, s) {
    const r = this.instructions[this.instructions.length - 1], n = this.getLastPoint(Tt.shared);
    let o = 0, a = 0;
    if (!r || r.action !== "quadraticCurveTo")
      o = n.x, a = n.y;
    else {
      o = r.data[0], a = r.data[1];
      const h = n.x, l = n.y;
      o = h + (h - o), a = l + (l - a);
    }
    return this.instructions.push({ action: "quadraticCurveTo", data: [o, a, t, e, s] }), this._dirty = !0, this;
  }
  /**
   * Draws a rectangle shape. This method adds a new rectangle path to the current drawing.
   * @param x - The x-coordinate of the top-left corner of the rectangle.
   * @param y - The y-coordinate of the top-left corner of the rectangle.
   * @param w - The width of the rectangle.
   * @param h - The height of the rectangle.
   * @param transform - An optional `Matrix` object to apply a transformation to the rectangle.
   * @returns The instance of the current object for chaining.
   */
  rect(t, e, s, r, n) {
    return this.instructions.push({ action: "rect", data: [t, e, s, r, n] }), this._dirty = !0, this;
  }
  /**
   * Draws a circle shape. This method adds a new circle path to the current drawing.
   * @param x - The x-coordinate of the center of the circle.
   * @param y - The y-coordinate of the center of the circle.
   * @param radius - The radius of the circle.
   * @param transform - An optional `Matrix` object to apply a transformation to the circle.
   * @returns The instance of the current object for chaining.
   */
  circle(t, e, s, r) {
    return this.instructions.push({ action: "circle", data: [t, e, s, r] }), this._dirty = !0, this;
  }
  roundRect(...t) {
    return this.instructions.push({ action: "roundRect", data: t }), this._dirty = !0, this;
  }
  poly(...t) {
    return this.instructions.push({ action: "poly", data: t }), this._dirty = !0, this;
  }
  regularPoly(...t) {
    return this.instructions.push({ action: "regularPoly", data: t }), this._dirty = !0, this;
  }
  roundPoly(...t) {
    return this.instructions.push({ action: "roundPoly", data: t }), this._dirty = !0, this;
  }
  roundShape(...t) {
    return this.instructions.push({ action: "roundShape", data: t }), this._dirty = !0, this;
  }
  filletRect(...t) {
    return this.instructions.push({ action: "filletRect", data: t }), this._dirty = !0, this;
  }
  chamferRect(...t) {
    return this.instructions.push({ action: "chamferRect", data: t }), this._dirty = !0, this;
  }
  /**
   * Draws a star shape centered at a specified location. This method allows for the creation
   *  of stars with a variable number of points, outer radius, optional inner radius, and rotation.
   * The star is drawn as a closed polygon with alternating outer and inner vertices to create the star's points.
   * An optional transformation can be applied to scale, rotate, or translate the star as needed.
   * @param x - The x-coordinate of the center of the star.
   * @param y - The y-coordinate of the center of the star.
   * @param points - The number of points of the star.
   * @param radius - The outer radius of the star (distance from the center to the outer points).
   * @param innerRadius - Optional. The inner radius of the star
   * (distance from the center to the inner points between the outer points).
   * If not provided, defaults to half of the `radius`.
   * @param rotation - Optional. The rotation of the star in radians, where 0 is aligned with the y-axis.
   * Defaults to 0, meaning one point is directly upward.
   * @param transform - An optional `Matrix` object to apply a transformation to the star.
   * This can include rotations, scaling, and translations.
   * @returns The instance of the current object for chaining further drawing commands.
   */
  // eslint-disable-next-line max-len
  star(t, e, s, r, n, o, a) {
    n || (n = r / 2);
    const h = -1 * Math.PI / 2 + o, l = s * 2, c = Math.PI * 2 / l, u = [];
    for (let f = 0; f < l; f++) {
      const d = f % 2 ? n : r, _ = f * c + h;
      u.push(
        t + d * Math.cos(_),
        e + d * Math.sin(_)
      );
    }
    return this.poly(u, !0, a), this;
  }
  /**
   * Creates a copy of the current `GraphicsPath` instance. This method supports both shallow and deep cloning.
   * A shallow clone copies the reference of the instructions array, while a deep clone creates a new array and
   * copies each instruction individually, ensuring that modifications to the instructions of the cloned `GraphicsPath`
   * do not affect the original `GraphicsPath` and vice versa.
   * @param deep - A boolean flag indicating whether the clone should be deep.
   * @returns A new `GraphicsPath` instance that is a clone of the current instance.
   */
  clone(t = !1) {
    const e = new Se();
    if (e.checkForHoles = this.checkForHoles, !t)
      e.instructions = this.instructions.slice();
    else
      for (let s = 0; s < this.instructions.length; s++) {
        const r = this.instructions[s];
        e.instructions.push({ action: r.action, data: r.data.slice() });
      }
    return e;
  }
  clear() {
    return this.instructions.length = 0, this._dirty = !0, this;
  }
  /**
   * Applies a transformation matrix to all drawing instructions within the `GraphicsPath`.
   * This method enables the modification of the path's geometry according to the provided
   * transformation matrix, which can include translations, rotations, scaling, and skewing.
   *
   * Each drawing instruction in the path is updated to reflect the transformation,
   * ensuring the visual representation of the path is consistent with the applied matrix.
   *
   * Note: The transformation is applied directly to the coordinates and control points of the drawing instructions,
   * not to the path as a whole. This means the transformation's effects are baked into the individual instructions,
   * allowing for fine-grained control over the path's appearance.
   * @param matrix - A `Matrix` object representing the transformation to apply.
   * @returns The instance of the current object for chaining further operations.
   */
  transform(t) {
    if (t.isIdentity())
      return this;
    const e = t.a, s = t.b, r = t.c, n = t.d, o = t.tx, a = t.ty;
    let h = 0, l = 0, c = 0, u = 0, f = 0, d = 0, _ = 0, p = 0;
    for (let m = 0; m < this.instructions.length; m++) {
      const g = this.instructions[m], y = g.data;
      switch (g.action) {
        case "moveTo":
        case "lineTo":
          h = y[0], l = y[1], y[0] = e * h + r * l + o, y[1] = s * h + n * l + a;
          break;
        case "bezierCurveTo":
          c = y[0], u = y[1], f = y[2], d = y[3], h = y[4], l = y[5], y[0] = e * c + r * u + o, y[1] = s * c + n * u + a, y[2] = e * f + r * d + o, y[3] = s * f + n * d + a, y[4] = e * h + r * l + o, y[5] = s * h + n * l + a;
          break;
        case "quadraticCurveTo":
          c = y[0], u = y[1], h = y[2], l = y[3], y[0] = e * c + r * u + o, y[1] = s * c + n * u + a, y[2] = e * h + r * l + o, y[3] = s * h + n * l + a;
          break;
        case "arcToSvg":
          h = y[5], l = y[6], _ = y[0], p = y[1], y[0] = e * _ + r * p, y[1] = s * _ + n * p, y[5] = e * h + r * l + o, y[6] = s * h + n * l + a;
          break;
        case "circle":
          y[4] = Ws(y[3], t);
          break;
        case "rect":
          y[4] = Ws(y[4], t);
          break;
        case "ellipse":
          y[8] = Ws(y[8], t);
          break;
        case "roundRect":
          y[5] = Ws(y[5], t);
          break;
        case "addPath":
          y[0].transform(t);
          break;
        case "poly":
          y[2] = Ws(y[2], t);
          break;
        default:
          Q("unknown transform action", g.action);
          break;
      }
    }
    return this._dirty = !0, this;
  }
  get bounds() {
    return this.shapePath.bounds;
  }
  /**
   * Retrieves the last point from the current drawing instructions in the `GraphicsPath`.
   * This method is useful for operations that depend on the path's current endpoint,
   * such as connecting subsequent shapes or paths. It supports various drawing instructions,
   * ensuring the last point's position is accurately determined regardless of the path's complexity.
   *
   * If the last instruction is a `closePath`, the method iterates backward through the instructions
   *  until it finds an actionable instruction that defines a point (e.g., `moveTo`, `lineTo`,
   * `quadraticCurveTo`, etc.). For compound paths added via `addPath`, it recursively retrieves
   * the last point from the nested path.
   * @param out - A `Point` object where the last point's coordinates will be stored.
   * This object is modified directly to contain the result.
   * @returns The `Point` object containing the last point's coordinates.
   */
  getLastPoint(t) {
    let e = this.instructions.length - 1, s = this.instructions[e];
    if (!s)
      return t.x = 0, t.y = 0, t;
    for (; s.action === "closePath"; ) {
      if (e--, e < 0)
        return t.x = 0, t.y = 0, t;
      s = this.instructions[e];
    }
    switch (s.action) {
      case "moveTo":
      case "lineTo":
        t.x = s.data[0], t.y = s.data[1];
        break;
      case "quadraticCurveTo":
        t.x = s.data[2], t.y = s.data[3];
        break;
      case "bezierCurveTo":
        t.x = s.data[4], t.y = s.data[5];
        break;
      case "arc":
      case "arcToSvg":
        t.x = s.data[5], t.y = s.data[6];
        break;
      case "addPath":
        s.data[0].getLastPoint(t);
        break;
    }
    return t;
  }
}
function Ws(i, t) {
  return i ? i.prepend(t) : t.clone();
}
function nt(i, t, e) {
  const s = i.getAttribute(t);
  return s ? Number(s) : e;
}
function Xp(i, t) {
  const e = i.querySelectorAll("defs");
  for (let s = 0; s < e.length; s++) {
    const r = e[s];
    for (let n = 0; n < r.children.length; n++) {
      const o = r.children[n];
      switch (o.nodeName.toLowerCase()) {
        case "lineargradient":
          t.defs[o.id] = jp(o);
          break;
        case "radialgradient":
          t.defs[o.id] = qp();
          break;
      }
    }
  }
}
function jp(i) {
  const t = nt(i, "x1", 0), e = nt(i, "y1", 0), s = nt(i, "x2", 1), r = nt(i, "y2", 0), n = i.getAttribute("gradientUnits") || "objectBoundingBox", o = new Te(
    t,
    e,
    s,
    r,
    n === "objectBoundingBox" ? "local" : "global"
  );
  for (let a = 0; a < i.children.length; a++) {
    const h = i.children[a], l = nt(h, "offset", 0), c = ft.shared.setValue(h.getAttribute("stop-color")).toNumber();
    o.addColorStop(l, c);
  }
  return o;
}
function qp(i) {
  return Q("[SVG Parser] Radial gradients are not yet supported"), new Te(0, 0, 1, 0);
}
function Ta(i) {
  const t = i.match(/url\s*\(\s*['"]?\s*#([^'"\s)]+)\s*['"]?\s*\)/i);
  return t ? t[1] : "";
}
const Ca = {
  // Fill properties
  fill: { type: "paint", default: 0 },
  // Fill color/gradient
  "fill-opacity": { type: "number", default: 1 },
  // Fill transparency
  // Stroke properties
  stroke: { type: "paint", default: 0 },
  // Stroke color/gradient
  "stroke-width": { type: "number", default: 1 },
  // Width of stroke
  "stroke-opacity": { type: "number", default: 1 },
  // Stroke transparency
  "stroke-linecap": { type: "string", default: "butt" },
  // End cap style: butt, round, square
  "stroke-linejoin": { type: "string", default: "miter" },
  // Join style: miter, round, bevel
  "stroke-miterlimit": { type: "number", default: 10 },
  // Limit on miter join sharpness
  "stroke-dasharray": { type: "string", default: "none" },
  // Dash pattern
  "stroke-dashoffset": { type: "number", default: 0 },
  // Offset for dash pattern
  // Global properties
  opacity: { type: "number", default: 1 }
  // Overall opacity
};
function zl(i, t) {
  const e = i.getAttribute("style"), s = {}, r = {}, n = {
    strokeStyle: s,
    fillStyle: r,
    useFill: !1,
    useStroke: !1
  };
  for (const o in Ca) {
    const a = i.getAttribute(o);
    a && Pa(t, n, o, a.trim());
  }
  if (e) {
    const o = e.split(";");
    for (let a = 0; a < o.length; a++) {
      const h = o[a].trim(), [l, c] = h.split(":");
      Ca[l] && Pa(t, n, l, c.trim());
    }
  }
  return {
    strokeStyle: n.useStroke ? s : null,
    fillStyle: n.useFill ? r : null,
    useFill: n.useFill,
    useStroke: n.useStroke
  };
}
function Pa(i, t, e, s) {
  switch (e) {
    case "stroke":
      if (s !== "none") {
        if (s.startsWith("url(")) {
          const r = Ta(s);
          t.strokeStyle.fill = i.defs[r];
        } else
          t.strokeStyle.color = ft.shared.setValue(s).toNumber();
        t.useStroke = !0;
      }
      break;
    case "stroke-width":
      t.strokeStyle.width = Number(s);
      break;
    case "fill":
      if (s !== "none") {
        if (s.startsWith("url(")) {
          const r = Ta(s);
          t.fillStyle.fill = i.defs[r];
        } else
          t.fillStyle.color = ft.shared.setValue(s).toNumber();
        t.useFill = !0;
      }
      break;
    case "fill-opacity":
      t.fillStyle.alpha = Number(s);
      break;
    case "stroke-opacity":
      t.strokeStyle.alpha = Number(s);
      break;
    case "opacity":
      t.fillStyle.alpha = Number(s), t.strokeStyle.alpha = Number(s);
      break;
  }
}
function Kp(i) {
  if (i.length <= 2)
    return !0;
  const t = i.map((a) => a.area).sort((a, h) => h - a), [e, s] = t, r = t[t.length - 1], n = e / s, o = s / r;
  return !(n > 3 && o < 2);
}
function Zp(i) {
  return i.split(/(?=[Mm])/).filter((s) => s.trim().length > 0);
}
function Qp(i) {
  const t = i.match(/[-+]?[0-9]*\.?[0-9]+/g);
  if (!t || t.length < 4)
    return 0;
  const e = t.map(Number), s = [], r = [];
  for (let c = 0; c < e.length; c += 2)
    c + 1 < e.length && (s.push(e[c]), r.push(e[c + 1]));
  if (s.length === 0 || r.length === 0)
    return 0;
  const n = Math.min(...s), o = Math.max(...s), a = Math.min(...r), h = Math.max(...r);
  return (o - n) * (h - a);
}
function Ma(i, t) {
  const e = new Se(i, !1);
  for (const s of e.instructions)
    t.instructions.push(s);
}
function Jp(i, t) {
  if (typeof i == "string") {
    const o = document.createElement("div");
    o.innerHTML = i.trim(), i = o.querySelector("svg");
  }
  const e = {
    context: t,
    defs: {},
    path: new Se()
  };
  Xp(i, e);
  const s = i.children, { fillStyle: r, strokeStyle: n } = zl(i, e);
  for (let o = 0; o < s.length; o++) {
    const a = s[o];
    a.nodeName.toLowerCase() !== "defs" && Gl(a, e, r, n);
  }
  return t;
}
function Gl(i, t, e, s) {
  const r = i.children, { fillStyle: n, strokeStyle: o } = zl(i, t);
  n && e ? e = { ...e, ...n } : n && (e = n), o && s ? s = { ...s, ...o } : o && (s = o);
  const a = !e && !s;
  a && (e = { color: 0 });
  let h, l, c, u, f, d, _, p, m, g, y, x, b, A, w, v, T;
  switch (i.nodeName.toLowerCase()) {
    case "path": {
      A = i.getAttribute("d");
      const S = i.getAttribute("fill-rule"), C = Zp(A), P = S === "evenodd", B = C.length > 1;
      if (P && B) {
        const L = C.map((M) => ({
          path: M,
          area: Qp(M)
        }));
        if (L.sort((M, k) => k.area - M.area), C.length > 3 || !Kp(L))
          for (let M = 0; M < L.length; M++) {
            const k = L[M], lt = M === 0;
            t.context.beginPath();
            const D = new Se(void 0, !0);
            Ma(k.path, D), t.context.path(D), lt ? (e && t.context.fill(e), s && t.context.stroke(s)) : t.context.cut();
          }
        else
          for (let M = 0; M < L.length; M++) {
            const k = L[M], lt = M % 2 === 1;
            t.context.beginPath();
            const D = new Se(void 0, !0);
            Ma(k.path, D), t.context.path(D), lt ? t.context.cut() : (e && t.context.fill(e), s && t.context.stroke(s));
          }
      } else {
        const L = S ? S === "evenodd" : !0;
        w = new Se(A, L), t.context.path(w), e && t.context.fill(e), s && t.context.stroke(s);
      }
      break;
    }
    case "circle":
      _ = nt(i, "cx", 0), p = nt(i, "cy", 0), m = nt(i, "r", 0), t.context.ellipse(_, p, m, m), e && t.context.fill(e), s && t.context.stroke(s);
      break;
    case "rect":
      h = nt(i, "x", 0), l = nt(i, "y", 0), v = nt(i, "width", 0), T = nt(i, "height", 0), g = nt(i, "rx", 0), y = nt(i, "ry", 0), g || y ? t.context.roundRect(h, l, v, T, g || y) : t.context.rect(h, l, v, T), e && t.context.fill(e), s && t.context.stroke(s);
      break;
    case "ellipse":
      _ = nt(i, "cx", 0), p = nt(i, "cy", 0), g = nt(i, "rx", 0), y = nt(i, "ry", 0), t.context.beginPath(), t.context.ellipse(_, p, g, y), e && t.context.fill(e), s && t.context.stroke(s);
      break;
    case "line":
      c = nt(i, "x1", 0), u = nt(i, "y1", 0), f = nt(i, "x2", 0), d = nt(i, "y2", 0), t.context.beginPath(), t.context.moveTo(c, u), t.context.lineTo(f, d), s && t.context.stroke(s);
      break;
    case "polygon":
      b = i.getAttribute("points"), x = b.match(/\d+/g).map((S) => parseInt(S, 10)), t.context.poly(x, !0), e && t.context.fill(e), s && t.context.stroke(s);
      break;
    case "polyline":
      b = i.getAttribute("points"), x = b.match(/\d+/g).map((S) => parseInt(S, 10)), t.context.poly(x, !1), s && t.context.stroke(s);
      break;
    case "g":
    case "svg":
      break;
    default: {
      Q(`[SVG parser] <${i.nodeName}> elements unsupported`);
      break;
    }
  }
  a && (e = null);
  for (let S = 0; S < r.length; S++)
    Gl(r[S], t, e, s);
}
function t_(i) {
  return ft.isColorLike(i);
}
function ka(i) {
  return i instanceof _r;
}
function Ea(i) {
  return i instanceof Te;
}
function e_(i) {
  return i instanceof O;
}
function s_(i, t, e) {
  const s = ft.shared.setValue(t ?? 0);
  return i.color = s.toNumber(), i.alpha = s.alpha === 1 ? e.alpha : s.alpha, i.texture = O.WHITE, { ...e, ...i };
}
function i_(i, t, e) {
  return i.texture = t, { ...e, ...i };
}
function Ia(i, t, e) {
  return i.fill = t, i.color = 16777215, i.texture = t.texture, i.matrix = t.transform, { ...e, ...i };
}
function Ra(i, t, e) {
  return t.buildGradient(), i.fill = t, i.color = 16777215, i.texture = t.texture, i.matrix = t.transform, i.textureSpace = t.textureSpace, { ...e, ...i };
}
function r_(i, t) {
  const e = { ...t, ...i }, s = ft.shared.setValue(e.color);
  return e.alpha *= s.alpha, e.color = s.toNumber(), e;
}
function Ze(i, t) {
  if (i == null)
    return null;
  const e = {}, s = i;
  return t_(i) ? s_(e, i, t) : e_(i) ? i_(e, i, t) : ka(i) ? Ia(e, i, t) : Ea(i) ? Ra(e, i, t) : s.fill && ka(s.fill) ? Ia(s, s.fill, t) : s.fill && Ea(s.fill) ? Ra(s, s.fill, t) : r_(s, t);
}
function Ji(i, t) {
  const { width: e, alignment: s, miterLimit: r, cap: n, join: o, pixelLine: a, ...h } = t, l = Ze(i, h);
  return l ? {
    width: e,
    alignment: s,
    miterLimit: r,
    cap: n,
    join: o,
    pixelLine: a,
    ...l
  } : null;
}
const n_ = new Tt(), Ba = new z(), no = class de extends Pt {
  constructor() {
    super(...arguments), this.uid = ot("graphicsContext"), this.dirty = !0, this.batchMode = "auto", this.instructions = [], this._activePath = new Se(), this._transform = new z(), this._fillStyle = { ...de.defaultFillStyle }, this._strokeStyle = { ...de.defaultStrokeStyle }, this._stateStack = [], this._tick = 0, this._bounds = new ae(), this._boundsDirty = !0;
  }
  /**
   * Creates a new GraphicsContext object that is a clone of this instance, copying all properties,
   * including the current drawing state, transformations, styles, and instructions.
   * @returns A new GraphicsContext instance with the same properties and state as this one.
   */
  clone() {
    const t = new de();
    return t.batchMode = this.batchMode, t.instructions = this.instructions.slice(), t._activePath = this._activePath.clone(), t._transform = this._transform.clone(), t._fillStyle = { ...this._fillStyle }, t._strokeStyle = { ...this._strokeStyle }, t._stateStack = this._stateStack.slice(), t._bounds = this._bounds.clone(), t._boundsDirty = !0, t;
  }
  /**
   * The current fill style of the graphics context. This can be a color, gradient, pattern, or a more complex style defined by a FillStyle object.
   */
  get fillStyle() {
    return this._fillStyle;
  }
  set fillStyle(t) {
    this._fillStyle = Ze(t, de.defaultFillStyle);
  }
  /**
   * The current stroke style of the graphics context. Similar to fill styles, stroke styles can encompass colors, gradients, patterns, or more detailed configurations via a StrokeStyle object.
   */
  get strokeStyle() {
    return this._strokeStyle;
  }
  set strokeStyle(t) {
    this._strokeStyle = Ji(t, de.defaultStrokeStyle);
  }
  /**
   * Sets the current fill style of the graphics context. The fill style can be a color, gradient,
   * pattern, or a more complex style defined by a FillStyle object.
   * @param style - The fill style to apply. This can be a simple color, a gradient or pattern object,
   *                or a FillStyle or ConvertedFillStyle object.
   * @returns The instance of the current GraphicsContext for method chaining.
   */
  setFillStyle(t) {
    return this._fillStyle = Ze(t, de.defaultFillStyle), this;
  }
  /**
   * Sets the current stroke style of the graphics context. Similar to fill styles, stroke styles can
   * encompass colors, gradients, patterns, or more detailed configurations via a StrokeStyle object.
   * @param style - The stroke style to apply. Can be defined as a color, a gradient or pattern,
   *                or a StrokeStyle or ConvertedStrokeStyle object.
   * @returns The instance of the current GraphicsContext for method chaining.
   */
  setStrokeStyle(t) {
    return this._strokeStyle = Ze(t, de.defaultStrokeStyle), this;
  }
  texture(t, e, s, r, n, o) {
    return this.instructions.push({
      action: "texture",
      data: {
        image: t,
        dx: s || 0,
        dy: r || 0,
        dw: n || t.frame.width,
        dh: o || t.frame.height,
        transform: this._transform.clone(),
        alpha: this._fillStyle.alpha,
        style: e ? ft.shared.setValue(e).toNumber() : 16777215
      }
    }), this.onUpdate(), this;
  }
  /**
   * Resets the current path. Any previous path and its commands are discarded and a new path is
   * started. This is typically called before beginning a new shape or series of drawing commands.
   * @returns The instance of the current GraphicsContext for method chaining.
   */
  beginPath() {
    return this._activePath = new Se(), this;
  }
  fill(t, e) {
    let s;
    const r = this.instructions[this.instructions.length - 1];
    return this._tick === 0 && r?.action === "stroke" ? s = r.data.path : s = this._activePath.clone(), s ? (t != null && (e !== void 0 && typeof t == "number" && (W(Z, "GraphicsContext.fill(color, alpha) is deprecated, use GraphicsContext.fill({ color, alpha }) instead"), t = { color: t, alpha: e }), this._fillStyle = Ze(t, de.defaultFillStyle)), this.instructions.push({
      action: "fill",
      // TODO copy fill style!
      data: { style: this.fillStyle, path: s }
    }), this.onUpdate(), this._initNextPathLocation(), this._tick = 0, this) : this;
  }
  _initNextPathLocation() {
    const { x: t, y: e } = this._activePath.getLastPoint(Tt.shared);
    this._activePath.clear(), this._activePath.moveTo(t, e);
  }
  /**
   * Strokes the current path with the current stroke style. This method can take an optional
   * FillInput parameter to define the stroke's appearance, including its color, width, and other properties.
   * @param style - (Optional) The stroke style to apply. Can be defined as a simple color or a more complex style object. If omitted, uses the current stroke style.
   * @returns The instance of the current GraphicsContext for method chaining.
   */
  stroke(t) {
    let e;
    const s = this.instructions[this.instructions.length - 1];
    return this._tick === 0 && s?.action === "fill" ? e = s.data.path : e = this._activePath.clone(), e ? (t != null && (this._strokeStyle = Ji(t, de.defaultStrokeStyle)), this.instructions.push({
      action: "stroke",
      // TODO copy fill style!
      data: { style: this.strokeStyle, path: e }
    }), this.onUpdate(), this._initNextPathLocation(), this._tick = 0, this) : this;
  }
  /**
   * Applies a cutout to the last drawn shape. This is used to create holes or complex shapes by
   * subtracting a path from the previously drawn path. If a hole is not completely in a shape, it will
   * fail to cut correctly!
   * @returns The instance of the current GraphicsContext for method chaining.
   */
  cut() {
    for (let t = 0; t < 2; t++) {
      const e = this.instructions[this.instructions.length - 1 - t], s = this._activePath.clone();
      if (e && (e.action === "stroke" || e.action === "fill"))
        if (e.data.hole)
          e.data.hole.addPath(s);
        else {
          e.data.hole = s;
          break;
        }
    }
    return this._initNextPathLocation(), this;
  }
  /**
   * Adds an arc to the current path, which is centered at (x, y) with the specified radius,
   * starting and ending angles, and direction.
   * @param x - The x-coordinate of the arc's center.
   * @param y - The y-coordinate of the arc's center.
   * @param radius - The arc's radius.
   * @param startAngle - The starting angle, in radians.
   * @param endAngle - The ending angle, in radians.
   * @param counterclockwise - (Optional) Specifies whether the arc is drawn counterclockwise (true) or clockwise (false). Defaults to false.
   * @returns The instance of the current GraphicsContext for method chaining.
   */
  arc(t, e, s, r, n, o) {
    this._tick++;
    const a = this._transform;
    return this._activePath.arc(
      a.a * t + a.c * e + a.tx,
      a.b * t + a.d * e + a.ty,
      s,
      r,
      n,
      o
    ), this;
  }
  /**
   * Adds an arc to the current path with the given control points and radius, connected to the previous point
   * by a straight line if necessary.
   * @param x1 - The x-coordinate of the first control point.
   * @param y1 - The y-coordinate of the first control point.
   * @param x2 - The x-coordinate of the second control point.
   * @param y2 - The y-coordinate of the second control point.
   * @param radius - The arc's radius.
   * @returns The instance of the current GraphicsContext for method chaining.
   */
  arcTo(t, e, s, r, n) {
    this._tick++;
    const o = this._transform;
    return this._activePath.arcTo(
      o.a * t + o.c * e + o.tx,
      o.b * t + o.d * e + o.ty,
      o.a * s + o.c * r + o.tx,
      o.b * s + o.d * r + o.ty,
      n
    ), this;
  }
  /**
   * Adds an SVG-style arc to the path, allowing for elliptical arcs based on the SVG spec.
   * @param rx - The x-radius of the ellipse.
   * @param ry - The y-radius of the ellipse.
   * @param xAxisRotation - The rotation of the ellipse's x-axis relative
   * to the x-axis of the coordinate system, in degrees.
   * @param largeArcFlag - Determines if the arc should be greater than or less than 180 degrees.
   * @param sweepFlag - Determines if the arc should be swept in a positive angle direction.
   * @param x - The x-coordinate of the arc's end point.
   * @param y - The y-coordinate of the arc's end point.
   * @returns The instance of the current object for chaining.
   */
  arcToSvg(t, e, s, r, n, o, a) {
    this._tick++;
    const h = this._transform;
    return this._activePath.arcToSvg(
      t,
      e,
      s,
      // should we rotate this with transform??
      r,
      n,
      h.a * o + h.c * a + h.tx,
      h.b * o + h.d * a + h.ty
    ), this;
  }
  /**
   * Adds a cubic Bezier curve to the path.
   * It requires three points: the first two are control points and the third one is the end point.
   * The starting point is the last point in the current path.
   * @param cp1x - The x-coordinate of the first control point.
   * @param cp1y - The y-coordinate of the first control point.
   * @param cp2x - The x-coordinate of the second control point.
   * @param cp2y - The y-coordinate of the second control point.
   * @param x - The x-coordinate of the end point.
   * @param y - The y-coordinate of the end point.
   * @param smoothness - Optional parameter to adjust the smoothness of the curve.
   * @returns The instance of the current object for chaining.
   */
  bezierCurveTo(t, e, s, r, n, o, a) {
    this._tick++;
    const h = this._transform;
    return this._activePath.bezierCurveTo(
      h.a * t + h.c * e + h.tx,
      h.b * t + h.d * e + h.ty,
      h.a * s + h.c * r + h.tx,
      h.b * s + h.d * r + h.ty,
      h.a * n + h.c * o + h.tx,
      h.b * n + h.d * o + h.ty,
      a
    ), this;
  }
  /**
   * Closes the current path by drawing a straight line back to the start.
   * If the shape is already closed or there are no points in the path, this method does nothing.
   * @returns The instance of the current object for chaining.
   */
  closePath() {
    return this._tick++, this._activePath?.closePath(), this;
  }
  /**
   * Draws an ellipse at the specified location and with the given x and y radii.
   * An optional transformation can be applied, allowing for rotation, scaling, and translation.
   * @param x - The x-coordinate of the center of the ellipse.
   * @param y - The y-coordinate of the center of the ellipse.
   * @param radiusX - The horizontal radius of the ellipse.
   * @param radiusY - The vertical radius of the ellipse.
   * @returns The instance of the current object for chaining.
   */
  ellipse(t, e, s, r) {
    return this._tick++, this._activePath.ellipse(t, e, s, r, this._transform.clone()), this;
  }
  /**
   * Draws a circle shape. This method adds a new circle path to the current drawing.
   * @param x - The x-coordinate of the center of the circle.
   * @param y - The y-coordinate of the center of the circle.
   * @param radius - The radius of the circle.
   * @returns The instance of the current object for chaining.
   */
  circle(t, e, s) {
    return this._tick++, this._activePath.circle(t, e, s, this._transform.clone()), this;
  }
  /**
   * Adds another `GraphicsPath` to this path, optionally applying a transformation.
   * @param path - The `GraphicsPath` to add.
   * @returns The instance of the current object for chaining.
   */
  path(t) {
    return this._tick++, this._activePath.addPath(t, this._transform.clone()), this;
  }
  /**
   * Connects the current point to a new point with a straight line. This method updates the current path.
   * @param x - The x-coordinate of the new point to connect to.
   * @param y - The y-coordinate of the new point to connect to.
   * @returns The instance of the current object for chaining.
   */
  lineTo(t, e) {
    this._tick++;
    const s = this._transform;
    return this._activePath.lineTo(
      s.a * t + s.c * e + s.tx,
      s.b * t + s.d * e + s.ty
    ), this;
  }
  /**
   * Sets the starting point for a new sub-path. Any subsequent drawing commands are considered part of this path.
   * @param x - The x-coordinate for the starting point.
   * @param y - The y-coordinate for the starting point.
   * @returns The instance of the current object for chaining.
   */
  moveTo(t, e) {
    this._tick++;
    const s = this._transform, r = this._activePath.instructions, n = s.a * t + s.c * e + s.tx, o = s.b * t + s.d * e + s.ty;
    return r.length === 1 && r[0].action === "moveTo" ? (r[0].data[0] = n, r[0].data[1] = o, this) : (this._activePath.moveTo(
      n,
      o
    ), this);
  }
  /**
   * Adds a quadratic curve to the path. It requires two points: the control point and the end point.
   * The starting point is the last point in the current path.
   * @param cpx - The x-coordinate of the control point.
   * @param cpy - The y-coordinate of the control point.
   * @param x - The x-coordinate of the end point.
   * @param y - The y-coordinate of the end point.
   * @param smoothness - Optional parameter to adjust the smoothness of the curve.
   * @returns The instance of the current object for chaining.
   */
  quadraticCurveTo(t, e, s, r, n) {
    this._tick++;
    const o = this._transform;
    return this._activePath.quadraticCurveTo(
      o.a * t + o.c * e + o.tx,
      o.b * t + o.d * e + o.ty,
      o.a * s + o.c * r + o.tx,
      o.b * s + o.d * r + o.ty,
      n
    ), this;
  }
  /**
   * Draws a rectangle shape. This method adds a new rectangle path to the current drawing.
   * @param x - The x-coordinate of the top-left corner of the rectangle.
   * @param y - The y-coordinate of the top-left corner of the rectangle.
   * @param w - The width of the rectangle.
   * @param h - The height of the rectangle.
   * @returns The instance of the current object for chaining.
   */
  rect(t, e, s, r) {
    return this._tick++, this._activePath.rect(t, e, s, r, this._transform.clone()), this;
  }
  /**
   * Draws a rectangle with rounded corners.
   * The corner radius can be specified to determine how rounded the corners should be.
   * An optional transformation can be applied, which allows for rotation, scaling, and translation of the rectangle.
   * @param x - The x-coordinate of the top-left corner of the rectangle.
   * @param y - The y-coordinate of the top-left corner of the rectangle.
   * @param w - The width of the rectangle.
   * @param h - The height of the rectangle.
   * @param radius - The radius of the rectangle's corners. If not specified, corners will be sharp.
   * @returns The instance of the current object for chaining.
   */
  roundRect(t, e, s, r, n) {
    return this._tick++, this._activePath.roundRect(t, e, s, r, n, this._transform.clone()), this;
  }
  /**
   * Draws a polygon shape by specifying a sequence of points. This method allows for the creation of complex polygons,
   * which can be both open and closed. An optional transformation can be applied, enabling the polygon to be scaled,
   * rotated, or translated as needed.
   * @param points - An array of numbers, or an array of PointData objects eg [{x,y}, {x,y}, {x,y}]
   * representing the x and y coordinates, of the polygon's vertices, in sequence.
   * @param close - A boolean indicating whether to close the polygon path. True by default.
   */
  poly(t, e) {
    return this._tick++, this._activePath.poly(t, e, this._transform.clone()), this;
  }
  /**
   * Draws a regular polygon with a specified number of sides. All sides and angles are equal.
   * @param x - The x-coordinate of the center of the polygon.
   * @param y - The y-coordinate of the center of the polygon.
   * @param radius - The radius of the circumscribed circle of the polygon.
   * @param sides - The number of sides of the polygon. Must be 3 or more.
   * @param rotation - The rotation angle of the polygon, in radians. Zero by default.
   * @param transform - An optional `Matrix` object to apply a transformation to the polygon.
   * @returns The instance of the current object for chaining.
   */
  regularPoly(t, e, s, r, n = 0, o) {
    return this._tick++, this._activePath.regularPoly(t, e, s, r, n, o), this;
  }
  /**
   * Draws a polygon with rounded corners.
   * Similar to `regularPoly` but with the ability to round the corners of the polygon.
   * @param x - The x-coordinate of the center of the polygon.
   * @param y - The y-coordinate of the center of the polygon.
   * @param radius - The radius of the circumscribed circle of the polygon.
   * @param sides - The number of sides of the polygon. Must be 3 or more.
   * @param corner - The radius of the rounding of the corners.
   * @param rotation - The rotation angle of the polygon, in radians. Zero by default.
   * @returns The instance of the current object for chaining.
   */
  roundPoly(t, e, s, r, n, o) {
    return this._tick++, this._activePath.roundPoly(t, e, s, r, n, o), this;
  }
  /**
   * Draws a shape with rounded corners. This function supports custom radius for each corner of the shape.
   * Optionally, corners can be rounded using a quadratic curve instead of an arc, providing a different aesthetic.
   * @param points - An array of `RoundedPoint` representing the corners of the shape to draw.
   * A minimum of 3 points is required.
   * @param radius - The default radius for the corners.
   * This radius is applied to all corners unless overridden in `points`.
   * @param useQuadratic - If set to true, rounded corners are drawn using a quadraticCurve
   *  method instead of an arc method. Defaults to false.
   * @param smoothness - Specifies the smoothness of the curve when `useQuadratic` is true.
   * Higher values make the curve smoother.
   * @returns The instance of the current object for chaining.
   */
  roundShape(t, e, s, r) {
    return this._tick++, this._activePath.roundShape(t, e, s, r), this;
  }
  /**
   * Draw Rectangle with fillet corners. This is much like rounded rectangle
   * however it support negative numbers as well for the corner radius.
   * @param x - Upper left corner of rect
   * @param y - Upper right corner of rect
   * @param width - Width of rect
   * @param height - Height of rect
   * @param fillet - accept negative or positive values
   */
  filletRect(t, e, s, r, n) {
    return this._tick++, this._activePath.filletRect(t, e, s, r, n), this;
  }
  /**
   * Draw Rectangle with chamfer corners. These are angled corners.
   * @param x - Upper left corner of rect
   * @param y - Upper right corner of rect
   * @param width - Width of rect
   * @param height - Height of rect
   * @param chamfer - non-zero real number, size of corner cutout
   * @param transform
   */
  chamferRect(t, e, s, r, n, o) {
    return this._tick++, this._activePath.chamferRect(t, e, s, r, n, o), this;
  }
  /**
   * Draws a star shape centered at a specified location. This method allows for the creation
   *  of stars with a variable number of points, outer radius, optional inner radius, and rotation.
   * The star is drawn as a closed polygon with alternating outer and inner vertices to create the star's points.
   * An optional transformation can be applied to scale, rotate, or translate the star as needed.
   * @param x - The x-coordinate of the center of the star.
   * @param y - The y-coordinate of the center of the star.
   * @param points - The number of points of the star.
   * @param radius - The outer radius of the star (distance from the center to the outer points).
   * @param innerRadius - Optional. The inner radius of the star
   * (distance from the center to the inner points between the outer points).
   * If not provided, defaults to half of the `radius`.
   * @param rotation - Optional. The rotation of the star in radians, where 0 is aligned with the y-axis.
   * Defaults to 0, meaning one point is directly upward.
   * @returns The instance of the current object for chaining further drawing commands.
   */
  star(t, e, s, r, n = 0, o = 0) {
    return this._tick++, this._activePath.star(t, e, s, r, n, o, this._transform.clone()), this;
  }
  /**
   * Parses and renders an SVG string into the graphics context. This allows for complex shapes and paths
   * defined in SVG format to be drawn within the graphics context.
   * @param svg - The SVG string to be parsed and rendered.
   */
  svg(t) {
    return this._tick++, Jp(t, this), this;
  }
  /**
   * Restores the most recently saved graphics state by popping the top of the graphics state stack.
   * This includes transformations, fill styles, and stroke styles.
   */
  restore() {
    const t = this._stateStack.pop();
    return t && (this._transform = t.transform, this._fillStyle = t.fillStyle, this._strokeStyle = t.strokeStyle), this;
  }
  /** Saves the current graphics state, including transformations, fill styles, and stroke styles, onto a stack. */
  save() {
    return this._stateStack.push({
      transform: this._transform.clone(),
      fillStyle: { ...this._fillStyle },
      strokeStyle: { ...this._strokeStyle }
    }), this;
  }
  /**
   * Returns the current transformation matrix of the graphics context.
   * @returns The current transformation matrix.
   */
  getTransform() {
    return this._transform;
  }
  /**
   * Resets the current transformation matrix to the identity matrix, effectively removing any transformations (rotation, scaling, translation) previously applied.
   * @returns The instance of the current GraphicsContext for method chaining.
   */
  resetTransform() {
    return this._transform.identity(), this;
  }
  /**
   * Applies a rotation transformation to the graphics context around the current origin.
   * @param angle - The angle of rotation in radians.
   * @returns The instance of the current GraphicsContext for method chaining.
   */
  rotate(t) {
    return this._transform.rotate(t), this;
  }
  /**
   * Applies a scaling transformation to the graphics context, scaling drawings by x horizontally and by y vertically.
   * @param x - The scale factor in the horizontal direction.
   * @param y - (Optional) The scale factor in the vertical direction. If not specified, the x value is used for both directions.
   * @returns The instance of the current GraphicsContext for method chaining.
   */
  scale(t, e = t) {
    return this._transform.scale(t, e), this;
  }
  setTransform(t, e, s, r, n, o) {
    return t instanceof z ? (this._transform.set(t.a, t.b, t.c, t.d, t.tx, t.ty), this) : (this._transform.set(t, e, s, r, n, o), this);
  }
  transform(t, e, s, r, n, o) {
    return t instanceof z ? (this._transform.append(t), this) : (Ba.set(t, e, s, r, n, o), this._transform.append(Ba), this);
  }
  /**
   * Applies a translation transformation to the graphics context, moving the origin by the specified amounts.
   * @param x - The amount to translate in the horizontal direction.
   * @param y - (Optional) The amount to translate in the vertical direction. If not specified, the x value is used for both directions.
   * @returns The instance of the current GraphicsContext for method chaining.
   */
  translate(t, e = t) {
    return this._transform.translate(t, e), this;
  }
  /**
   * Clears all drawing commands from the graphics context, effectively resetting it. This includes clearing the path,
   * and optionally resetting transformations to the identity matrix.
   * @returns The instance of the current GraphicsContext for method chaining.
   */
  clear() {
    return this._activePath.clear(), this.instructions.length = 0, this.resetTransform(), this.onUpdate(), this;
  }
  onUpdate() {
    this._boundsDirty = !0, !this.dirty && (this.emit("update", this, 16), this.dirty = !0);
  }
  /** The bounds of the graphic shape. */
  get bounds() {
    if (!this._boundsDirty)
      return this._bounds;
    this._boundsDirty = !1;
    const t = this._bounds;
    t.clear();
    for (let e = 0; e < this.instructions.length; e++) {
      const s = this.instructions[e], r = s.action;
      if (r === "fill") {
        const n = s.data;
        t.addBounds(n.path.bounds);
      } else if (r === "texture") {
        const n = s.data;
        t.addFrame(n.dx, n.dy, n.dx + n.dw, n.dy + n.dh, n.transform);
      }
      if (r === "stroke") {
        const n = s.data, o = n.style.alignment, a = n.style.width * (1 - o), h = n.path.bounds;
        t.addFrame(
          h.minX - a,
          h.minY - a,
          h.maxX + a,
          h.maxY + a
        );
      }
    }
    return t;
  }
  /**
   * Check to see if a point is contained within this geometry.
   * @param point - Point to check if it's contained.
   * @returns {boolean} `true` if the point is contained within geometry.
   */
  containsPoint(t) {
    if (!this.bounds.containsPoint(t.x, t.y))
      return !1;
    const e = this.instructions;
    let s = !1;
    for (let r = 0; r < e.length; r++) {
      const n = e[r], o = n.data, a = o.path;
      if (!n.action || !a)
        continue;
      const h = o.style, l = a.shapePath.shapePrimitives;
      for (let c = 0; c < l.length; c++) {
        const u = l[c].shape;
        if (!h || !u)
          continue;
        const f = l[c].transform, d = f ? f.applyInverse(t, n_) : t;
        if (n.action === "fill")
          s = u.contains(d.x, d.y);
        else {
          const p = h;
          s = u.strokeContains(d.x, d.y, p.width, p.alignment);
        }
        const _ = o.hole;
        if (_) {
          const p = _.shapePath?.shapePrimitives;
          if (p)
            for (let m = 0; m < p.length; m++)
              p[m].shape.contains(d.x, d.y) && (s = !1);
        }
        if (s)
          return !0;
      }
    }
    return s;
  }
  /**
   * Destroys the GraphicsData object.
   * @param options - Options parameter. A boolean will act as if all options
   *  have been set to that value
   * @example
   * context.destroy();
   * context.destroy(true);
   * context.destroy({ texture: true, textureSource: true });
   */
  destroy(t = !1) {
    if (this._stateStack.length = 0, this._transform = null, this.emit("destroy", this), this.removeAllListeners(), typeof t == "boolean" ? t : t?.texture) {
      const s = typeof t == "boolean" ? t : t?.textureSource;
      this._fillStyle.texture && (this._fillStyle.fill && "uid" in this._fillStyle.fill ? this._fillStyle.fill.destroy() : this._fillStyle.texture.destroy(s)), this._strokeStyle.texture && (this._strokeStyle.fill && "uid" in this._strokeStyle.fill ? this._strokeStyle.fill.destroy() : this._strokeStyle.texture.destroy(s));
    }
    this._fillStyle = null, this._strokeStyle = null, this.instructions = null, this._activePath = null, this._bounds = null, this._stateStack = null, this.customShader = null, this._transform = null;
  }
};
no.defaultFillStyle = {
  /** The color to use for the fill. */
  color: 16777215,
  /** The alpha value to use for the fill. */
  alpha: 1,
  /** The texture to use for the fill. */
  texture: O.WHITE,
  /** The matrix to apply. */
  matrix: null,
  /** The fill pattern to use. */
  fill: null,
  /** Whether coordinates are 'global' or 'local' */
  textureSpace: "local"
};
no.defaultStrokeStyle = {
  /** The width of the stroke. */
  width: 1,
  /** The color to use for the stroke. */
  color: 16777215,
  /** The alpha value to use for the stroke. */
  alpha: 1,
  /** The alignment of the stroke. */
  alignment: 0.5,
  /** The miter limit to use. */
  miterLimit: 10,
  /** The line cap style to use. */
  cap: "butt",
  /** The line join style to use. */
  join: "miter",
  /** The texture to use for the fill. */
  texture: O.WHITE,
  /** The matrix to apply. */
  matrix: null,
  /** The fill pattern to use. */
  fill: null,
  /** Whether coordinates are 'global' or 'local' */
  textureSpace: "local",
  /** If the stroke is a pixel line. */
  pixelLine: !1
};
let qe = no;
const oo = class ds extends Pt {
  constructor(t = {}) {
    super(), this.uid = ot("textStyle"), this._tick = 0, o_(t);
    const e = { ...ds.defaultTextStyle, ...t };
    for (const s in e) {
      const r = s;
      this[r] = e[s];
    }
    this.update(), this._tick = 0;
  }
  /**
   * Alignment for multiline text, does not affect single line text.
   * @type {'left'|'center'|'right'|'justify'}
   */
  get align() {
    return this._align;
  }
  set align(t) {
    this._align !== t && (this._align = t, this.update());
  }
  /** Indicates if lines can be wrapped within words, it needs wordWrap to be set to true. */
  get breakWords() {
    return this._breakWords;
  }
  set breakWords(t) {
    this._breakWords !== t && (this._breakWords = t, this.update());
  }
  /** Set a drop shadow for the text. */
  get dropShadow() {
    return this._dropShadow;
  }
  set dropShadow(t) {
    this._dropShadow !== t && (t !== null && typeof t == "object" ? this._dropShadow = this._createProxy({ ...ds.defaultDropShadow, ...t }) : this._dropShadow = t ? this._createProxy({ ...ds.defaultDropShadow }) : null, this.update());
  }
  /** The font family, can be a single font name, or a list of names where the first is the preferred font. */
  get fontFamily() {
    return this._fontFamily;
  }
  set fontFamily(t) {
    this._fontFamily !== t && (this._fontFamily = t, this.update());
  }
  /** The font size (as a number it converts to px, but as a string, equivalents are '26px','20pt','160%' or '1.6em') */
  get fontSize() {
    return this._fontSize;
  }
  set fontSize(t) {
    this._fontSize !== t && (typeof t == "string" ? this._fontSize = parseInt(t, 10) : this._fontSize = t, this.update());
  }
  /**
   * The font style.
   * @type {'normal'|'italic'|'oblique'}
   */
  get fontStyle() {
    return this._fontStyle;
  }
  set fontStyle(t) {
    this._fontStyle !== t && (this._fontStyle = t.toLowerCase(), this.update());
  }
  /**
   * The font variant.
   * @type {'normal'|'small-caps'}
   */
  get fontVariant() {
    return this._fontVariant;
  }
  set fontVariant(t) {
    this._fontVariant !== t && (this._fontVariant = t, this.update());
  }
  /**
   * The font weight.
   * @type {'normal'|'bold'|'bolder'|'lighter'|'100'|'200'|'300'|'400'|'500'|'600'|'700'|'800'|'900'}
   */
  get fontWeight() {
    return this._fontWeight;
  }
  set fontWeight(t) {
    this._fontWeight !== t && (this._fontWeight = t, this.update());
  }
  /** The space between lines. */
  get leading() {
    return this._leading;
  }
  set leading(t) {
    this._leading !== t && (this._leading = t, this.update());
  }
  /** The amount of spacing between letters, default is 0. */
  get letterSpacing() {
    return this._letterSpacing;
  }
  set letterSpacing(t) {
    this._letterSpacing !== t && (this._letterSpacing = t, this.update());
  }
  /** The line height, a number that represents the vertical space that a letter uses. */
  get lineHeight() {
    return this._lineHeight;
  }
  set lineHeight(t) {
    this._lineHeight !== t && (this._lineHeight = t, this.update());
  }
  /**
   * Occasionally some fonts are cropped. Adding some padding will prevent this from happening
   * by adding padding to all sides of the text.
   * > [!NOTE] This will NOT affect the positioning or bounds of the text.
   */
  get padding() {
    return this._padding;
  }
  set padding(t) {
    this._padding !== t && (this._padding = t, this.update());
  }
  /**
   * An optional filter or array of filters to apply to the text, allowing for advanced visual effects.
   * These filters will be applied to the text as it is created, resulting in faster rendering for static text
   * compared to applying the filter directly to the text object (which would be applied at run time).
   * @default null
   */
  get filters() {
    return this._filters;
  }
  set filters(t) {
    this._filters !== t && (this._filters = Object.freeze(t), this.update());
  }
  /**
   * Trim transparent borders from the text texture.
   * > [!IMPORTANT] PERFORMANCE WARNING:
   * > This is a costly operation as it requires scanning pixel alpha values.
   * > Avoid using `trim: true` for dynamic text, as it could significantly impact performance.
   */
  get trim() {
    return this._trim;
  }
  set trim(t) {
    this._trim !== t && (this._trim = t, this.update());
  }
  /**
   * The baseline of the text that is rendered.
   * @type {'alphabetic'|'top'|'hanging'|'middle'|'ideographic'|'bottom'}
   */
  get textBaseline() {
    return this._textBaseline;
  }
  set textBaseline(t) {
    this._textBaseline !== t && (this._textBaseline = t, this.update());
  }
  /**
   * How newlines and spaces should be handled.
   * Default is 'pre' (preserve, preserve).
   *
   *  value       | New lines     |   Spaces
   *  ---         | ---           |   ---
   * 'normal'     | Collapse      |   Collapse
   * 'pre'        | Preserve      |   Preserve
   * 'pre-line'   | Preserve      |   Collapse
   * @type {'normal'|'pre'|'pre-line'}
   */
  get whiteSpace() {
    return this._whiteSpace;
  }
  set whiteSpace(t) {
    this._whiteSpace !== t && (this._whiteSpace = t, this.update());
  }
  /** Indicates if word wrap should be used. */
  get wordWrap() {
    return this._wordWrap;
  }
  set wordWrap(t) {
    this._wordWrap !== t && (this._wordWrap = t, this.update());
  }
  /** The width at which text will wrap, it needs wordWrap to be set to true. */
  get wordWrapWidth() {
    return this._wordWrapWidth;
  }
  set wordWrapWidth(t) {
    this._wordWrapWidth !== t && (this._wordWrapWidth = t, this.update());
  }
  /**
   * The fill style that will be used to color the text.
   * This can be:
   * - A color string like 'red', '#00FF00', or 'rgba(255,0,0,0.5)'
   * - A hex number like 0xff0000 for red
   * - A FillStyle object with properties like { color: 0xff0000, alpha: 0.5 }
   * - A FillGradient for gradient fills
   * - A FillPattern for pattern/texture fills
   *
   * When using a FillGradient, vertical gradients (angle of 90 degrees) are applied per line of text,
   * while gradients at any other angle are spread across the entire text body as a whole.
   * @example
   * // Vertical gradient applied per line
   * const verticalGradient = new FillGradient(0, 0, 0, 1)
   *     .addColorStop(0, 0xff0000)
   *     .addColorStop(1, 0x0000ff);
   *
   * const text = new Text({
   *     text: 'Line 1\nLine 2',
   *     style: { fill: verticalGradient }
   * });
   *
   * To manage the gradient in a global scope, set the textureSpace property of the FillGradient to 'global'.
   * @type {string|number|FillStyle|FillGradient|FillPattern}
   */
  get fill() {
    return this._originalFill;
  }
  set fill(t) {
    t !== this._originalFill && (this._originalFill = t, this._isFillStyle(t) && (this._originalFill = this._createProxy({ ...qe.defaultFillStyle, ...t }, () => {
      this._fill = Ze(
        { ...this._originalFill },
        qe.defaultFillStyle
      );
    })), this._fill = Ze(
      t === 0 ? "black" : t,
      qe.defaultFillStyle
    ), this.update());
  }
  /** A fillstyle that will be used on the text stroke, e.g., 'blue', '#FCFF00'. */
  get stroke() {
    return this._originalStroke;
  }
  set stroke(t) {
    t !== this._originalStroke && (this._originalStroke = t, this._isFillStyle(t) && (this._originalStroke = this._createProxy({ ...qe.defaultStrokeStyle, ...t }, () => {
      this._stroke = Ji(
        { ...this._originalStroke },
        qe.defaultStrokeStyle
      );
    })), this._stroke = Ji(t, qe.defaultStrokeStyle), this.update());
  }
  update() {
    this._tick++, this.emit("update", this);
  }
  /** Resets all properties to the default values */
  reset() {
    const t = ds.defaultTextStyle;
    for (const e in t)
      this[e] = t[e];
  }
  /**
   * Returns a unique key for this instance.
   * This key is used for caching.
   * @returns {string} Unique key for the instance
   */
  get styleKey() {
    return `${this.uid}-${this._tick}`;
  }
  /**
   * Creates a new TextStyle object with the same values as this one.
   * @returns New cloned TextStyle object
   */
  clone() {
    return new ds({
      align: this.align,
      breakWords: this.breakWords,
      dropShadow: this._dropShadow ? { ...this._dropShadow } : null,
      fill: this._fill,
      fontFamily: this.fontFamily,
      fontSize: this.fontSize,
      fontStyle: this.fontStyle,
      fontVariant: this.fontVariant,
      fontWeight: this.fontWeight,
      leading: this.leading,
      letterSpacing: this.letterSpacing,
      lineHeight: this.lineHeight,
      padding: this.padding,
      stroke: this._stroke,
      textBaseline: this.textBaseline,
      whiteSpace: this.whiteSpace,
      wordWrap: this.wordWrap,
      wordWrapWidth: this.wordWrapWidth,
      filters: this._filters ? [...this._filters] : void 0
    });
  }
  /**
   * Returns the final padding for the text style, taking into account any filters applied.
   * Used internally for correct measurements
   * @internal
   * @returns {number} The final padding for the text style.
   */
  _getFinalPadding() {
    let t = 0;
    if (this._filters)
      for (let e = 0; e < this._filters.length; e++)
        t += this._filters[e].padding;
    return Math.max(this._padding, t);
  }
  /**
   * Destroys this text style.
   * @param options - Options parameter. A boolean will act as if all options
   *  have been set to that value
   * @example
   * // Destroy the text style and its textures
   * textStyle.destroy({ texture: true, textureSource: true });
   * textStyle.destroy(true);
   */
  destroy(t = !1) {
    if (this.removeAllListeners(), typeof t == "boolean" ? t : t?.texture) {
      const s = typeof t == "boolean" ? t : t?.textureSource;
      this._fill?.texture && this._fill.texture.destroy(s), this._originalFill?.texture && this._originalFill.texture.destroy(s), this._stroke?.texture && this._stroke.texture.destroy(s), this._originalStroke?.texture && this._originalStroke.texture.destroy(s);
    }
    this._fill = null, this._stroke = null, this.dropShadow = null, this._originalStroke = null, this._originalFill = null;
  }
  _createProxy(t, e) {
    return new Proxy(t, {
      set: (s, r, n) => (s[r] === n || (s[r] = n, e?.(r, n), this.update()), !0)
    });
  }
  _isFillStyle(t) {
    return (t ?? null) !== null && !(ft.isColorLike(t) || t instanceof Te || t instanceof _r);
  }
};
oo.defaultDropShadow = {
  alpha: 1,
  angle: Math.PI / 6,
  blur: 0,
  color: "black",
  distance: 5
};
oo.defaultTextStyle = {
  align: "left",
  breakWords: !1,
  dropShadow: null,
  fill: "black",
  fontFamily: "Arial",
  fontSize: 26,
  fontStyle: "normal",
  fontVariant: "normal",
  fontWeight: "normal",
  leading: 0,
  letterSpacing: 0,
  lineHeight: 0,
  padding: 0,
  stroke: null,
  textBaseline: "alphabetic",
  trim: !1,
  whiteSpace: "pre",
  wordWrap: !1,
  wordWrapWidth: 100
};
let ui = oo;
function o_(i) {
  const t = i;
  if (typeof t.dropShadow == "boolean" && t.dropShadow) {
    const e = ui.defaultDropShadow;
    i.dropShadow = {
      alpha: t.dropShadowAlpha ?? e.alpha,
      angle: t.dropShadowAngle ?? e.angle,
      blur: t.dropShadowBlur ?? e.blur,
      color: t.dropShadowColor ?? e.color,
      distance: t.dropShadowDistance ?? e.distance
    };
  }
  if (t.strokeThickness !== void 0) {
    W(Z, "strokeThickness is now a part of stroke");
    const e = t.stroke;
    let s = {};
    if (ft.isColorLike(e))
      s.color = e;
    else if (e instanceof Te || e instanceof _r)
      s.fill = e;
    else if (Object.hasOwnProperty.call(e, "color") || Object.hasOwnProperty.call(e, "fill"))
      s = e;
    else
      throw new Error("Invalid stroke value.");
    i.stroke = {
      ...s,
      width: t.strokeThickness
    };
  }
  if (Array.isArray(t.fillGradientStops)) {
    if (W(Z, "gradient fill is now a fill pattern: `new FillGradient(...)`"), !Array.isArray(t.fill) || t.fill.length === 0)
      throw new Error("Invalid fill value. Expected an array of colors for gradient fill.");
    t.fill.length !== t.fillGradientStops.length && Q("The number of fill colors must match the number of fill gradient stops.");
    const e = new Te({
      start: { x: 0, y: 0 },
      end: { x: 0, y: 1 },
      textureSpace: "local"
    }), s = t.fillGradientStops.slice(), r = t.fill.map((n) => ft.shared.setValue(n).toNumber());
    s.forEach((n, o) => {
      e.addColorStop(n, r[o]);
    }), i.fill = {
      fill: e
    };
  }
}
class a_ {
  constructor(t) {
    this._canvasPool = /* @__PURE__ */ Object.create(null), this.canvasOptions = t || {}, this.enableFullScreen = !1;
  }
  /**
   * Creates texture with params that were specified in pool constructor.
   * @param pixelWidth - Width of texture in pixels.
   * @param pixelHeight - Height of texture in pixels.
   */
  _createCanvasAndContext(t, e) {
    const s = q.get().createCanvas();
    s.width = t, s.height = e;
    const r = s.getContext("2d");
    return { canvas: s, context: r };
  }
  /**
   * Gets a Power-of-Two render texture or fullScreen texture
   * @param minWidth - The minimum width of the render texture.
   * @param minHeight - The minimum height of the render texture.
   * @param resolution - The resolution of the render texture.
   * @returns The new render texture.
   */
  getOptimalCanvasAndContext(t, e, s = 1) {
    t = Math.ceil(t * s - 1e-6), e = Math.ceil(e * s - 1e-6), t = Ss(t), e = Ss(e);
    const r = (t << 17) + (e << 1);
    this._canvasPool[r] || (this._canvasPool[r] = []);
    let n = this._canvasPool[r].pop();
    return n || (n = this._createCanvasAndContext(t, e)), n;
  }
  /**
   * Place a render texture back into the pool.
   * @param canvasAndContext
   */
  returnCanvasAndContext(t) {
    const e = t.canvas, { width: s, height: r } = e, n = (s << 17) + (r << 1);
    t.context.resetTransform(), t.context.clearRect(0, 0, s, r), this._canvasPool[n].push(t);
  }
  clear() {
    this._canvasPool = {};
  }
}
const di = new a_();
vi.register(di);
const Fa = 1e5;
function tr(i, t, e, s = 0) {
  if (i.texture === O.WHITE && !i.fill)
    return ft.shared.setValue(i.color).setAlpha(i.alpha ?? 1).toHexa();
  if (i.fill) {
    if (i.fill instanceof _r) {
      const r = i.fill, n = t.createPattern(r.texture.source.resource, "repeat"), o = r.transform.copyTo(z.shared);
      return o.scale(
        r.texture.frame.width,
        r.texture.frame.height
      ), n.setTransform(o), n;
    } else if (i.fill instanceof Te) {
      const r = i.fill, n = r.type === "linear", o = r.textureSpace === "local";
      let a = 1, h = 1;
      o && e && (a = e.width + s, h = e.height + s);
      let l, c = !1;
      if (n) {
        const { start: u, end: f } = r;
        l = t.createLinearGradient(
          u.x * a,
          u.y * h,
          f.x * a,
          f.y * h
        ), c = Math.abs(f.x - u.x) < Math.abs((f.y - u.y) * 0.1);
      } else {
        const { center: u, innerRadius: f, outerCenter: d, outerRadius: _ } = r;
        l = t.createRadialGradient(
          u.x * a,
          u.y * h,
          f * a,
          d.x * a,
          d.y * h,
          _ * a
        );
      }
      if (c && o && e) {
        const u = e.lineHeight / h;
        for (let f = 0; f < e.lines.length; f++) {
          const d = (f * e.lineHeight + s / 2) / h;
          r.colorStops.forEach((_) => {
            const p = d + _.offset * u;
            l.addColorStop(
              // fix to 5 decimal places to avoid floating point precision issues
              Math.floor(p * Fa) / Fa,
              ft.shared.setValue(_.color).toHex()
            );
          });
        }
      } else
        r.colorStops.forEach((u) => {
          l.addColorStop(u.offset, ft.shared.setValue(u.color).toHex());
        });
      return l;
    }
  } else {
    const r = t.createPattern(i.texture.source.resource, "repeat"), n = i.matrix.copyTo(z.shared);
    return n.scale(i.texture.frame.width, i.texture.frame.height), r.setTransform(n), r;
  }
  return Q("FillStyle not recognised", i), "red";
}
const Ul = class Wl extends bl {
  /**
   * @param options - The options for the dynamic bitmap font.
   */
  constructor(t) {
    super(), this.resolution = 1, this.pages = [], this._padding = 0, this._measureCache = /* @__PURE__ */ Object.create(null), this._currentChars = [], this._currentX = 0, this._currentY = 0, this._currentMaxCharHeight = 0, this._currentPageIndex = -1, this._skipKerning = !1;
    const e = { ...Wl.defaultOptions, ...t };
    this._textureSize = e.textureSize, this._mipmap = e.mipmap;
    const s = e.style.clone();
    e.overrideFill && (s._fill.color = 16777215, s._fill.alpha = 1, s._fill.texture = O.WHITE, s._fill.fill = null), this.applyFillAsTint = e.overrideFill;
    const r = s.fontSize;
    s.fontSize = this.baseMeasurementFontSize;
    const n = Zi(s);
    e.overrideSize ? s._stroke && (s._stroke.width *= this.baseRenderedFontSize / r) : s.fontSize = this.baseRenderedFontSize = r, this._style = s, this._skipKerning = e.skipKerning ?? !1, this.resolution = e.resolution ?? 1, this._padding = e.padding ?? 4, e.textureStyle && (this._textureStyle = e.textureStyle instanceof Ts ? e.textureStyle : new Ts(e.textureStyle)), this.fontMetrics = pe.measureFont(n), this.lineHeight = s.lineHeight || this.fontMetrics.fontSize || s.fontSize;
  }
  ensureCharacters(t) {
    const e = pe.graphemeSegmenter(t).filter((m) => !this._currentChars.includes(m)).filter((m, g, y) => y.indexOf(m) === g);
    if (!e.length)
      return;
    this._currentChars = [...this._currentChars, ...e];
    let s;
    this._currentPageIndex === -1 ? s = this._nextPage() : s = this.pages[this._currentPageIndex];
    let { canvas: r, context: n } = s.canvasAndContext, o = s.texture.source;
    const a = this._style;
    let h = this._currentX, l = this._currentY, c = this._currentMaxCharHeight;
    const u = this.baseRenderedFontSize / this.baseMeasurementFontSize, f = this._padding * u;
    let d = !1;
    const _ = r.width / this.resolution, p = r.height / this.resolution;
    for (let m = 0; m < e.length; m++) {
      const g = e[m], y = pe.measureText(g, a, r, !1);
      y.lineHeight = y.height;
      const x = y.width * u, b = Math.ceil((a.fontStyle === "italic" ? 2 : 1) * x), A = y.height * u, w = b + f * 2, v = A + f * 2;
      if (d = !1, g !== `
` && g !== "\r" && g !== "	" && g !== " " && (d = !0, c = Math.ceil(Math.max(v, c))), h + w > _ && (l += c, c = v, h = 0, l + c > p)) {
        o.update();
        const S = this._nextPage();
        r = S.canvasAndContext.canvas, n = S.canvasAndContext.context, o = S.texture.source, h = 0, l = 0, c = 0;
      }
      const T = x / u - (a.dropShadow?.distance ?? 0) - (a._stroke?.width ?? 0);
      if (this.chars[g] = {
        id: g.codePointAt(0),
        xOffset: -this._padding,
        yOffset: -this._padding,
        xAdvance: T,
        kerning: {}
      }, d) {
        this._drawGlyph(
          n,
          y,
          h + f,
          l + f,
          u,
          a
        );
        const S = o.width * u, C = o.height * u, P = new tt(
          h / S * o.width,
          l / C * o.height,
          w / S * o.width,
          v / C * o.height
        );
        this.chars[g].texture = new O({
          source: o,
          frame: P
        }), h += Math.ceil(w);
      }
    }
    o.update(), this._currentX = h, this._currentY = l, this._currentMaxCharHeight = c, this._skipKerning && this._applyKerning(e, n);
  }
  /**
   * @deprecated since 8.0.0
   * The map of base page textures (i.e., sheets of glyphs).
   */
  get pageTextures() {
    return W(Z, "BitmapFont.pageTextures is deprecated, please use BitmapFont.pages instead."), this.pages;
  }
  _applyKerning(t, e) {
    const s = this._measureCache;
    for (let r = 0; r < t.length; r++) {
      const n = t[r];
      for (let o = 0; o < this._currentChars.length; o++) {
        const a = this._currentChars[o];
        let h = s[n];
        h || (h = s[n] = e.measureText(n).width);
        let l = s[a];
        l || (l = s[a] = e.measureText(a).width);
        let c = e.measureText(n + a).width, u = c - (h + l);
        u && (this.chars[n].kerning[a] = u), c = e.measureText(n + a).width, u = c - (h + l), u && (this.chars[a].kerning[n] = u);
      }
    }
  }
  _nextPage() {
    this._currentPageIndex++;
    const t = this.resolution, e = di.getOptimalCanvasAndContext(
      this._textureSize,
      this._textureSize,
      t
    );
    this._setupContext(e.context, this._style, t);
    const s = t * (this.baseRenderedFontSize / this.baseMeasurementFontSize), r = new O({
      source: new rs({
        resource: e.canvas,
        resolution: s,
        alphaMode: "premultiply-alpha-on-upload",
        autoGenerateMipmaps: this._mipmap
      })
    });
    this._textureStyle && (r.source.style = this._textureStyle);
    const n = {
      canvasAndContext: e,
      texture: r
    };
    return this.pages[this._currentPageIndex] = n, n;
  }
  // canvas style!
  _setupContext(t, e, s) {
    e.fontSize = this.baseRenderedFontSize, t.scale(s, s), t.font = Zi(e), e.fontSize = this.baseMeasurementFontSize, t.textBaseline = e.textBaseline;
    const r = e._stroke, n = r?.width ?? 0;
    if (r && (t.lineWidth = n, t.lineJoin = r.join, t.miterLimit = r.miterLimit, t.strokeStyle = tr(r, t)), e._fill && (t.fillStyle = tr(e._fill, t)), e.dropShadow) {
      const o = e.dropShadow, a = ft.shared.setValue(o.color).toArray(), h = o.blur * s, l = o.distance * s;
      t.shadowColor = `rgba(${a[0] * 255},${a[1] * 255},${a[2] * 255},${o.alpha})`, t.shadowBlur = h, t.shadowOffsetX = Math.cos(o.angle) * l, t.shadowOffsetY = Math.sin(o.angle) * l;
    } else
      t.shadowColor = "black", t.shadowBlur = 0, t.shadowOffsetX = 0, t.shadowOffsetY = 0;
  }
  _drawGlyph(t, e, s, r, n, o) {
    const a = e.text, h = e.fontProperties, c = (o._stroke?.width ?? 0) * n, u = s + c / 2, f = r - c / 2, d = h.descent * n, _ = e.lineHeight * n;
    let p = !1;
    o.stroke && c && (p = !0, t.strokeText(a, u, f + _ - d));
    const { shadowBlur: m, shadowOffsetX: g, shadowOffsetY: y } = t;
    o._fill && (p && (t.shadowBlur = 0, t.shadowOffsetX = 0, t.shadowOffsetY = 0), t.fillText(a, u, f + _ - d)), p && (t.shadowBlur = m, t.shadowOffsetX = g, t.shadowOffsetY = y);
  }
  destroy() {
    super.destroy();
    for (let t = 0; t < this.pages.length; t++) {
      const { canvasAndContext: e, texture: s } = this.pages[t];
      di.returnCanvasAndContext(e), s.destroy(!0);
    }
    this.pages = null;
  }
};
Ul.defaultOptions = {
  textureSize: 512,
  style: new ui(),
  mipmap: !0
};
let Oa = Ul;
function h_(i, t, e, s) {
  const r = {
    width: 0,
    height: 0,
    offsetY: 0,
    scale: t.fontSize / e.baseMeasurementFontSize,
    lines: [{
      width: 0,
      charPositions: [],
      spaceWidth: 0,
      spacesIndex: [],
      chars: []
    }]
  };
  r.offsetY = e.baseLineOffset;
  let n = r.lines[0], o = null, a = !0;
  const h = {
    width: 0,
    start: 0,
    index: 0,
    // use index to not modify the array as we use it a lot!
    positions: [],
    chars: []
  }, l = e.baseMeasurementFontSize / t.fontSize, c = t.letterSpacing * l, u = t.wordWrapWidth * l, f = t.lineHeight ? t.lineHeight * l : e.lineHeight, d = t.wordWrap && t.breakWords, _ = (g) => {
    const y = n.width;
    for (let x = 0; x < h.index; x++) {
      const b = g.positions[x];
      n.chars.push(g.chars[x]), n.charPositions.push(b + y);
    }
    n.width += g.width, a = !1, h.width = 0, h.index = 0, h.chars.length = 0;
  }, p = () => {
    let g = n.chars.length - 1;
    if (s) {
      let y = n.chars[g];
      for (; y === " "; )
        n.width -= e.chars[y].xAdvance, y = n.chars[--g];
    }
    r.width = Math.max(r.width, n.width), n = {
      width: 0,
      charPositions: [],
      chars: [],
      spaceWidth: 0,
      spacesIndex: []
    }, a = !0, r.lines.push(n), r.height += f;
  }, m = (g) => g - c > u;
  for (let g = 0; g < i.length + 1; g++) {
    let y;
    const x = g === i.length;
    x || (y = i[g]);
    const b = e.chars[y] || e.chars[" "];
    if (/(?:\s)/.test(y) || y === "\r" || y === `
` || x) {
      if (!a && t.wordWrap && m(n.width + h.width) ? (p(), _(h), x || n.charPositions.push(0)) : (h.start = n.width, _(h), x || n.charPositions.push(0)), y === "\r" || y === `
`)
        p();
      else if (!x) {
        const T = b.xAdvance + (b.kerning[o] || 0) + c;
        n.width += T, n.spaceWidth = T, n.spacesIndex.push(n.charPositions.length), n.chars.push(y);
      }
    } else {
      const v = b.kerning[o] || 0, T = b.xAdvance + v + c;
      d && m(n.width + h.width + T) && (_(h), p()), h.positions[h.index++] = h.width + v, h.chars.push(y), h.width += T;
    }
    o = y;
  }
  return p(), t.align === "center" ? l_(r) : t.align === "right" ? c_(r) : t.align === "justify" && u_(r), r;
}
function l_(i) {
  for (let t = 0; t < i.lines.length; t++) {
    const e = i.lines[t], s = i.width / 2 - e.width / 2;
    for (let r = 0; r < e.charPositions.length; r++)
      e.charPositions[r] += s;
  }
}
function c_(i) {
  for (let t = 0; t < i.lines.length; t++) {
    const e = i.lines[t], s = i.width - e.width;
    for (let r = 0; r < e.charPositions.length; r++)
      e.charPositions[r] += s;
  }
}
function u_(i) {
  const t = i.width;
  for (let e = 0; e < i.lines.length; e++) {
    const s = i.lines[e];
    let r = 0, n = s.spacesIndex[r++], o = 0;
    const a = s.spacesIndex.length, l = (t - s.width) / a;
    for (let c = 0; c < s.charPositions.length; c++)
      c === n && (n = s.spacesIndex[r++], o += l), s.charPositions[c] += o;
  }
}
function d_(i) {
  if (i === "")
    return [];
  typeof i == "string" && (i = [i]);
  const t = [];
  for (let e = 0, s = i.length; e < s; e++) {
    const r = i[e];
    if (Array.isArray(r)) {
      if (r.length !== 2)
        throw new Error(`[BitmapFont]: Invalid character range length, expecting 2 got ${r.length}.`);
      if (r[0].length === 0 || r[1].length === 0)
        throw new Error("[BitmapFont]: Invalid character delimiter.");
      const n = r[0].charCodeAt(0), o = r[1].charCodeAt(0);
      if (o < n)
        throw new Error("[BitmapFont]: Invalid character range.");
      for (let a = n, h = o; a <= h; a++)
        t.push(String.fromCharCode(a));
    } else
      t.push(...Array.from(r));
  }
  if (t.length === 0)
    throw new Error("[BitmapFont]: Empty set when resolving characters.");
  return t;
}
let Gi = 0;
class f_ {
  constructor() {
    this.ALPHA = [["a", "z"], ["A", "Z"], " "], this.NUMERIC = [["0", "9"]], this.ALPHANUMERIC = [["a", "z"], ["A", "Z"], ["0", "9"], " "], this.ASCII = [[" ", "~"]], this.defaultOptions = {
      chars: this.ALPHANUMERIC,
      resolution: 1,
      padding: 4,
      skipKerning: !1,
      textureStyle: null
    }, this.measureCache = wl(1e3);
  }
  /**
   * Get a font for the specified text and style.
   * @param text - The text to get the font for
   * @param style - The style to use
   */
  getFont(t, e) {
    let s = `${e.fontFamily}-bitmap`, r = !0;
    if (e._fill.fill && !e._stroke ? (s += e._fill.fill.styleKey, r = !1) : (e._stroke || e.dropShadow) && (s = `${e.styleKey}-bitmap`, r = !1), !K.has(s)) {
      const o = Object.create(e);
      o.lineHeight = 0;
      const a = new Oa({
        style: o,
        overrideFill: r,
        overrideSize: !0,
        ...this.defaultOptions
      });
      Gi++, Gi > 50 && Q("BitmapText", `You have dynamically created ${Gi} bitmap fonts, this can be inefficient. Try pre installing your font styles using \`BitmapFont.install({name:"style1", style})\``), a.once("destroy", () => {
        Gi--, K.remove(s);
      }), K.set(
        s,
        a
      );
    }
    const n = K.get(s);
    return n.ensureCharacters?.(t), n;
  }
  /**
   * Get the layout of a text for the specified style.
   * @param text - The text to get the layout for
   * @param style - The style to use
   * @param trimEnd - Whether to ignore whitespaces at the end of each line
   */
  getLayout(t, e, s = !0) {
    const r = this.getFont(t, e), n = `${t}-${e.styleKey}-${s}`;
    if (this.measureCache.has(n))
      return this.measureCache.get(n);
    const o = pe.graphemeSegmenter(t), a = h_(o, e, r, s);
    return this.measureCache.set(n, a), a;
  }
  /**
   * Measure the text using the specified style.
   * @param text - The text to measure
   * @param style - The style to use
   * @param trimEnd - Whether to ignore whitespaces at the end of each line
   */
  measureText(t, e, s = !0) {
    return this.getLayout(t, e, s);
  }
  // eslint-disable-next-line max-len
  install(...t) {
    let e = t[0];
    typeof e == "string" && (e = {
      name: e,
      style: t[1],
      chars: t[2]?.chars,
      resolution: t[2]?.resolution,
      padding: t[2]?.padding,
      skipKerning: t[2]?.skipKerning
    }, W(Z, "BitmapFontManager.install(name, style, options) is deprecated, use BitmapFontManager.install({name, style, ...options})"));
    const s = e?.name;
    if (!s)
      throw new Error("[BitmapFontManager] Property `name` is required.");
    e = { ...this.defaultOptions, ...e };
    const r = e.style, n = r instanceof ui ? r : new ui(r), o = e.dynamicFill ?? this._canUseTintForStyle(n), a = new Oa({
      style: n,
      overrideFill: o,
      skipKerning: e.skipKerning,
      padding: e.padding,
      resolution: e.resolution,
      overrideSize: !1,
      textureStyle: e.textureStyle
    }), h = d_(e.chars);
    return a.ensureCharacters(h.join("")), K.set(`${s}-bitmap`, a), a.once("destroy", () => K.remove(`${s}-bitmap`)), a;
  }
  /**
   * Uninstalls a bitmap font from the cache.
   * @param {string} name - The name of the bitmap font to uninstall.
   */
  uninstall(t) {
    const e = `${t}-bitmap`, s = K.get(e);
    s && s.destroy();
  }
  /**
   * Determines if a style can use tinting instead of baking colors into the bitmap.
   * Tinting is more efficient as it allows reusing the same bitmap with different colors.
   * @param style - The text style to evaluate
   * @returns true if the style can use tinting, false if colors must be baked in
   * @private
   */
  _canUseTintForStyle(t) {
    return !t._stroke && (!t.dropShadow || t.dropShadow.color === 0) && !t._fill.fill && t._fill.color === 16777215;
  }
}
const La = new f_();
class Vl extends bl {
  constructor(t, e) {
    super();
    const { textures: s, data: r } = t;
    Object.keys(r.pages).forEach((n) => {
      const o = r.pages[parseInt(n, 10)], a = s[o.id];
      this.pages.push({ texture: a });
    }), Object.keys(r.chars).forEach((n) => {
      const o = r.chars[n], {
        frame: a,
        source: h,
        rotate: l
      } = s[o.page], c = $.transformRectCoords(
        o,
        a,
        l,
        new tt()
      ), u = new O({
        frame: c,
        orig: new tt(0, 0, o.width, o.height),
        source: h,
        rotate: l
      });
      this.chars[n] = {
        id: n.codePointAt(0),
        xOffset: o.xOffset,
        yOffset: o.yOffset,
        xAdvance: o.xAdvance,
        kerning: o.kerning ?? {},
        texture: u
      };
    }), this.baseRenderedFontSize = r.fontSize, this.baseMeasurementFontSize = r.fontSize, this.fontMetrics = {
      ascent: 0,
      descent: 0,
      fontSize: r.fontSize
    }, this.baseLineOffset = r.baseLineOffset, this.lineHeight = r.lineHeight, this.fontFamily = r.fontFamily, this.distanceField = r.distanceField ?? {
      type: "none",
      range: 0
    }, this.url = e;
  }
  /** Destroys the BitmapFont object. */
  destroy() {
    super.destroy();
    for (let t = 0; t < this.pages.length; t++) {
      const { texture: e } = this.pages[t];
      e.destroy(!0);
    }
    this.pages = null;
  }
  /**
   * Generates and installs a bitmap font with the specified options.
   * The font will be cached and available for use in BitmapText objects.
   * @param options - Setup options for font generation
   * @returns Installed font instance
   * @example
   * ```ts
   * // Install a basic font
   * BitmapFont.install({
   *     name: 'Title',
   *     style: {
   *         fontFamily: 'Arial',
   *         fontSize: 32,
   *         fill: '#ffffff'
   *     }
   * });
   *
   * // Install with advanced options
   * BitmapFont.install({
   *     name: 'Custom',
   *     style: {
   *         fontFamily: 'Arial',
   *         fontSize: 24,
   *         fill: '#00ff00',
   *         stroke: { color: '#000000', width: 2 }
   *     },
   *     chars: [['a', 'z'], ['A', 'Z'], ['0', '9']],
   *     resolution: 2,
   *     padding: 4,
   *     textureStyle: {
   *         scaleMode: 'nearest'
   *     }
   * });
   * ```
   */
  static install(t) {
    La.install(t);
  }
  /**
   * Uninstalls a bitmap font from the cache.
   * This frees up memory and resources associated with the font.
   * @param name - The name of the bitmap font to uninstall
   * @example
   * ```ts
   * // Remove a font when it's no longer needed
   * BitmapFont.uninstall('MyCustomFont');
   *
   * // Clear multiple fonts
   * ['Title', 'Heading', 'Body'].forEach(BitmapFont.uninstall);
   * ```
   */
  static uninstall(t) {
    La.uninstall(t);
  }
}
const Xr = {
  test(i) {
    return typeof i == "string" && i.startsWith("info face=");
  },
  parse(i) {
    const t = i.match(/^[a-z]+\s+.+$/gm), e = {
      info: [],
      common: [],
      page: [],
      char: [],
      chars: [],
      kerning: [],
      kernings: [],
      distanceField: []
    };
    for (const u in t) {
      const f = t[u].match(/^[a-z]+/gm)[0], d = t[u].match(/[a-zA-Z]+=([^\s"']+|"([^"]*)")/gm), _ = {};
      for (const p in d) {
        const m = d[p].split("="), g = m[0], y = m[1].replace(/"/gm, ""), x = parseFloat(y), b = isNaN(x) ? y : x;
        _[g] = b;
      }
      e[f].push(_);
    }
    const s = {
      chars: {},
      pages: [],
      lineHeight: 0,
      fontSize: 0,
      fontFamily: "",
      distanceField: null,
      baseLineOffset: 0
    }, [r] = e.info, [n] = e.common, [o] = e.distanceField ?? [];
    o && (s.distanceField = {
      range: parseInt(o.distanceRange, 10),
      type: o.fieldType
    }), s.fontSize = parseInt(r.size, 10), s.fontFamily = r.face, s.lineHeight = parseInt(n.lineHeight, 10);
    const a = e.page;
    for (let u = 0; u < a.length; u++)
      s.pages.push({
        id: parseInt(a[u].id, 10) || 0,
        file: a[u].file
      });
    const h = {};
    s.baseLineOffset = s.lineHeight - parseInt(n.base, 10);
    const l = e.char;
    for (let u = 0; u < l.length; u++) {
      const f = l[u], d = parseInt(f.id, 10);
      let _ = f.letter ?? f.char ?? String.fromCharCode(d);
      _ === "space" && (_ = " "), h[d] = _, s.chars[_] = {
        id: d,
        // texture deets..
        page: parseInt(f.page, 10) || 0,
        x: parseInt(f.x, 10),
        y: parseInt(f.y, 10),
        width: parseInt(f.width, 10),
        height: parseInt(f.height, 10),
        xOffset: parseInt(f.xoffset, 10),
        yOffset: parseInt(f.yoffset, 10),
        xAdvance: parseInt(f.xadvance, 10),
        kerning: {}
      };
    }
    const c = e.kerning || [];
    for (let u = 0; u < c.length; u++) {
      const f = parseInt(c[u].first, 10), d = parseInt(c[u].second, 10), _ = parseInt(c[u].amount, 10);
      s.chars[h[d]].kerning[h[f]] = _;
    }
    return s;
  }
}, Da = {
  test(i) {
    const t = i;
    return typeof t != "string" && "getElementsByTagName" in t && t.getElementsByTagName("page").length && t.getElementsByTagName("info")[0].getAttribute("face") !== null;
  },
  parse(i) {
    const t = {
      chars: {},
      pages: [],
      lineHeight: 0,
      fontSize: 0,
      fontFamily: "",
      distanceField: null,
      baseLineOffset: 0
    }, e = i.getElementsByTagName("info")[0], s = i.getElementsByTagName("common")[0], r = i.getElementsByTagName("distanceField")[0];
    r && (t.distanceField = {
      type: r.getAttribute("fieldType"),
      range: parseInt(r.getAttribute("distanceRange"), 10)
    });
    const n = i.getElementsByTagName("page"), o = i.getElementsByTagName("char"), a = i.getElementsByTagName("kerning");
    t.fontSize = parseInt(e.getAttribute("size"), 10), t.fontFamily = e.getAttribute("face"), t.lineHeight = parseInt(s.getAttribute("lineHeight"), 10);
    for (let l = 0; l < n.length; l++)
      t.pages.push({
        id: parseInt(n[l].getAttribute("id"), 10) || 0,
        file: n[l].getAttribute("file")
      });
    const h = {};
    t.baseLineOffset = t.lineHeight - parseInt(s.getAttribute("base"), 10);
    for (let l = 0; l < o.length; l++) {
      const c = o[l], u = parseInt(c.getAttribute("id"), 10);
      let f = c.getAttribute("letter") ?? c.getAttribute("char") ?? String.fromCharCode(u);
      f === "space" && (f = " "), h[u] = f, t.chars[f] = {
        id: u,
        // texture deets..
        page: parseInt(c.getAttribute("page"), 10) || 0,
        x: parseInt(c.getAttribute("x"), 10),
        y: parseInt(c.getAttribute("y"), 10),
        width: parseInt(c.getAttribute("width"), 10),
        height: parseInt(c.getAttribute("height"), 10),
        // render deets..
        xOffset: parseInt(c.getAttribute("xoffset"), 10),
        yOffset: parseInt(c.getAttribute("yoffset"), 10),
        // + baseLineOffset,
        xAdvance: parseInt(c.getAttribute("xadvance"), 10),
        kerning: {}
      };
    }
    for (let l = 0; l < a.length; l++) {
      const c = parseInt(a[l].getAttribute("first"), 10), u = parseInt(a[l].getAttribute("second"), 10), f = parseInt(a[l].getAttribute("amount"), 10);
      t.chars[h[u]].kerning[h[c]] = f;
    }
    return t;
  }
}, za = {
  test(i) {
    return typeof i == "string" && i.includes("<font>") ? Da.test(q.get().parseXML(i)) : !1;
  },
  parse(i) {
    return Da.parse(q.get().parseXML(i));
  }
}, p_ = [".xml", ".fnt"], __ = {
  extension: {
    type: F.CacheParser,
    name: "cacheBitmapFont"
  },
  test: (i) => i instanceof Vl,
  getCacheableAssets(i, t) {
    const e = {};
    return i.forEach((s) => {
      e[s] = t, e[`${s}-bitmap`] = t;
    }), e[`${t.fontFamily}-bitmap`] = t, e;
  }
}, m_ = {
  extension: {
    type: F.LoadParser,
    priority: Me.Normal
  },
  /** used for deprecation purposes */
  name: "loadBitmapFont",
  id: "bitmap-font",
  test(i) {
    return p_.includes(vt.extname(i).toLowerCase());
  },
  async testParse(i) {
    return Xr.test(i) || za.test(i);
  },
  async parse(i, t, e) {
    const s = Xr.test(i) ? Xr.parse(i) : za.parse(i), { src: r } = t, { pages: n } = s, o = [], a = s.distanceField ? {
      scaleMode: "linear",
      alphaMode: "premultiply-alpha-on-upload",
      autoGenerateMipmaps: !1,
      resolution: 1
    } : {};
    for (let u = 0; u < n.length; ++u) {
      const f = n[u].file;
      let d = vt.join(vt.dirname(r), f);
      d = yn(d, r), o.push({
        src: d,
        data: a
      });
    }
    const h = await e.load(o), l = o.map((u) => h[u.src]);
    return new Vl({
      data: s,
      textures: l
    }, r);
  },
  async load(i, t) {
    return await (await q.get().fetch(i)).text();
  },
  async unload(i, t, e) {
    await Promise.all(i.pages.map((s) => e.unload(s.texture.source._sourceOrigin))), i.destroy();
  }
};
class g_ {
  /**
   * @param loader
   * @param verbose - should the loader log to the console
   */
  constructor(t, e = !1) {
    this._loader = t, this._assetList = [], this._isLoading = !1, this._maxConcurrent = 1, this.verbose = e;
  }
  /**
   * Adds assets to the background loading queue. Assets are loaded one at a time to minimize
   * performance impact.
   * @param assetUrls - Array of resolved assets to load in the background
   * @example
   * ```ts
   * // Add assets to background load queue
   * backgroundLoader.add([
   *     { src: 'images/level1/bg.png' },
   *     { src: 'images/level1/characters.json' }
   * ]);
   *
   * // Assets will load sequentially in the background
   * // The loader automatically pauses when high-priority loads occur
   * // e.g. Assets.load() is called
   * ```
   * @remarks
   * - Assets are loaded one at a time to minimize performance impact
   * - Loading automatically pauses when Assets.load() is called
   * - No progress tracking is available for background loading
   * - Assets are cached as they complete loading
   * @internal
   */
  add(t) {
    t.forEach((e) => {
      this._assetList.push(e);
    }), this.verbose && console.log("[BackgroundLoader] assets: ", this._assetList), this._isActive && !this._isLoading && this._next();
  }
  /**
   * Loads the next set of assets. Will try to load as many assets as it can at the same time.
   *
   * The max assets it will try to load at one time will be 4.
   */
  async _next() {
    if (this._assetList.length && this._isActive) {
      this._isLoading = !0;
      const t = [], e = Math.min(this._assetList.length, this._maxConcurrent);
      for (let s = 0; s < e; s++)
        t.push(this._assetList.pop());
      await this._loader.load(t), this._isLoading = !1, this._next();
    }
  }
  /**
   * Controls the active state of the background loader. When active, the loader will
   * continue processing its queue. When inactive, loading is paused.
   * @returns Whether the background loader is currently active
   * @example
   * ```ts
   * // Pause background loading
   * backgroundLoader.active = false;
   *
   * // Resume background loading
   * backgroundLoader.active = true;
   *
   * // Check current state
   * console.log(backgroundLoader.active); // true/false
   *
   * // Common use case: Pause during intensive operations
   * backgroundLoader.active = false;  // Pause background loading
   * ... // Perform high-priority tasks
   * backgroundLoader.active = true;   // Resume background loading
   * ```
   * @remarks
   * - Setting to true resumes loading immediately
   * - Setting to false pauses after current asset completes
   * - Background loading is automatically paused during `Assets.load()`
   * - Assets already being loaded will complete even when set to false
   */
  get active() {
    return this._isActive;
  }
  set active(t) {
    this._isActive !== t && (this._isActive = t, t && !this._isLoading && this._next());
  }
}
const y_ = {
  extension: {
    type: F.CacheParser,
    name: "cacheTextureArray"
  },
  test: (i) => Array.isArray(i) && i.every((t) => t instanceof O),
  getCacheableAssets: (i, t) => {
    const e = {};
    return i.forEach((s) => {
      t.forEach((r, n) => {
        e[s + (n === 0 ? "" : n + 1)] = r;
      });
    }), e;
  }
};
async function Nl(i) {
  if ("Image" in globalThis)
    return new Promise((t) => {
      const e = new Image();
      e.onload = () => {
        t(!0);
      }, e.onerror = () => {
        t(!1);
      }, e.src = i;
    });
  if ("createImageBitmap" in globalThis && "fetch" in globalThis) {
    try {
      const t = await (await fetch(i)).blob();
      await createImageBitmap(t);
    } catch {
      return !1;
    }
    return !0;
  }
  return !1;
}
const x_ = {
  extension: {
    type: F.DetectionParser,
    priority: 1
  },
  test: async () => Nl(
    // eslint-disable-next-line max-len
    "data:image/avif;base64,AAAAIGZ0eXBhdmlmAAAAAGF2aWZtaWYxbWlhZk1BMUIAAADybWV0YQAAAAAAAAAoaGRscgAAAAAAAAAAcGljdAAAAAAAAAAAAAAAAGxpYmF2aWYAAAAADnBpdG0AAAAAAAEAAAAeaWxvYwAAAABEAAABAAEAAAABAAABGgAAAB0AAAAoaWluZgAAAAAAAQAAABppbmZlAgAAAAABAABhdjAxQ29sb3IAAAAAamlwcnAAAABLaXBjbwAAABRpc3BlAAAAAAAAAAIAAAACAAAAEHBpeGkAAAAAAwgICAAAAAxhdjFDgQ0MAAAAABNjb2xybmNseAACAAIAAYAAAAAXaXBtYQAAAAAAAAABAAEEAQKDBAAAACVtZGF0EgAKCBgANogQEAwgMg8f8D///8WfhwB8+ErK42A="
  ),
  add: async (i) => [...i, "avif"],
  remove: async (i) => i.filter((t) => t !== "avif")
}, Ga = ["png", "jpg", "jpeg"], b_ = {
  extension: {
    type: F.DetectionParser,
    priority: -1
  },
  test: () => Promise.resolve(!0),
  add: async (i) => [...i, ...Ga],
  remove: async (i) => i.filter((t) => !Ga.includes(t))
}, w_ = "WorkerGlobalScope" in globalThis && globalThis instanceof globalThis.WorkerGlobalScope;
function gr(i) {
  return w_ ? !1 : document.createElement("video").canPlayType(i) !== "";
}
const v_ = {
  extension: {
    type: F.DetectionParser,
    priority: 0
  },
  test: async () => gr("video/mp4"),
  add: async (i) => [...i, "mp4", "m4v"],
  remove: async (i) => i.filter((t) => t !== "mp4" && t !== "m4v")
}, A_ = {
  extension: {
    type: F.DetectionParser,
    priority: 0
  },
  test: async () => gr("video/ogg"),
  add: async (i) => [...i, "ogv"],
  remove: async (i) => i.filter((t) => t !== "ogv")
}, S_ = {
  extension: {
    type: F.DetectionParser,
    priority: 0
  },
  test: async () => gr("video/webm"),
  add: async (i) => [...i, "webm"],
  remove: async (i) => i.filter((t) => t !== "webm")
}, T_ = {
  extension: {
    type: F.DetectionParser,
    priority: 0
  },
  test: async () => Nl(
    "data:image/webp;base64,UklGRh4AAABXRUJQVlA4TBEAAAAvAAAAAAfQ//73v/+BiOh/AAA="
  ),
  add: async (i) => [...i, "webp"],
  remove: async (i) => i.filter((t) => t !== "webp")
}, Hl = class $i {
  constructor() {
    this.loadOptions = { ...$i.defaultOptions }, this._parsers = [], this._parsersValidated = !1, this.parsers = new Proxy(this._parsers, {
      set: (t, e, s) => (this._parsersValidated = !1, t[e] = s, !0)
    }), this.promiseCache = {};
  }
  /** function used for testing */
  reset() {
    this._parsersValidated = !1, this.promiseCache = {};
  }
  /**
   * Used internally to generate a promise for the asset to be loaded.
   * @param url - The URL to be loaded
   * @param data - any custom additional information relevant to the asset being loaded
   * @returns - a promise that will resolve to an Asset for example a Texture of a JSON object
   */
  _getLoadPromiseAndParser(t, e) {
    const s = {
      promise: null,
      parser: null
    };
    return s.promise = (async () => {
      let r = null, n = null;
      if ((e.parser || e.loadParser) && (n = this._parserHash[e.parser || e.loadParser], e.loadParser && Q(
        `[Assets] "loadParser" is deprecated, use "parser" instead for ${t}`
      ), n || Q(
        `[Assets] specified load parser "${e.parser || e.loadParser}" not found while loading ${t}`
      )), !n) {
        for (let o = 0; o < this.parsers.length; o++) {
          const a = this.parsers[o];
          if (a.load && a.test?.(t, e, this)) {
            n = a;
            break;
          }
        }
        if (!n)
          return Q(`[Assets] ${t} could not be loaded as we don't know how to parse it, ensure the correct parser has been added`), null;
      }
      r = await n.load(t, e, this), s.parser = n;
      for (let o = 0; o < this.parsers.length; o++) {
        const a = this.parsers[o];
        a.parse && a.parse && await a.testParse?.(r, e, this) && (r = await a.parse(r, e, this) || r, s.parser = a);
      }
      return r;
    })(), s;
  }
  async load(t, e) {
    this._parsersValidated || this._validateParsers();
    const s = typeof e == "function" ? { ...$i.defaultOptions, ...this.loadOptions, onProgress: e } : { ...$i.defaultOptions, ...this.loadOptions, ...e || {} }, { onProgress: r, onError: n, strategy: o, retryCount: a, retryDelay: h } = s;
    let l = 0;
    const c = {}, u = Ki(t), f = ne(t, (p) => ({
      alias: [p],
      src: p,
      data: {}
    })), d = f.reduce((p, m) => p + (m.progressSize || 1), 0), _ = f.map(async (p) => {
      const m = vt.toAbsolute(p.src);
      c[p.src] || (await this._loadAssetWithRetry(m, p, { onProgress: r, onError: n, strategy: o, retryCount: a, retryDelay: h }, c), l += p.progressSize || 1, r && r(l / d));
    });
    return await Promise.all(_), u ? c[f[0].src] : c;
  }
  /**
   * Unloads one or more assets. Any unloaded assets will be destroyed, freeing up memory for your app.
   * The parser that created the asset, will be the one that unloads it.
   * @example
   * // Single asset:
   * const asset = await Loader.load('cool.png');
   *
   * await Loader.unload('cool.png');
   *
   * console.log(asset.destroyed); // true
   * @param assetsToUnloadIn - urls that you want to unload, or a single one!
   */
  async unload(t) {
    const s = ne(t, (r) => ({
      alias: [r],
      src: r
    })).map(async (r) => {
      const n = vt.toAbsolute(r.src), o = this.promiseCache[n];
      if (o) {
        const a = await o.promise;
        delete this.promiseCache[n], await o.parser?.unload?.(a, r, this);
      }
    });
    await Promise.all(s);
  }
  /** validates our parsers, right now it only checks for name conflicts but we can add more here as required! */
  _validateParsers() {
    this._parsersValidated = !0, this._parserHash = this._parsers.filter((t) => t.name || t.id).reduce((t, e) => (!e.name && !e.id ? Q("[Assets] parser should have an id") : (t[e.name] || t[e.id]) && Q(`[Assets] parser id conflict "${e.id}"`), t[e.name] = e, e.id && (t[e.id] = e), t), {});
  }
  async _loadAssetWithRetry(t, e, s, r) {
    let n = 0;
    const { onError: o, strategy: a, retryCount: h, retryDelay: l } = s, c = (u) => new Promise((f) => setTimeout(f, u));
    for (; ; )
      try {
        this.promiseCache[t] || (this.promiseCache[t] = this._getLoadPromiseAndParser(t, e)), r[e.src] = await this.promiseCache[t].promise;
        return;
      } catch (u) {
        delete this.promiseCache[t], delete r[e.src], n++;
        const f = a !== "retry" || n > h;
        if (a === "retry" && !f) {
          o && o(u, e), await c(l);
          continue;
        }
        if (a === "skip") {
          o && o(u, e);
          return;
        }
        throw o && o(u, e), new Error(`[Loader.load] Failed to load ${t}.
${u}`);
      }
  }
};
Hl.defaultOptions = {
  onProgress: void 0,
  onError: void 0,
  strategy: "throw",
  retryCount: 3,
  retryDelay: 250
};
let C_ = Hl;
function Fs(i, t) {
  if (Array.isArray(t)) {
    for (const e of t)
      if (i.startsWith(`data:${e}`))
        return !0;
    return !1;
  }
  return i.startsWith(`data:${t}`);
}
function Os(i, t) {
  const e = i.split("?")[0], s = vt.extname(e).toLowerCase();
  return Array.isArray(t) ? t.includes(s) : s === t;
}
const P_ = ".json", M_ = "application/json", k_ = {
  extension: {
    type: F.LoadParser,
    priority: Me.Low
  },
  /** used for deprecation purposes */
  name: "loadJson",
  id: "json",
  test(i) {
    return Fs(i, M_) || Os(i, P_);
  },
  async load(i) {
    return await (await q.get().fetch(i)).json();
  }
}, E_ = ".txt", I_ = "text/plain", R_ = {
  /** used for deprecation purposes */
  name: "loadTxt",
  id: "text",
  extension: {
    type: F.LoadParser,
    priority: Me.Low,
    name: "loadTxt"
  },
  test(i) {
    return Fs(i, I_) || Os(i, E_);
  },
  async load(i) {
    return await (await q.get().fetch(i)).text();
  }
}, B_ = [
  "normal",
  "bold",
  "100",
  "200",
  "300",
  "400",
  "500",
  "600",
  "700",
  "800",
  "900"
], F_ = [".ttf", ".otf", ".woff", ".woff2"], O_ = [
  "font/ttf",
  "font/otf",
  "font/woff",
  "font/woff2"
], L_ = /^(--|-?[A-Z_])[0-9A-Z_-]*$/i;
function D_(i) {
  const t = vt.extname(i), r = vt.basename(i, t).replace(/(-|_)/g, " ").toLowerCase().split(" ").map((a) => a.charAt(0).toUpperCase() + a.slice(1));
  let n = r.length > 0;
  for (const a of r)
    if (!a.match(L_)) {
      n = !1;
      break;
    }
  let o = r.join(" ");
  return n || (o = `"${o.replace(/[\\"]/g, "\\$&")}"`), o;
}
const z_ = /^[0-9A-Za-z%:/?#\[\]@!\$&'()\*\+,;=\-._~]*$/;
function G_(i) {
  return z_.test(i) ? i : encodeURI(i);
}
const U_ = {
  extension: {
    type: F.LoadParser,
    priority: Me.Low
  },
  /** used for deprecation purposes */
  name: "loadWebFont",
  id: "web-font",
  test(i) {
    return Fs(i, O_) || Os(i, F_);
  },
  async load(i, t) {
    const e = q.get().getFontFaceSet();
    if (e) {
      const s = [], r = t.data?.family ?? D_(i), n = t.data?.weights?.filter((a) => B_.includes(a)) ?? ["normal"], o = t.data ?? {};
      for (let a = 0; a < n.length; a++) {
        const h = n[a], l = new FontFace(r, `url(${G_(i)})`, {
          ...o,
          weight: h
        });
        await l.load(), e.add(l), s.push(l);
      }
      return K.has(`${r}-and-url`) ? K.get(`${r}-and-url`).entries.push({ url: i, faces: s }) : K.set(`${r}-and-url`, {
        entries: [{ url: i, faces: s }]
      }), s.length === 1 ? s[0] : s;
    }
    return Q("[loadWebFont] FontFace API is not supported. Skipping loading font"), null;
  },
  unload(i) {
    const t = Array.isArray(i) ? i : [i], e = t[0].family, s = K.get(`${e}-and-url`), r = s.entries.find((n) => n.faces.some((o) => t.indexOf(o) !== -1));
    r.faces = r.faces.filter((n) => t.indexOf(n) === -1), r.faces.length === 0 && (s.entries = s.entries.filter((n) => n !== r)), t.forEach((n) => {
      q.get().getFontFaceSet().delete(n);
    }), s.entries.length === 0 && K.remove(`${e}-and-url`);
  }
};
function ao(i, t = 1) {
  const e = as.RETINA_PREFIX?.exec(i);
  return e ? parseFloat(e[1]) : t;
}
function ho(i, t, e) {
  i.label = e, i._sourceOrigin = e;
  const s = new O({
    source: i,
    label: e
  }), r = () => {
    delete t.promiseCache[e], K.has(e) && K.remove(e);
  };
  return s.source.once("destroy", () => {
    t.promiseCache[e] && (Q("[Assets] A TextureSource managed by Assets was destroyed instead of unloaded! Use Assets.unload() instead of destroying the TextureSource."), r());
  }), s.once("destroy", () => {
    i.destroyed || (Q("[Assets] A Texture managed by Assets was destroyed instead of unloaded! Use Assets.unload() instead of destroying the Texture."), r());
  }), s;
}
const W_ = ".svg", V_ = "image/svg+xml", N_ = {
  extension: {
    type: F.LoadParser,
    priority: Me.Low,
    name: "loadSVG"
  },
  /** used for deprecation purposes */
  name: "loadSVG",
  id: "svg",
  config: {
    crossOrigin: "anonymous",
    parseAsGraphicsContext: !1
  },
  test(i) {
    return Fs(i, V_) || Os(i, W_);
  },
  async load(i, t, e) {
    return t.data?.parseAsGraphicsContext ?? this.config.parseAsGraphicsContext ? $_(i) : H_(i, t, e, this.config.crossOrigin);
  },
  unload(i) {
    i.destroy(!0);
  }
};
async function H_(i, t, e, s) {
  const r = await q.get().fetch(i), n = q.get().createImage();
  n.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(await r.text())}`, n.crossOrigin = s, await n.decode();
  const o = t.data?.width ?? n.width, a = t.data?.height ?? n.height, h = t.data?.resolution || ao(i), l = Math.ceil(o * h), c = Math.ceil(a * h), u = q.get().createCanvas(l, c), f = u.getContext("2d");
  f.imageSmoothingEnabled = !0, f.imageSmoothingQuality = "high", f.drawImage(n, 0, 0, o * h, a * h);
  const { parseAsGraphicsContext: d, ..._ } = t.data ?? {}, p = new rs({
    resource: u,
    alphaMode: "premultiply-alpha-on-upload",
    resolution: h,
    ..._
  });
  return ho(p, e, i);
}
async function $_(i) {
  const e = await (await q.get().fetch(i)).text(), s = new qe();
  return s.svg(e), s;
}
const Y_ = `(function () {
    'use strict';

    const WHITE_PNG = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+ip1sAAAAASUVORK5CYII=";
    async function checkImageBitmap() {
      try {
        if (typeof createImageBitmap !== "function")
          return false;
        const response = await fetch(WHITE_PNG);
        const imageBlob = await response.blob();
        const imageBitmap = await createImageBitmap(imageBlob);
        return imageBitmap.width === 1 && imageBitmap.height === 1;
      } catch (_e) {
        return false;
      }
    }
    void checkImageBitmap().then((result) => {
      self.postMessage(result);
    });

})();
`;
let xs = null, kn = class {
  constructor() {
    xs || (xs = URL.createObjectURL(new Blob([Y_], { type: "application/javascript" }))), this.worker = new Worker(xs);
  }
};
kn.revokeObjectURL = function() {
  xs && (URL.revokeObjectURL(xs), xs = null);
};
const X_ = `(function () {
    'use strict';

    async function loadImageBitmap(url, alphaMode) {
      const response = await fetch(url);
      if (!response.ok) {
        throw new Error(\`[WorkerManager.loadImageBitmap] Failed to fetch \${url}: \${response.status} \${response.statusText}\`);
      }
      const imageBlob = await response.blob();
      return alphaMode === "premultiplied-alpha" ? createImageBitmap(imageBlob, { premultiplyAlpha: "none" }) : createImageBitmap(imageBlob);
    }
    self.onmessage = async (event) => {
      try {
        const imageBitmap = await loadImageBitmap(event.data.data[0], event.data.data[1]);
        self.postMessage({
          data: imageBitmap,
          uuid: event.data.uuid,
          id: event.data.id
        }, [imageBitmap]);
      } catch (e) {
        self.postMessage({
          error: e,
          uuid: event.data.uuid,
          id: event.data.id
        });
      }
    };

})();
`;
let bs = null;
class $l {
  constructor() {
    bs || (bs = URL.createObjectURL(new Blob([X_], { type: "application/javascript" }))), this.worker = new Worker(bs);
  }
}
$l.revokeObjectURL = function() {
  bs && (URL.revokeObjectURL(bs), bs = null);
};
let Ua = 0, jr;
class j_ {
  constructor() {
    this._initialized = !1, this._createdWorkers = 0, this._workerPool = [], this._queue = [], this._resolveHash = {};
  }
  /**
   * Checks if ImageBitmap is supported in the current environment.
   *
   * This method uses a dedicated worker to test ImageBitmap support
   * and caches the result for subsequent calls.
   * @returns Promise that resolves to true if ImageBitmap is supported, false otherwise
   */
  isImageBitmapSupported() {
    return this._isImageBitmapSupported !== void 0 ? this._isImageBitmapSupported : (this._isImageBitmapSupported = new Promise((t) => {
      const { worker: e } = new kn();
      e.addEventListener("message", (s) => {
        e.terminate(), kn.revokeObjectURL(), t(s.data);
      });
    }), this._isImageBitmapSupported);
  }
  /**
   * Loads an image as an ImageBitmap using a web worker.
   * @param src - The source URL or path of the image to load
   * @param asset - Optional resolved asset containing additional texture source options
   * @returns Promise that resolves to the loaded ImageBitmap
   * @example
   * ```typescript
   * const bitmap = await WorkerManager.loadImageBitmap('image.png');
   * const bitmapWithOptions = await WorkerManager.loadImageBitmap('image.png', asset);
   * ```
   */
  loadImageBitmap(t, e) {
    return this._run("loadImageBitmap", [t, e?.data?.alphaMode]);
  }
  /**
   * Initializes the worker pool if not already initialized.
   * Currently a no-op but reserved for future initialization logic.
   */
  async _initWorkers() {
    this._initialized || (this._initialized = !0);
  }
  /**
   * Gets an available worker from the pool or creates a new one if needed.
   *
   * Workers are created up to the MAX_WORKERS limit (based on navigator.hardwareConcurrency).
   * Each worker is configured with a message handler for processing results.
   * @returns Available worker or undefined if pool is at capacity and no workers are free
   */
  _getWorker() {
    jr === void 0 && (jr = navigator.hardwareConcurrency || 4);
    let t = this._workerPool.pop();
    return !t && this._createdWorkers < jr && (this._createdWorkers++, t = new $l().worker, t.addEventListener("message", (e) => {
      this._complete(e.data), this._returnWorker(e.target), this._next();
    })), t;
  }
  /**
   * Returns a worker to the pool after completing a task.
   * @param worker - The worker to return to the pool
   */
  _returnWorker(t) {
    this._workerPool.push(t);
  }
  /**
   * Handles completion of a worker task by resolving or rejecting the corresponding promise.
   * @param data - Result data from the worker containing uuid, data, and optional error
   */
  _complete(t) {
    this._resolveHash[t.uuid] && (t.error !== void 0 ? this._resolveHash[t.uuid].reject(t.error) : this._resolveHash[t.uuid].resolve(t.data), delete this._resolveHash[t.uuid]);
  }
  /**
   * Executes a task using the worker pool system.
   *
   * Queues the task and processes it when a worker becomes available.
   * @param id - Identifier for the type of task to run
   * @param args - Arguments to pass to the worker
   * @returns Promise that resolves with the worker's result
   */
  async _run(t, e) {
    await this._initWorkers();
    const s = new Promise((r, n) => {
      this._queue.push({ id: t, arguments: e, resolve: r, reject: n });
    });
    return this._next(), s;
  }
  /**
   * Processes the next item in the queue if workers are available.
   *
   * This method is called after worker initialization and when workers
   * complete tasks to continue processing the queue.
   */
  _next() {
    if (!this._queue.length)
      return;
    const t = this._getWorker();
    if (!t)
      return;
    const e = this._queue.pop(), s = e.id;
    this._resolveHash[Ua] = { resolve: e.resolve, reject: e.reject }, t.postMessage({
      data: e.arguments,
      uuid: Ua++,
      id: s
    });
  }
  /**
   * Resets the worker manager, terminating all workers and clearing the queue.
   *
   * This method:
   * - Terminates all active workers
   * - Rejects all pending promises with an error
   * - Clears all internal state
   * - Resets initialization flags
   *
   * This should be called when the worker manager is no longer needed
   * to prevent memory leaks and ensure proper cleanup.
   * @example
   * ```typescript
   * // Clean up when shutting down
   * WorkerManager.reset();
   * ```
   */
  reset() {
    this._workerPool.forEach((t) => t.terminate()), this._workerPool.length = 0, Object.values(this._resolveHash).forEach(({ reject: t }) => {
      t?.(new Error("WorkerManager has been reset before completion"));
    }), this._resolveHash = {}, this._queue.length = 0, this._initialized = !1, this._createdWorkers = 0;
  }
}
const Wa = new j_(), q_ = [".jpeg", ".jpg", ".png", ".webp", ".avif"], K_ = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/avif"
];
async function Z_(i, t) {
  const e = await q.get().fetch(i);
  if (!e.ok)
    throw new Error(`[loadImageBitmap] Failed to fetch ${i}: ${e.status} ${e.statusText}`);
  const s = await e.blob();
  return t?.data?.alphaMode === "premultiplied-alpha" ? createImageBitmap(s, { premultiplyAlpha: "none" }) : createImageBitmap(s);
}
const Yl = {
  /** used for deprecation purposes */
  name: "loadTextures",
  id: "texture",
  extension: {
    type: F.LoadParser,
    priority: Me.High,
    name: "loadTextures"
  },
  config: {
    preferWorkers: !0,
    preferCreateImageBitmap: !0,
    crossOrigin: "anonymous"
  },
  test(i) {
    return Fs(i, K_) || Os(i, q_);
  },
  async load(i, t, e) {
    let s = null;
    globalThis.createImageBitmap && this.config.preferCreateImageBitmap ? this.config.preferWorkers && await Wa.isImageBitmapSupported() ? s = await Wa.loadImageBitmap(i, t) : s = await Z_(i, t) : s = await new Promise((n, o) => {
      s = q.get().createImage(), s.crossOrigin = this.config.crossOrigin, s.src = i, s.complete ? n(s) : (s.onload = () => {
        n(s);
      }, s.onerror = o);
    });
    const r = new rs({
      resource: s,
      alphaMode: "premultiply-alpha-on-upload",
      resolution: t.data?.resolution || ao(i),
      ...t.data
    });
    return ho(r, e, i);
  },
  unload(i) {
    i.destroy(!0);
  }
}, Q_ = [".mp4", ".m4v", ".webm", ".ogg", ".ogv", ".h264", ".avi", ".mov"];
let qr, Kr;
function J_(i, t, e) {
  e === void 0 && !t.startsWith("data:") ? i.crossOrigin = em(t) : e !== !1 && (i.crossOrigin = typeof e == "string" ? e : "anonymous");
}
function tm(i) {
  return new Promise((t, e) => {
    i.addEventListener("canplaythrough", s), i.addEventListener("error", r), i.load();
    function s() {
      n(), t();
    }
    function r(o) {
      n(), e(o);
    }
    function n() {
      i.removeEventListener("canplaythrough", s), i.removeEventListener("error", r);
    }
  });
}
function em(i, t = globalThis.location) {
  if (i.startsWith("data:"))
    return "";
  t || (t = globalThis.location);
  const e = new URL(i, document.baseURI);
  return e.hostname !== t.hostname || e.port !== t.port || e.protocol !== t.protocol ? "anonymous" : "";
}
function sm() {
  const i = [], t = [];
  for (const e of Q_) {
    const s = ti.MIME_TYPES[e.substring(1)] || `video/${e.substring(1)}`;
    gr(s) && (i.push(e), t.includes(s) || t.push(s));
  }
  return {
    validVideoExtensions: i,
    validVideoMime: t
  };
}
const im = {
  /** used for deprecation purposes */
  name: "loadVideo",
  id: "video",
  extension: {
    type: F.LoadParser,
    name: "loadVideo"
  },
  test(i) {
    if (!qr || !Kr) {
      const { validVideoExtensions: s, validVideoMime: r } = sm();
      qr = s, Kr = r;
    }
    const t = Fs(i, Kr), e = Os(i, qr);
    return t || e;
  },
  async load(i, t, e) {
    const s = {
      ...ti.defaultOptions,
      resolution: t.data?.resolution || ao(i),
      alphaMode: t.data?.alphaMode || await qh(),
      ...t.data
    }, r = document.createElement("video"), n = {
      preload: s.autoLoad !== !1 ? "auto" : void 0,
      "webkit-playsinline": s.playsinline !== !1 ? "" : void 0,
      playsinline: s.playsinline !== !1 ? "" : void 0,
      muted: s.muted === !0 ? "" : void 0,
      loop: s.loop === !0 ? "" : void 0,
      autoplay: s.autoPlay !== !1 ? "" : void 0
    };
    Object.keys(n).forEach((h) => {
      const l = n[h];
      l !== void 0 && r.setAttribute(h, l);
    }), s.muted === !0 && (r.muted = !0), J_(r, i, s.crossorigin);
    const o = document.createElement("source");
    let a;
    if (s.mime)
      a = s.mime;
    else if (i.startsWith("data:"))
      a = i.slice(5, i.indexOf(";"));
    else if (!i.startsWith("blob:")) {
      const h = i.split("?")[0].slice(i.lastIndexOf(".") + 1).toLowerCase();
      a = ti.MIME_TYPES[h] || `video/${h}`;
    }
    return o.src = i, a && (o.type = a), new Promise((h) => {
      const l = async () => {
        const c = new ti({ ...s, resource: r });
        r.removeEventListener("canplay", l), t.data.preload && await tm(r), h(ho(c, e, i));
      };
      s.preload && !s.autoPlay && r.load(), r.addEventListener("canplay", l), r.appendChild(o);
    });
  },
  unload(i) {
    i.destroy(!0);
  }
}, lo = {
  extension: {
    type: F.ResolveParser,
    name: "resolveTexture"
  },
  test: Yl.test,
  parse: (i) => ({
    resolution: parseFloat(as.RETINA_PREFIX.exec(i)?.[1] ?? "1"),
    format: i.split(".").pop(),
    src: i
  })
}, rm = {
  extension: {
    type: F.ResolveParser,
    priority: -2,
    name: "resolveJson"
  },
  test: (i) => as.RETINA_PREFIX.test(i) && i.endsWith(".json"),
  parse: lo.parse
};
class nm {
  constructor() {
    this._detections = [], this._initialized = !1, this.resolver = new as(), this.loader = new C_(), this.cache = K, this._backgroundLoader = new g_(this.loader), this._backgroundLoader.active = !0, this.reset();
  }
  /**
   * Initializes the Assets class with configuration options. While not required,
   * calling this before loading assets is recommended to set up default behaviors.
   * @param options - Configuration options for the Assets system
   * @example
   * ```ts
   * // Basic initialization (optional as Assets.load will call this automatically)
   * await Assets.init();
   *
   * // With CDN configuration
   * await Assets.init({
   *     basePath: 'https://my-cdn.com/assets/',
   *     defaultSearchParams: { version: '1.0.0' }
   * });
   *
   * // With manifest and preferences
   * await Assets.init({
   *     manifest: {
   *         bundles: [{
   *             name: 'game-screen',
   *             assets: [
   *                 {
   *                     alias: 'hero',
   *                     src: 'hero.{png,webp}',
   *                     data: { scaleMode: SCALE_MODES.NEAREST }
   *                 },
   *                 {
   *                     alias: 'map',
   *                     src: 'map.json'
   *                 }
   *             ]
   *         }]
   *     },
   *     // Optimize for device capabilities
   *     texturePreference: {
   *         resolution: window.devicePixelRatio,
   *         format: ['webp', 'png']
   *     },
   *     // Set global preferences
   *     preferences: {
   *         crossOrigin: 'anonymous',
   *     }
   * });
   *
   * // Load assets after initialization
   * const heroTexture = await Assets.load('hero');
   * ```
   * @remarks
   * - Can be called only once; subsequent calls will be ignored with a warning
   * - Format detection runs automatically unless `skipDetections` is true
   * - The manifest can be a URL to a JSON file or an inline object
   * @see {@link AssetInitOptions} For all available initialization options
   * @see {@link AssetsManifest} For manifest format details
   */
  async init(t = {}) {
    if (this._initialized) {
      Q("[Assets]AssetManager already initialized, did you load before calling this Assets.init()?");
      return;
    }
    if (this._initialized = !0, t.defaultSearchParams && this.resolver.setDefaultSearchParams(t.defaultSearchParams), t.basePath && (this.resolver.basePath = t.basePath), t.bundleIdentifier && this.resolver.setBundleIdentifier(t.bundleIdentifier), t.manifest) {
      let n = t.manifest;
      typeof n == "string" && (n = await this.load(n)), this.resolver.addManifest(n);
    }
    const e = t.texturePreference?.resolution ?? 1, s = typeof e == "number" ? [e] : e, r = await this._detectFormats({
      preferredFormats: t.texturePreference?.format,
      skipDetections: t.skipDetections,
      detections: this._detections
    });
    this.resolver.prefer({
      params: {
        format: r,
        resolution: s
      }
    }), t.preferences && this.setPreferences(t.preferences), t.loadOptions && (this.loader.loadOptions = {
      ...this.loader.loadOptions,
      ...t.loadOptions
    });
  }
  /**
   * Registers assets with the Assets resolver. This method maps keys (aliases) to asset sources,
   * allowing you to load assets using friendly names instead of direct URLs.
   * @param assets - The unresolved assets to add to the resolver
   * @example
   * ```ts
   * // Basic usage - single asset
   * Assets.add({
   *     alias: 'myTexture',
   *     src: 'assets/texture.png'
   * });
   * const texture = await Assets.load('myTexture');
   *
   * // Multiple aliases for the same asset
   * Assets.add({
   *     alias: ['hero', 'player'],
   *     src: 'hero.png'
   * });
   * const hero1 = await Assets.load('hero');
   * const hero2 = await Assets.load('player'); // Same texture
   *
   * // Multiple format support
   * Assets.add({
   *     alias: 'character',
   *     src: 'character.{webp,png}' // Will choose best format
   * });
   * Assets.add({
   *     alias: 'character',
   *     src: ['character.webp', 'character.png'], // Explicitly specify formats
   * });
   *
   * // With texture options
   * Assets.add({
   *     alias: 'sprite',
   *     src: 'sprite.png',
   *     data: { scaleMode: 'nearest' }
   * });
   *
   * // Multiple assets at once
   * Assets.add([
   *     { alias: 'bg', src: 'background.png' },
   *     { alias: 'music', src: 'music.mp3' },
   *     { alias: 'spritesheet', src: 'sheet.json', data: { ignoreMultiPack: false } }
   * ]);
   * ```
   * @remarks
   * - Assets are resolved when loaded, not when added
   * - Multiple formats use the best available format for the browser
   * - Adding with same alias overwrites previous definition
   * - The `data` property is passed to the asset loader
   * @see {@link Resolver} For details on asset resolution
   * @see {@link LoaderParser} For asset-specific data options
   * @advanced
   */
  add(t) {
    this.resolver.add(t);
  }
  async load(t, e) {
    this._initialized || await this.init();
    const s = Ki(t), r = ne(t).map((a) => {
      if (typeof a != "string") {
        const h = this.resolver.getAlias(a);
        return h.some((l) => !this.resolver.hasKey(l)) && this.add(a), Array.isArray(h) ? h[0] : h;
      }
      return this.resolver.hasKey(a) || this.add({ alias: a, src: a }), a;
    }), n = this.resolver.resolve(r), o = await this._mapLoadToResolve(n, e);
    return s ? o[r[0]] : o;
  }
  /**
   * Registers a bundle of assets that can be loaded as a group. Bundles are useful for organizing
   * assets into logical groups, such as game levels or UI screens.
   * @param bundleId - Unique identifier for the bundle
   * @param assets - Assets to include in the bundle
   * @example
   * ```ts
   * // Add a bundle using array format
   * Assets.addBundle('animals', [
   *     { alias: 'bunny', src: 'bunny.png' },
   *     { alias: 'chicken', src: 'chicken.png' },
   *     { alias: 'thumper', src: 'thumper.png' },
   * ]);
   *
   * // Add a bundle using object format
   * Assets.addBundle('animals', {
   *     bunny: 'bunny.png',
   *     chicken: 'chicken.png',
   *     thumper: 'thumper.png',
   * });
   *
   * // Add a bundle with advanced options
   * Assets.addBundle('ui', [
   *     {
   *         alias: 'button',
   *         src: 'button.{webp,png}',
   *         data: { scaleMode: 'nearest' }
   *     },
   *     {
   *         alias: ['logo', 'brand'],  // Multiple aliases
   *         src: 'logo.svg',
   *         data: { resolution: 2 }
   *     }
   * ]);
   *
   * // Load the bundle
   * await Assets.loadBundle('animals');
   *
   * // Use the loaded assets
   * const bunny = Sprite.from('bunny');
   * const chicken = Sprite.from('chicken');
   * ```
   * @remarks
   * - Bundle IDs must be unique
   * - Assets in bundles are not loaded until `loadBundle` is called
   * - Bundles can be background loaded using `backgroundLoadBundle`
   * - Assets in bundles can be loaded individually using their aliases
   * @see {@link Assets.loadBundle} For loading bundles
   * @see {@link Assets.backgroundLoadBundle} For background loading bundles
   * @see {@link Assets.unloadBundle} For unloading bundles
   * @see {@link AssetsManifest} For manifest format details
   */
  addBundle(t, e) {
    this.resolver.addBundle(t, e);
  }
  /**
   * Loads a bundle or multiple bundles of assets. Bundles are collections of related assets
   * that can be loaded together.
   * @param bundleIds - Single bundle ID or array of bundle IDs to load
   * @param onProgress - Optional callback for load progress (0.0 to 1.0)
   * @returns Promise that resolves with the loaded bundle assets
   * @example
   * ```ts
   * // Define bundles in your manifest
   * const manifest = {
   *     bundles: [
   *         {
   *             name: 'load-screen',
   *             assets: [
   *                 {
   *                     alias: 'background',
   *                     src: 'sunset.png',
   *                 },
   *                 {
   *                     alias: 'bar',
   *                     src: 'load-bar.{png,webp}', // use an array of individual assets
   *                 },
   *             ],
   *         },
   *         {
   *             name: 'game-screen',
   *             assets: [
   *                 {
   *                     alias: 'character',
   *                     src: 'robot.png',
   *                 },
   *                 {
   *                     alias: 'enemy',
   *                     src: 'bad-guy.png',
   *                 },
   *             ],
   *         },
   *     ]
   * };
   *
   * // Initialize with manifest
   * await Assets.init({ manifest });
   *
   * // Or add bundles programmatically
   * Assets.addBundle('load-screen', [...]);
   * Assets.loadBundle('load-screen');
   *
   * // Load a single bundle
   * await Assets.loadBundle('load-screen');
   * const bg = Sprite.from('background'); // Uses alias from bundle
   *
   * // Load multiple bundles
   * await Assets.loadBundle([
   *     'load-screen',
   *     'game-screen'
   * ]);
   *
   * // Load with progress tracking
   * await Assets.loadBundle('game-screen', (progress) => {
   *     console.log(`Loading: ${Math.round(progress * 100)}%`);
   * });
   * ```
   * @remarks
   * - Bundle assets are cached automatically
   * - Bundles can be pre-loaded using `backgroundLoadBundle`
   * - Assets in bundles can be accessed by their aliases
   * - Progress callback receives values from 0.0 to 1.0
   * @throws {Error} If the bundle ID doesn't exist in the manifest
   * @see {@link Assets.addBundle} For adding bundles programmatically
   * @see {@link Assets.backgroundLoadBundle} For background loading bundles
   * @see {@link Assets.unloadBundle} For unloading bundles
   * @see {@link AssetsManifest} For manifest format details
   */
  async loadBundle(t, e) {
    this._initialized || await this.init();
    let s = !1;
    typeof t == "string" && (s = !0, t = [t]);
    const r = this.resolver.resolveBundle(t), n = {}, o = Object.keys(r);
    let a = 0;
    const h = [], l = () => {
      e?.(h.reduce((u, f) => u + f, 0) / a);
    }, c = o.map((u, f) => {
      const d = r[u], _ = Object.values(d), m = [...new Set(_.flat())].reduce((g, y) => g + (y.progressSize || 1), 0);
      return h.push(0), a += m, this._mapLoadToResolve(d, (g) => {
        h[f] = g * m, l();
      }).then((g) => {
        n[u] = g;
      });
    });
    return await Promise.all(c), s ? n[t[0]] : n;
  }
  /**
   * Initiates background loading of assets. This allows assets to be loaded passively while other operations
   * continue, making them instantly available when needed later.
   *
   * Background loading is useful for:
   * - Preloading game levels while in a menu
   * - Loading non-critical assets during gameplay
   * - Reducing visible loading screens
   * @param urls - Single URL/alias or array of URLs/aliases to load in the background
   * @example
   * ```ts
   * // Basic background loading
   * Assets.backgroundLoad('images/level2-assets.png');
   *
   * // Background load multiple assets
   * Assets.backgroundLoad([
   *     'images/sprite1.png',
   *     'images/sprite2.png',
   *     'images/background.png'
   * ]);
   *
   * // Later, when you need the assets
   * const textures = await Assets.load([
   *     'images/sprite1.png',
   *     'images/sprite2.png'
   * ]); // Resolves immediately if background loading completed
   * ```
   * @remarks
   * - Background loading happens one asset at a time to avoid blocking the main thread
   * - Loading can be interrupted safely by calling `Assets.load()`
   * - Assets are cached as they complete loading
   * - No progress tracking is available for background loading
   */
  async backgroundLoad(t) {
    this._initialized || await this.init(), typeof t == "string" && (t = [t]);
    const e = this.resolver.resolve(t);
    this._backgroundLoader.add(Object.values(e));
  }
  /**
   * Initiates background loading of asset bundles. Similar to backgroundLoad but works with
   * predefined bundles of assets.
   *
   * Perfect for:
   * - Preloading level bundles during gameplay
   * - Loading UI assets during splash screens
   * - Preparing assets for upcoming game states
   * @param bundleIds - Single bundle ID or array of bundle IDs to load in the background
   * @example
   * ```ts
   * // Define bundles in your manifest
   * await Assets.init({
   *     manifest: {
   *         bundles: [
   *             {
   *               name: 'home',
   *               assets: [
   *                 {
   *                     alias: 'background',
   *                     src: 'images/home-bg.png',
   *                 },
   *                 {
   *                     alias: 'logo',
   *                     src: 'images/logo.png',
   *                 }
   *              ]
   *            },
   *            {
   *             name: 'level-1',
   *             assets: [
   *                 {
   *                     alias: 'background',
   *                     src: 'images/level1/bg.png',
   *                 },
   *                 {
   *                     alias: 'sprites',
   *                     src: 'images/level1/sprites.json'
   *                 }
   *             ]
   *         }]
   *     }
   * });
   *
   * // Load the home screen assets right away
   * await Assets.loadBundle('home');
   * showHomeScreen();
   *
   * // Start background loading while showing home screen
   * Assets.backgroundLoadBundle('level-1');
   *
   * // When player starts level, load completes faster
   * await Assets.loadBundle('level-1');
   * hideHomeScreen();
   * startLevel();
   * ```
   * @remarks
   * - Bundle assets are loaded one at a time
   * - Loading can be interrupted safely by calling `Assets.loadBundle()`
   * - Assets are cached as they complete loading
   * - Requires bundles to be registered via manifest or `addBundle`
   * @see {@link Assets.addBundle} For adding bundles programmatically
   * @see {@link Assets.loadBundle} For immediate bundle loading
   * @see {@link AssetsManifest} For manifest format details
   */
  async backgroundLoadBundle(t) {
    this._initialized || await this.init(), typeof t == "string" && (t = [t]);
    const e = this.resolver.resolveBundle(t);
    Object.values(e).forEach((s) => {
      this._backgroundLoader.add(Object.values(s));
    });
  }
  /**
   * Only intended for development purposes.
   * This will wipe the resolver and caches.
   * You will need to reinitialize the Asset
   * @internal
   */
  reset() {
    this.resolver.reset(), this.loader.reset(), this.cache.reset(), this._initialized = !1;
  }
  get(t) {
    if (typeof t == "string")
      return K.get(t);
    const e = {};
    for (let s = 0; s < t.length; s++)
      e[s] = K.get(t[s]);
    return e;
  }
  /**
   * helper function to map resolved assets back to loaded assets
   * @param resolveResults - the resolve results from the resolver
   * @param progressOrLoadOptions - the progress callback or load options
   */
  async _mapLoadToResolve(t, e) {
    const s = [...new Set(Object.values(t))];
    this._backgroundLoader.active = !1;
    const r = await this.loader.load(s, e);
    this._backgroundLoader.active = !0;
    const n = {};
    return s.forEach((o) => {
      const a = r[o.src], h = [o.src];
      o.alias && h.push(...o.alias), h.forEach((l) => {
        n[l] = a;
      }), K.set(h, a);
    }), n;
  }
  /**
   * Unloads assets and releases them from memory. This method ensures proper cleanup of
   * loaded assets when they're no longer needed.
   * @param urls - Single URL/alias or array of URLs/aliases to unload
   * @example
   * ```ts
   * // Unload a single asset
   * await Assets.unload('images/sprite.png');
   *
   * // Unload using an alias
   * await Assets.unload('hero'); // Unloads the asset registered with 'hero' alias
   *
   * // Unload multiple assets
   * await Assets.unload([
   *     'images/background.png',
   *     'images/character.png',
   *     'hero'
   * ]);
   *
   * // Unload and handle creation of new instances
   * await Assets.unload('hero');
   * const newHero = await Assets.load('hero'); // Will load fresh from source
   * ```
   * @remarks
   * > [!WARNING]
   * > Make sure assets aren't being used before unloading:
   * > - Remove sprites using the texture
   * > - Clear any references to the asset
   * > - Textures will be destroyed and can't be used after unloading
   * @throws {Error} If the asset is not found in cache
   */
  async unload(t) {
    this._initialized || await this.init();
    const e = ne(t).map((r) => typeof r != "string" ? r.src : r), s = this.resolver.resolve(e);
    await this._unloadFromResolved(s);
  }
  /**
   * Unloads all assets in a bundle. Use this to free memory when a bundle's assets
   * are no longer needed, such as when switching game levels.
   * @param bundleIds - Single bundle ID or array of bundle IDs to unload
   * @example
   * ```ts
   * // Define and load a bundle
   * Assets.addBundle('level-1', {
   *     background: 'level1/bg.png',
   *     sprites: 'level1/sprites.json',
   *     music: 'level1/music.mp3'
   * });
   *
   * // Load the bundle
   * const level1 = await Assets.loadBundle('level-1');
   *
   * // Use the assets
   * const background = Sprite.from(level1.background);
   *
   * // When done with the level, unload everything
   * await Assets.unloadBundle('level-1');
   * // background sprite is now invalid!
   *
   * // Unload multiple bundles
   * await Assets.unloadBundle([
   *     'level-1',
   *     'level-2',
   *     'ui-elements'
   * ]);
   * ```
   * @remarks
   * > [!WARNING]
   * > - All assets in the bundle will be destroyed
   * > - Bundle needs to be reloaded to use assets again
   * > - Make sure no sprites or other objects are using the assets
   * @throws {Error} If the bundle is not found
   * @see {@link Assets.addBundle} For adding bundles
   * @see {@link Assets.loadBundle} For loading bundles
   */
  async unloadBundle(t) {
    this._initialized || await this.init(), t = ne(t);
    const e = this.resolver.resolveBundle(t), s = Object.keys(e).map((r) => this._unloadFromResolved(e[r]));
    await Promise.all(s);
  }
  async _unloadFromResolved(t) {
    const e = Object.values(t);
    e.forEach((s) => {
      K.remove(s.src);
    }), await this.loader.unload(e);
  }
  /**
   * Detects the supported formats for the browser, and returns an array of supported formats, respecting
   * the users preferred formats order.
   * @param options - the options to use when detecting formats
   * @param options.preferredFormats - the preferred formats to use
   * @param options.skipDetections - if we should skip the detections altogether
   * @param options.detections - the detections to use
   * @returns - the detected formats
   */
  async _detectFormats(t) {
    let e = [];
    t.preferredFormats && (e = Array.isArray(t.preferredFormats) ? t.preferredFormats : [t.preferredFormats]);
    for (const s of t.detections)
      t.skipDetections || await s.test() ? e = await s.add(e) : t.skipDetections || (e = await s.remove(e));
    return e = e.filter((s, r) => e.indexOf(s) === r), e;
  }
  /**
   * All the detection parsers currently added to the Assets class.
   * @advanced
   */
  get detections() {
    return this._detections;
  }
  /**
   * Sets global preferences for asset loading behavior. This method configures how assets
   * are loaded and processed across all parsers.
   * @param preferences - Asset loading preferences
   * @example
   * ```ts
   * // Basic preferences
   * Assets.setPreferences({
   *     crossOrigin: 'anonymous',
   *     parseAsGraphicsContext: false
   * });
   * ```
   * @remarks
   * Preferences are applied to all compatible parsers and affect future asset loading.
   * Common preferences include:
   * - `crossOrigin`: CORS setting for loaded assets
   * - `preferWorkers`: Whether to use web workers for loading textures
   * - `preferCreateImageBitmap`: Use `createImageBitmap` for texture creation. Turning this off will use the `Image` constructor instead.
   * @see {@link AssetsPreferences} For all available preferences
   */
  setPreferences(t) {
    this.loader.parsers.forEach((e) => {
      e.config && Object.keys(e.config).filter((s) => s in t).forEach((s) => {
        e.config[s] = t[s];
      });
    });
  }
}
const ms = new nm();
pt.handleByList(F.LoadParser, ms.loader.parsers).handleByList(F.ResolveParser, ms.resolver.parsers).handleByList(F.CacheParser, ms.cache.parsers).handleByList(F.DetectionParser, ms.detections);
pt.add(
  y_,
  b_,
  x_,
  T_,
  v_,
  A_,
  S_,
  k_,
  R_,
  U_,
  N_,
  Yl,
  im,
  m_,
  __,
  lo,
  rm
);
const Va = {
  loader: F.LoadParser,
  resolver: F.ResolveParser,
  cache: F.CacheParser,
  detection: F.DetectionParser
};
pt.handle(F.Asset, (i) => {
  const t = i.ref;
  Object.entries(Va).filter(([e]) => !!t[e]).forEach(([e, s]) => pt.add(Object.assign(
    t[e],
    // Allow the function to optionally define it's own
    // ExtensionMetadata, the use cases here is priority for LoaderParsers
    { extension: t[e].extension ?? s }
  )));
}, (i) => {
  const t = i.ref;
  Object.keys(Va).filter((e) => !!t[e]).forEach((e) => pt.remove(t[e]));
});
const Xl = class jl extends Cl {
  constructor(...t) {
    let e = t[0] ?? {};
    e instanceof Float32Array && (W(Z, "use new MeshGeometry({ positions, uvs, indices }) instead"), e = {
      positions: e,
      uvs: t[1],
      indices: t[2]
    }), e = { ...jl.defaultOptions, ...e };
    const s = e.positions || new Float32Array([0, 0, 1, 0, 1, 1, 0, 1]);
    let r = e.uvs;
    r || (e.positions ? r = new Float32Array(s.length) : r = new Float32Array([0, 0, 1, 0, 1, 1, 0, 1]));
    const n = e.indices || new Uint32Array([0, 1, 2, 0, 2, 3]), o = e.shrinkBuffersToFit, a = new Be({
      data: s,
      label: "attribute-mesh-positions",
      shrinkToFit: o,
      usage: dt.VERTEX | dt.COPY_DST
    }), h = new Be({
      data: r,
      label: "attribute-mesh-uvs",
      shrinkToFit: o,
      usage: dt.VERTEX | dt.COPY_DST
    }), l = new Be({
      data: n,
      label: "index-mesh-buffer",
      shrinkToFit: o,
      usage: dt.INDEX | dt.COPY_DST
    });
    super({
      attributes: {
        aPosition: {
          buffer: a,
          format: "float32x2",
          stride: 8,
          offset: 0
        },
        aUV: {
          buffer: h,
          format: "float32x2",
          stride: 8,
          offset: 0
        }
      },
      indexBuffer: l,
      topology: e.topology
    }), this.batchMode = "auto";
  }
  /** The positions of the mesh. */
  get positions() {
    return this.attributes.aPosition.buffer.data;
  }
  /**
   * Set the positions of the mesh.
   * When setting the positions, its important that the uvs array is at least as long as the positions array.
   * otherwise the geometry will not be valid.
   * @param {Float32Array} value - The positions of the mesh.
   */
  set positions(t) {
    this.attributes.aPosition.buffer.data = t;
  }
  /** The UVs of the mesh. */
  get uvs() {
    return this.attributes.aUV.buffer.data;
  }
  /**
   * Set the UVs of the mesh.
   * Its important that the uvs array you set is at least as long as the positions array.
   * otherwise the geometry will not be valid.
   * @param {Float32Array} value - The UVs of the mesh.
   */
  set uvs(t) {
    this.attributes.aUV.buffer.data = t;
  }
  /** The indices of the mesh. */
  get indices() {
    return this.indexBuffer.data;
  }
  set indices(t) {
    this.indexBuffer.data = t;
  }
};
Xl.defaultOptions = {
  topology: "triangle-list",
  shrinkBuffersToFit: !1
};
let om = Xl;
class am {
  /**
   * @param options - Options for the transform.
   * @param options.matrix - The matrix to use.
   * @param options.observer - The observer to use.
   */
  constructor({ matrix: t, observer: e } = {}) {
    this.dirty = !0, this._matrix = t ?? new z(), this.observer = e, this.position = new et(this, 0, 0), this.scale = new et(this, 1, 1), this.pivot = new et(this, 0, 0), this.skew = new et(this, 0, 0), this._rotation = 0, this._cx = 1, this._sx = 0, this._cy = 0, this._sy = 1;
  }
  /**
   * The transformation matrix computed from the transform's properties.
   * Combines position, scale, rotation, skew, and pivot into a single matrix.
   * @example
   * ```ts
   * // Get current matrix
   * const matrix = transform.matrix;
   * console.log(matrix.toString());
   * ```
   * @readonly
   * @see {@link Matrix} For matrix operations
   * @see {@link Transform.setFromMatrix} For setting transform from matrix
   */
  get matrix() {
    const t = this._matrix;
    return this.dirty && (t.a = this._cx * this.scale.x, t.b = this._sx * this.scale.x, t.c = this._cy * this.scale.y, t.d = this._sy * this.scale.y, t.tx = this.position.x - (this.pivot.x * t.a + this.pivot.y * t.c), t.ty = this.position.y - (this.pivot.x * t.b + this.pivot.y * t.d), this.dirty = !1), t;
  }
  /**
   * Called when a value changes.
   * @param point
   * @internal
   */
  _onUpdate(t) {
    this.dirty = !0, t === this.skew && this.updateSkew(), this.observer?._onUpdate(this);
  }
  /** Called when the skew or the rotation changes. */
  updateSkew() {
    this._cx = Math.cos(this._rotation + this.skew.y), this._sx = Math.sin(this._rotation + this.skew.y), this._cy = -Math.sin(this._rotation - this.skew.x), this._sy = Math.cos(this._rotation - this.skew.x), this.dirty = !0;
  }
  toString() {
    return `[pixi.js/math:Transform position=(${this.position.x}, ${this.position.y}) rotation=${this.rotation} scale=(${this.scale.x}, ${this.scale.y}) skew=(${this.skew.x}, ${this.skew.y}) ]`;
  }
  /**
   * Decomposes a matrix and sets the transforms properties based on it.
   * @example
   * ```ts
   * // Basic matrix decomposition
   * const transform = new Transform();
   * const matrix = new Matrix()
   *     .translate(100, 100)
   *     .rotate(Math.PI / 4)
   *     .scale(2, 2);
   *
   * transform.setFromMatrix(matrix);
   * console.log(transform.position.x); // 100
   * console.log(transform.rotation); // ~0.785 (π/4)
   * ```
   * @param matrix - The matrix to decompose
   * @see {@link Matrix#decompose} For the decomposition logic
   * @see {@link Transform#matrix} For getting the current matrix
   */
  setFromMatrix(t) {
    t.decompose(this), this.dirty = !0;
  }
  /**
   * The rotation of the object in radians.
   * @example
   * ```ts
   * // Basic rotation
   * transform.rotation = Math.PI / 4; // 45 degrees
   *
   * // Rotate around pivot point
   * transform.pivot.set(50, 50);
   * transform.rotation = Math.PI; // 180 degrees around pivot
   *
   * // Animate rotation
   * app.ticker.add(() => {
   *     transform.rotation += 0.1;
   * });
   * ```
   * @see {@link Transform#pivot} For rotation point
   * @see {@link Transform#skew} For skew effects
   */
  get rotation() {
    return this._rotation;
  }
  set rotation(t) {
    this._rotation !== t && (this._rotation = t, this._onUpdate(this.skew));
  }
}
const ql = class Yi extends dr {
  constructor(...t) {
    let e = t[0] || {};
    e instanceof O && (e = { texture: e }), t.length > 1 && (W(Z, "use new TilingSprite({ texture, width:100, height:100 }) instead"), e.width = t[1], e.height = t[2]), e = { ...Yi.defaultOptions, ...e };
    const {
      texture: s,
      anchor: r,
      tilePosition: n,
      tileScale: o,
      tileRotation: a,
      width: h,
      height: l,
      applyAnchorToTexture: c,
      roundPixels: u,
      ...f
    } = e ?? {};
    super({
      label: "TilingSprite",
      ...f
    }), this.renderPipeId = "tilingSprite", this.batched = !0, this.allowChildren = !1, this._anchor = new et(
      {
        _onUpdate: () => {
          this.onViewUpdate();
        }
      }
    ), this.applyAnchorToTexture = c, this.texture = s, this._width = h ?? s.width, this._height = l ?? s.height, this._tileTransform = new am({
      observer: {
        _onUpdate: () => this.onViewUpdate()
      }
    }), r && (this.anchor = r), this.tilePosition = n, this.tileScale = o, this.tileRotation = a, this.roundPixels = u ?? !1;
  }
  /**
   * Creates a new tiling sprite based on a source texture or image path.
   * This is a convenience method that automatically creates and manages textures.
   * @example
   * ```ts
   * // Create a new tiling sprite from an image path
   * const pattern = TilingSprite.from('pattern.png');
   * pattern.width = 300; // Set the width of the tiling area
   * pattern.height = 200; // Set the height of the tiling area
   *
   * // Create from options
   * const texture = Texture.from('pattern.png');
   * const pattern = TilingSprite.from(texture, {
   *     width: 300,
   *     height: 200,
   *     tileScale: { x: 0.5, y: 0.5 }
   * });
   * ```
   * @param source - The source to create the sprite from. Can be a path to an image or a texture
   * @param options - Additional options for the tiling sprite
   * @returns A new tiling sprite based on the source
   * @see {@link Texture.from} For texture creation details
   * @see {@link Assets} For asset loading and management
   */
  static from(t, e = {}) {
    return typeof t == "string" ? new Yi({
      texture: K.get(t),
      ...e
    }) : new Yi({
      texture: t,
      ...e
    });
  }
  /**
   * @see {@link TilingSpriteOptions.applyAnchorToTexture}
   * @deprecated since 8.0.0
   * @advanced
   */
  get uvRespectAnchor() {
    return W(Z, "uvRespectAnchor is deprecated, please use applyAnchorToTexture instead"), this.applyAnchorToTexture;
  }
  /** @advanced */
  set uvRespectAnchor(t) {
    W(Z, "uvRespectAnchor is deprecated, please use applyAnchorToTexture instead"), this.applyAnchorToTexture = t;
  }
  /**
   * Changes frame clamping in corresponding textureMatrix
   * Change to -0.5 to add a pixel to the edge, recommended for transparent trimmed textures in atlas
   * @default 0.5
   * @type {number}
   * @advanced
   */
  get clampMargin() {
    return this._texture.textureMatrix.clampMargin;
  }
  /** @advanced */
  set clampMargin(t) {
    this._texture.textureMatrix.clampMargin = t;
  }
  /**
   * The anchor sets the origin point of the sprite. The default value is taken from the {@link Texture}
   * and passed to the constructor.
   *
   * - The default is `(0,0)`, this means the sprite's origin is the top left.
   * - Setting the anchor to `(0.5,0.5)` means the sprite's origin is centered.
   * - Setting the anchor to `(1,1)` would mean the sprite's origin point will be the bottom right corner.
   *
   * If you pass only single parameter, it will set both x and y to the same value as shown in the example below.
   * @example
   * ```ts
   * // Center the anchor point
   * sprite.anchor = 0.5; // Sets both x and y to 0.5
   * sprite.position.set(400, 300); // Sprite will be centered at this position
   *
   * // Set specific x/y anchor points
   * sprite.anchor = {
   *     x: 1, // Right edge
   *     y: 0  // Top edge
   * };
   *
   * // Using individual coordinates
   * sprite.anchor.set(0.5, 1); // Center-bottom
   *
   * // For rotation around center
   * sprite.anchor.set(0.5);
   * sprite.rotation = Math.PI / 4; // 45 degrees around center
   *
   * // For scaling from center
   * sprite.anchor.set(0.5);
   * sprite.scale.set(2); // Scales from center point
   * ```
   */
  get anchor() {
    return this._anchor;
  }
  set anchor(t) {
    typeof t == "number" ? this._anchor.set(t) : this._anchor.copyFrom(t);
  }
  /**
   * The offset of the tiling texture.
   * Used to scroll or position the repeated pattern.
   * @example
   * ```ts
   * // Offset the tiling pattern by 100 pixels in both x and y directions
   * tilingSprite.tilePosition = { x: 100, y: 100 };
   * ```
   * @default {x: 0, y: 0}
   */
  get tilePosition() {
    return this._tileTransform.position;
  }
  set tilePosition(t) {
    this._tileTransform.position.copyFrom(t);
  }
  /**
   * Scale of the tiling texture.
   * Affects the size of each repeated instance of the texture.
   * @example
   * ```ts
   * // Scale the texture by 1.5 in both x and y directions
   * tilingSprite.tileScale = { x: 1.5, y: 1.5 };
   * ```
   * @default {x: 1, y: 1}
   */
  get tileScale() {
    return this._tileTransform.scale;
  }
  set tileScale(t) {
    typeof t == "number" ? this._tileTransform.scale.set(t) : this._tileTransform.scale.copyFrom(t);
  }
  set tileRotation(t) {
    this._tileTransform.rotation = t;
  }
  /**
   * Rotation of the tiling texture in radians.
   * This controls the rotation applied to the texture before tiling.
   * @example
   * ```ts
   * // Rotate the texture by 45 degrees (in radians)
   * tilingSprite.tileRotation = Math.PI / 4; // 45 degrees
   * ```
   * @default 0
   */
  get tileRotation() {
    return this._tileTransform.rotation;
  }
  /**
   * The transform object that controls the tiling texture's position, scale, and rotation.
   * This transform is independent of the sprite's own transform properties.
   * @example
   * ```ts
   * // Access transform properties directly
   * sprite.tileTransform.position.set(100, 50);
   * sprite.tileTransform.scale.set(2);
   * sprite.tileTransform.rotation = Math.PI / 4;
   *
   * // Create smooth scrolling animation
   * app.ticker.add(() => {
   *     sprite.tileTransform.position.x += 1;
   *     sprite.tileTransform.rotation += 0.01;
   * });
   *
   * // Reset transform
   * sprite.tileTransform.position.set(0);
   * sprite.tileTransform.scale.set(1);
   * sprite.tileTransform.rotation = 0;
   * ```
   * @returns {Transform} The transform object for the tiling texture
   * @see {@link Transform} For transform operations
   * @see {@link TilingSprite#tilePosition} For position control
   * @see {@link TilingSprite#tileScale} For scale control
   * @see {@link TilingSprite#tileRotation} For rotation control
   * @advanced
   */
  get tileTransform() {
    return this._tileTransform;
  }
  set texture(t) {
    t || (t = O.EMPTY);
    const e = this._texture;
    e !== t && (e && e.dynamic && e.off("update", this.onViewUpdate, this), t.dynamic && t.on("update", this.onViewUpdate, this), this._texture = t, this.onViewUpdate());
  }
  /**
   * The texture to use for tiling.
   * This is the image that will be repeated across the sprite.
   * @example
   * ```ts
   * // Use a texture from the asset cache
   * tilingSprite.texture = Texture.from('assets/pattern.png');
   * ```
   * @default Texture.WHITE
   */
  get texture() {
    return this._texture;
  }
  /**
   * The width of the tiling area. This defines how wide the area is that the texture will be tiled across.
   * @example
   * ```ts
   * // Create a tiling sprite
   * const sprite = new TilingSprite({
   *     texture: Texture.from('pattern.png'),
   *     width: 500,
   *     height: 300
   * });
   *
   * // Adjust width dynamically
   * sprite.width = 800; // Expands tiling area
   *
   * // Update on resize
   * window.addEventListener('resize', () => {
   *     sprite.width = app.screen.width;
   * });
   * ```
   * @see {@link TilingSprite#setSize} For setting both width and height efficiently
   * @see {@link TilingSprite#height} For setting height
   */
  set width(t) {
    this._width = t, this.onViewUpdate();
  }
  get width() {
    return this._width;
  }
  set height(t) {
    this._height = t, this.onViewUpdate();
  }
  /**
   * The height of the tiling area. This defines how tall the area is that the texture will be tiled across.
   * @example
   * ```ts
   * // Create a tiling sprite
   * const sprite = new TilingSprite({
   *     texture: Texture.from('pattern.png'),
   *     width: 500,
   *     height: 300
   * });
   *
   * // Adjust width dynamically
   * sprite.height = 800; // Expands tiling area
   *
   * // Update on resize
   * window.addEventListener('resize', () => {
   *     sprite.height = app.screen.height;
   * });
   * ```
   * @see {@link TilingSprite#setSize} For setting both width and height efficiently
   * @see {@link TilingSprite#width} For setting width
   */
  get height() {
    return this._height;
  }
  /**
   * Sets the size of the TilingSprite to the specified width and height.
   * This is faster than setting width and height separately as it only triggers one update.
   * @example
   * ```ts
   * // Set specific dimensions
   * sprite.setSize(300, 200); // Width: 300, Height: 200
   *
   * // Set uniform size (square)
   * sprite.setSize(400); // Width: 400, Height: 400
   *
   * // Set size using object
   * sprite.setSize({
   *     width: 500,
   *     height: 300
   * });
   * ```
   * @param value - This can be either a number for uniform sizing or a Size object with width/height properties
   * @param height - The height to set. Defaults to the value of `width` if not provided
   * @see {@link TilingSprite#width} For setting width only
   * @see {@link TilingSprite#height} For setting height only
   */
  setSize(t, e) {
    typeof t == "object" && (e = t.height ?? t.width, t = t.width), this._width = t, this._height = e ?? t, this.onViewUpdate();
  }
  /**
   * Retrieves the size of the TilingSprite as a {@link Size} object.
   * This method is more efficient than getting width and height separately as it only allocates one object.
   * @example
   * ```ts
   * // Get basic size
   * const size = sprite.getSize();
   * console.log(`Size: ${size.width}x${size.height}`);
   *
   * // Reuse existing size object
   * const reuseSize = { width: 0, height: 0 };
   * sprite.getSize(reuseSize);
   * ```
   * @param out - Optional object to store the size in, to avoid allocating a new object
   * @returns The size of the TilingSprite
   * @see {@link TilingSprite#width} For getting just the width
   * @see {@link TilingSprite#height} For getting just the height
   * @see {@link TilingSprite#setSize} For setting both width and height efficiently
   */
  getSize(t) {
    return t || (t = {}), t.width = this._width, t.height = this._height, t;
  }
  /** @private */
  updateBounds() {
    const t = this._bounds, e = this._anchor, s = this._width, r = this._height;
    t.minX = -e._x * s, t.maxX = t.minX + s, t.minY = -e._y * r, t.maxY = t.minY + r;
  }
  /**
   * Checks if the object contains the given point in local coordinates.
   * Takes into account the anchor offset when determining boundaries.
   * @example
   * ```ts
   * // Create a tiling sprite
   * const sprite = new TilingSprite({
   *     texture: Texture.from('pattern.png'),
   *     width: 200,
   *     height: 100,
   *     anchor: 0.5 // Center anchor
   * });
   *
   * // Basic point check
   * const contains = sprite.containsPoint({ x: 50, y: 25 });
   * console.log('Point is inside:', contains);
   *
   * // Check with different anchors
   * sprite.anchor.set(0); // Top-left anchor
   * console.log('Contains point:', sprite.containsPoint({ x: 150, y: 75 }));
   * ```
   * @param point - The point to check in local coordinates
   * @returns True if the point is within the sprite's bounds
   * @see {@link TilingSprite#toLocal} For converting global coordinates to local
   * @see {@link TilingSprite#anchor} For understanding boundary calculations
   */
  containsPoint(t) {
    const e = this._width, s = this._height, r = -e * this._anchor._x;
    let n = 0;
    return t.x >= r && t.x <= r + e && (n = -s * this._anchor._y, t.y >= n && t.y <= n + s);
  }
  /**
   * Destroys this sprite renderable and optionally its texture.
   * @param options - Options parameter. A boolean will act as if all options
   *  have been set to that value
   * @example
   * tilingSprite.destroy();
   * tilingSprite.destroy(true);
   * tilingSprite.destroy({ texture: true, textureSource: true });
   */
  destroy(t = !1) {
    if (super.destroy(t), this._anchor = null, this._tileTransform = null, this._bounds = null, typeof t == "boolean" ? t : t?.texture) {
      const s = typeof t == "boolean" ? t : t?.textureSource;
      this._texture.destroy(s);
    }
    this._texture = null;
  }
};
ql.defaultOptions = {
  /** The texture to use for the sprite. */
  texture: O.EMPTY,
  /** The anchor point of the sprite */
  anchor: { x: 0, y: 0 },
  /** The offset of the image that is being tiled. */
  tilePosition: { x: 0, y: 0 },
  /** Scaling of the image that is being tiled. */
  tileScale: { x: 1, y: 1 },
  /** The rotation of the image that is being tiled. */
  tileRotation: 0,
  /**
   * Flags whether the tiling pattern should originate from the origin instead of the top-left corner in
   * local space.
   *
   * This will make the texture coordinates assigned to each vertex dependent on the value of the anchor. Without
   * this, the top-left corner always gets the (0, 0) texture coordinate.
   * @default false
   */
  applyAnchorToTexture: !1
};
let Kl = ql;
class hm extends dr {
  constructor(t, e) {
    const { text: s, resolution: r, style: n, anchor: o, width: a, height: h, roundPixels: l, ...c } = t;
    super({
      ...c
    }), this.batched = !0, this._resolution = null, this._autoResolution = !0, this._didTextUpdate = !0, this._styleClass = e, this.text = s ?? "", this.style = n, this.resolution = r ?? null, this.allowChildren = !1, this._anchor = new et(
      {
        _onUpdate: () => {
          this.onViewUpdate();
        }
      }
    ), o && (this.anchor = o), this.roundPixels = l ?? !1, a !== void 0 && (this.width = a), h !== void 0 && (this.height = h);
  }
  /**
   * The anchor point of the text that controls the origin point for positioning and rotation.
   * Can be a number (same value for x/y) or a PointData object.
   * - (0,0) is top-left
   * - (0.5,0.5) is center
   * - (1,1) is bottom-right
   * ```ts
   * // Set anchor to center
   * const text = new Text({
   *     text: 'Hello Pixi!',
   *     anchor: 0.5 // Same as { x: 0.5, y: 0.5 }
   * });
   * // Set anchor to top-left
   * const text2 = new Text({
   *     text: 'Hello Pixi!',
   *     anchor: { x: 0, y: 0 } // Top-left corner
   * });
   * // Set anchor to bottom-right
   * const text3 = new Text({
   *     text: 'Hello Pixi!',
   *     anchor: { x: 1, y: 1 } // Bottom-right corner
   * });
   * ```
   * @default { x: 0, y: 0 }
   */
  get anchor() {
    return this._anchor;
  }
  set anchor(t) {
    typeof t == "number" ? this._anchor.set(t) : this._anchor.copyFrom(t);
  }
  /**
   * The text content to display. Use '\n' for line breaks.
   * Accepts strings, numbers, or objects with toString() method.
   * @example
   * ```ts
   * const text = new Text({
   *     text: 'Hello Pixi!',
   * });
   * const multilineText = new Text({
   *     text: 'Line 1\nLine 2\nLine 3',
   * });
   * const numberText = new Text({
   *     text: 12345, // Will be converted to '12345'
   * });
   * const objectText = new Text({
   *     text: { toString: () => 'Object Text' }, // Custom toString
   * });
   *
   * // Update text dynamically
   * text.text = 'Updated Text'; // Re-renders with new text
   * text.text = 67890; // Updates to '67890'
   * text.text = { toString: () => 'Dynamic Text' }; // Uses custom toString method
   * // Clear text
   * text.text = ''; // Clears the text
   * ```
   * @default ''
   */
  set text(t) {
    t = t.toString(), this._text !== t && (this._text = t, this.onViewUpdate());
  }
  get text() {
    return this._text;
  }
  /**
   * The resolution/device pixel ratio for rendering.
   * Higher values result in sharper text at the cost of performance.
   * Set to null for auto-resolution based on device.
   * @example
   * ```ts
   * const text = new Text({
   *     text: 'Hello Pixi!',
   *     resolution: 2 // High DPI for sharper text
   * });
   * const autoResText = new Text({
   *     text: 'Auto Resolution',
   *     resolution: null // Use device's pixel ratio
   * });
   * ```
   * @default null
   */
  set resolution(t) {
    this._autoResolution = t === null, this._resolution = t, this.onViewUpdate();
  }
  get resolution() {
    return this._resolution;
  }
  get style() {
    return this._style;
  }
  /**
   * The style configuration for the text.
   * Can be a TextStyle instance or a configuration object.
   * Supports canvas text styles, HTML text styles, and bitmap text styles.
   * @example
   * ```ts
   * const text = new Text({
   *     text: 'Styled Text',
   *     style: {
   *         fontSize: 24,
   *         fill: 0xff1010, // Red color
   *         fontFamily: 'Arial',
   *         align: 'center', // Center alignment
   *         stroke: { color: '#4a1850', width: 5 }, // Purple stroke
   *         dropShadow: {
   *             color: '#000000', // Black shadow
   *             blur: 4, // Shadow blur
   *             distance: 6 // Shadow distance
   *         }
   *     }
   * });
   * const htmlText = new HTMLText({
   *     text: 'HTML Styled Text',
   *     style: {
   *         fontSize: '20px',
   *         fill: 'blue',
   *         fontFamily: 'Verdana',
   *     }
   * });
   * const bitmapText = new BitmapText({
   *     text: 'Bitmap Styled Text',
   *     style: {
   *         fontName: 'Arial',
   *         fontSize: 32,
   *     }
   * })
   *
   * // Update style dynamically
   * text.style = {
   *     fontSize: 30, // Change font size
   *     fill: 0x00ff00, // Change color to green
   *     align: 'right', // Change alignment to right
   *     stroke: { color: '#000000', width: 2 }, // Add black stroke
   * }
   */
  set style(t) {
    t || (t = {}), this._style?.off("update", this.onViewUpdate, this), t instanceof this._styleClass ? this._style = t : this._style = new this._styleClass(t), this._style.on("update", this.onViewUpdate, this), this.onViewUpdate();
  }
  /**
   * The width of the sprite, setting this will actually modify the scale to achieve the value set.
   * @example
   * ```ts
   * // Set width directly
   * texture.width = 200;
   * console.log(texture.scale.x); // Scale adjusted to match width
   *
   * // For better performance when setting both width and height
   * texture.setSize(300, 400); // Avoids recalculating bounds twice
   * ```
   */
  get width() {
    return Math.abs(this.scale.x) * this.bounds.width;
  }
  set width(t) {
    this._setWidth(t, this.bounds.width);
  }
  /**
   * The height of the sprite, setting this will actually modify the scale to achieve the value set.
   * @example
   * ```ts
   * // Set height directly
   * texture.height = 200;
   * console.log(texture.scale.y); // Scale adjusted to match height
   *
   * // For better performance when setting both width and height
   * texture.setSize(300, 400); // Avoids recalculating bounds twice
   * ```
   */
  get height() {
    return Math.abs(this.scale.y) * this.bounds.height;
  }
  set height(t) {
    this._setHeight(t, this.bounds.height);
  }
  /**
   * Retrieves the size of the Text as a [Size]{@link Size} object based on the texture dimensions and scale.
   * This is faster than getting width and height separately as it only calculates the bounds once.
   * @example
   * ```ts
   * // Basic size retrieval
   * const text = new Text({
   *     text: 'Hello Pixi!',
   *     style: { fontSize: 24 }
   * });
   * const size = text.getSize();
   * console.log(`Size: ${size.width}x${size.height}`);
   *
   * // Reuse existing size object
   * const reuseSize = { width: 0, height: 0 };
   * text.getSize(reuseSize);
   * ```
   * @param out - Optional object to store the size in, to avoid allocating a new object
   * @returns The size of the Sprite
   * @see {@link Text#width} For getting just the width
   * @see {@link Text#height} For getting just the height
   * @see {@link Text#setSize} For setting both width and height
   */
  getSize(t) {
    return t || (t = {}), t.width = Math.abs(this.scale.x) * this.bounds.width, t.height = Math.abs(this.scale.y) * this.bounds.height, t;
  }
  /**
   * Sets the size of the Text to the specified width and height.
   * This is faster than setting width and height separately as it only recalculates bounds once.
   * @example
   * ```ts
   * // Basic size setting
   * const text = new Text({
   *    text: 'Hello Pixi!',
   *    style: { fontSize: 24 }
   * });
   * text.setSize(100, 200); // Width: 100, Height: 200
   *
   * // Set uniform size
   * text.setSize(100); // Sets both width and height to 100
   *
   * // Set size with object
   * text.setSize({
   *     width: 200,
   *     height: 300
   * });
   * ```
   * @param value - This can be either a number or a {@link Size} object
   * @param height - The height to set. Defaults to the value of `width` if not provided
   * @see {@link Text#width} For setting width only
   * @see {@link Text#height} For setting height only
   */
  setSize(t, e) {
    typeof t == "object" ? (e = t.height ?? t.width, t = t.width) : e ?? (e = t), t !== void 0 && this._setWidth(t, this.bounds.width), e !== void 0 && this._setHeight(e, this.bounds.height);
  }
  /**
   * Checks if the object contains the given point in local coordinates.
   * Uses the text's bounds for hit testing.
   * @example
   * ```ts
   * // Basic point check
   * const localPoint = { x: 50, y: 25 };
   * const contains = text.containsPoint(localPoint);
   * console.log('Point is inside:', contains);
   * ```
   * @param point - The point to check in local coordinates
   * @returns True if the point is within the text's bounds
   * @see {@link Container#toLocal} For converting global coordinates to local
   */
  containsPoint(t) {
    const e = this.bounds.width, s = this.bounds.height, r = -e * this.anchor.x;
    let n = 0;
    return t.x >= r && t.x <= r + e && (n = -s * this.anchor.y, t.y >= n && t.y <= n + s);
  }
  /** @internal */
  onViewUpdate() {
    this.didViewUpdate || (this._didTextUpdate = !0), super.onViewUpdate();
  }
  /**
   * Destroys this text renderable and optionally its style texture.
   * @param options - Options parameter. A boolean will act as if all options
   *  have been set to that value
   * @example
   * // Destroys the text and its style
   * text.destroy({ style: true, texture: true, textureSource: true });
   * text.destroy(true);
   * text.destroy() // Destroys the text, but not its style
   */
  destroy(t = !1) {
    super.destroy(t), this.owner = null, this._bounds = null, this._anchor = null, (typeof t == "boolean" ? t : t?.style) && this._style.destroy(t), this._style = null, this._text = null;
  }
  /**
   * Returns a unique key for this instance.
   * This key is used for caching.
   * @returns {string} Unique key for the instance
   */
  get styleKey() {
    return `${this._text}:${this._style.styleKey}:${this._resolution}`;
  }
}
function lm(i, t) {
  let e = i[0] ?? {};
  return (typeof e == "string" || i[1]) && (W(Z, `use new ${t}({ text: "hi!", style }) instead`), e = {
    text: e,
    style: i[1]
  }), e;
}
let Ve = null, be = null;
function cm(i, t) {
  Ve || (Ve = q.get().createCanvas(256, 128), be = Ve.getContext("2d", { willReadFrequently: !0 }), be.globalCompositeOperation = "copy", be.globalAlpha = 1), (Ve.width < i || Ve.height < t) && (Ve.width = Ss(i), Ve.height = Ss(t));
}
function Na(i, t, e) {
  for (let s = 0, r = 4 * e * t; s < t; ++s, r += 4)
    if (i[r + 3] !== 0)
      return !1;
  return !0;
}
function Ha(i, t, e, s, r) {
  const n = 4 * t;
  for (let o = s, a = s * n + 4 * e; o <= r; ++o, a += n)
    if (i[a + 3] !== 0)
      return !1;
  return !0;
}
function um(...i) {
  let t = i[0];
  t.canvas || (t = { canvas: i[0], resolution: i[1] });
  const { canvas: e } = t, s = Math.min(t.resolution ?? 1, 1), r = t.width ?? e.width, n = t.height ?? e.height;
  let o = t.output;
  if (cm(r, n), !be)
    throw new TypeError("Failed to get canvas 2D context");
  be.drawImage(
    e,
    0,
    0,
    r,
    n,
    0,
    0,
    r * s,
    n * s
  );
  const h = be.getImageData(0, 0, r, n).data;
  let l = 0, c = 0, u = r - 1, f = n - 1;
  for (; c < n && Na(h, r, c); )
    ++c;
  if (c === n)
    return tt.EMPTY;
  for (; Na(h, r, f); )
    --f;
  for (; Ha(h, r, l, c, f); )
    ++l;
  for (; Ha(h, r, u, c, f); )
    --u;
  return ++u, ++f, be.globalCompositeOperation = "source-over", be.strokeRect(l, c, u - l, f - c), be.globalCompositeOperation = "copy", o ?? (o = new tt()), o.set(l / s, c / s, (u - l) / s, (f - c) / s), o;
}
const $a = new tt();
class dm {
  /**
   * Creates a canvas with the specified text rendered to it.
   *
   * Generates a canvas of appropriate size, renders the text with the provided style,
   * and returns both the canvas/context and a Rectangle representing the text bounds.
   *
   * When trim is enabled in the style, the frame will represent the bounds of the
   * non-transparent pixels, which can be smaller than the full canvas.
   * @param options - The options for generating the text canvas
   * @param options.text - The text to render
   * @param options.style - The style to apply to the text
   * @param options.resolution - The resolution of the canvas (defaults to 1)
   * @param options.padding
   * @returns An object containing the canvas/context and the frame (bounds) of the text
   */
  getCanvasAndContext(t) {
    const { text: e, style: s, resolution: r = 1 } = t, n = s._getFinalPadding(), o = pe.measureText(e || " ", s), a = Math.ceil(Math.ceil(Math.max(1, o.width) + n * 2) * r), h = Math.ceil(Math.ceil(Math.max(1, o.height) + n * 2) * r), l = di.getOptimalCanvasAndContext(a, h);
    this._renderTextToCanvas(e, s, n, r, l);
    const c = s.trim ? um({ canvas: l.canvas, width: a, height: h, resolution: 1, output: $a }) : $a.set(0, 0, a, h);
    return {
      canvasAndContext: l,
      frame: c
    };
  }
  /**
   * Returns a canvas and context to the pool.
   *
   * This should be called when you're done with the canvas to allow reuse
   * and prevent memory leaks.
   * @param canvasAndContext - The canvas and context to return to the pool
   */
  returnCanvasAndContext(t) {
    di.returnCanvasAndContext(t);
  }
  /**
   * Renders text to its canvas, and updates its texture.
   * @param text - The text to render
   * @param style - The style of the text
   * @param padding - The padding of the text
   * @param resolution - The resolution of the text
   * @param canvasAndContext - The canvas and context to render the text to
   */
  _renderTextToCanvas(t, e, s, r, n) {
    const { canvas: o, context: a } = n, h = Zi(e), l = pe.measureText(t || " ", e), c = l.lines, u = l.lineHeight, f = l.lineWidths, d = l.maxLineWidth, _ = l.fontProperties, p = o.height;
    if (a.resetTransform(), a.scale(r, r), a.textBaseline = e.textBaseline, e._stroke?.width) {
      const x = e._stroke;
      a.lineWidth = x.width, a.miterLimit = x.miterLimit, a.lineJoin = x.join, a.lineCap = x.cap;
    }
    a.font = h;
    let m, g;
    const y = e.dropShadow ? 2 : 1;
    for (let x = 0; x < y; ++x) {
      const b = e.dropShadow && x === 0, A = b ? Math.ceil(Math.max(1, p) + s * 2) : 0, w = A * r;
      if (b) {
        a.fillStyle = "black", a.strokeStyle = "black";
        const S = e.dropShadow, C = S.color, P = S.alpha;
        a.shadowColor = ft.shared.setValue(C).setAlpha(P).toRgbaString();
        const B = S.blur * r, I = S.distance * r;
        a.shadowBlur = B, a.shadowOffsetX = Math.cos(S.angle) * I, a.shadowOffsetY = Math.sin(S.angle) * I + w;
      } else {
        if (a.fillStyle = e._fill ? tr(e._fill, a, l, s * 2) : null, e._stroke?.width) {
          const S = e._stroke.width * 0.5 + s * 2;
          a.strokeStyle = tr(e._stroke, a, l, S);
        }
        a.shadowColor = "black";
      }
      let v = (u - _.fontSize) / 2;
      u - _.fontSize < 0 && (v = 0);
      const T = e._stroke?.width ?? 0;
      for (let S = 0; S < c.length; S++)
        m = T / 2, g = T / 2 + S * u + _.ascent + v, e.align === "right" ? m += d - f[S] : e.align === "center" && (m += (d - f[S]) / 2), e._stroke?.width && this._drawLetterSpacing(
          c[S],
          e,
          n,
          m + s,
          g + s - A,
          !0
        ), e._fill !== void 0 && this._drawLetterSpacing(
          c[S],
          e,
          n,
          m + s,
          g + s - A
        );
    }
  }
  /**
   * Render the text with letter-spacing.
   *
   * This method handles rendering text with the correct letter spacing, using either:
   * 1. Native letter spacing if supported by the browser
   * 2. Manual letter spacing calculation if not natively supported
   *
   * For manual letter spacing, it calculates the position of each character
   * based on its width and the desired spacing.
   * @param text - The text to draw
   * @param style - The text style to apply
   * @param canvasAndContext - The canvas and context to draw to
   * @param x - Horizontal position to draw the text
   * @param y - Vertical position to draw the text
   * @param isStroke - Whether to render the stroke (true) or fill (false)
   * @private
   */
  _drawLetterSpacing(t, e, s, r, n, o = !1) {
    const { context: a } = s, h = e.letterSpacing;
    let l = !1;
    if (pe.experimentalLetterSpacingSupported && (pe.experimentalLetterSpacing ? (a.letterSpacing = `${h}px`, a.textLetterSpacing = `${h}px`, l = !0) : (a.letterSpacing = "0px", a.textLetterSpacing = "0px")), h === 0 || l) {
      o ? a.strokeText(t, r, n) : a.fillText(t, r, n);
      return;
    }
    let c = r;
    const u = pe.graphemeSegmenter(t);
    let f = a.measureText(t).width, d = 0;
    for (let _ = 0; _ < u.length; ++_) {
      const p = u[_];
      o ? a.strokeText(p, c, n) : a.fillText(p, c, n);
      let m = "";
      for (let g = _ + 1; g < u.length; ++g)
        m += u[g];
      d = a.measureText(m).width, c += f - d + h, f = d;
    }
  }
}
const Ya = new dm();
class fm extends hm {
  constructor(...t) {
    const e = lm(t, "Text");
    super(e, ui), this.renderPipeId = "text", e.textureStyle && (this.textureStyle = e.textureStyle instanceof Ts ? e.textureStyle : new Ts(e.textureStyle));
  }
  /** @private */
  updateBounds() {
    const t = this._bounds, e = this._anchor;
    let s = 0, r = 0;
    if (this._style.trim) {
      const { frame: n, canvasAndContext: o } = Ya.getCanvasAndContext({
        text: this.text,
        style: this._style,
        resolution: 1
      });
      Ya.returnCanvasAndContext(o), s = n.width, r = n.height;
    } else {
      const n = pe.measureText(
        this._text,
        this._style
      );
      s = n.width, r = n.height;
    }
    t.minX = -e._x * s, t.maxX = t.minX + s, t.minY = -e._y * r, t.maxY = t.minY + r;
  }
}
const Zl = class Ql extends om {
  constructor(...t) {
    super({});
    let e = t[0] ?? {};
    typeof e == "number" && (W(Z, "PlaneGeometry constructor changed please use { width, height, verticesX, verticesY } instead"), e = {
      width: e,
      height: t[1],
      verticesX: t[2],
      verticesY: t[3]
    }), this.build(e);
  }
  /**
   * Refreshes plane coordinates
   * @param options - Options to be applied to plane geometry
   */
  build(t) {
    t = { ...Ql.defaultOptions, ...t }, this.verticesX = this.verticesX ?? t.verticesX, this.verticesY = this.verticesY ?? t.verticesY, this.width = this.width ?? t.width, this.height = this.height ?? t.height;
    const e = this.verticesX * this.verticesY, s = [], r = [], n = [], o = this.verticesX - 1, a = this.verticesY - 1, h = this.width / o, l = this.height / a;
    for (let u = 0; u < e; u++) {
      const f = u % this.verticesX, d = u / this.verticesX | 0;
      s.push(f * h, d * l), r.push(f / o, d / a);
    }
    const c = o * a;
    for (let u = 0; u < c; u++) {
      const f = u % o, d = u / o | 0, _ = d * this.verticesX + f, p = d * this.verticesX + f + 1, m = (d + 1) * this.verticesX + f, g = (d + 1) * this.verticesX + f + 1;
      n.push(
        _,
        p,
        m,
        p,
        g,
        m
      );
    }
    this.buffers[0].data = new Float32Array(s), this.buffers[1].data = new Float32Array(r), this.indexBuffer.data = new Uint32Array(n), this.buffers[0].update(), this.buffers[1].update(), this.indexBuffer.update();
  }
};
Zl.defaultOptions = {
  width: 100,
  height: 100,
  verticesX: 10,
  verticesY: 10
};
let pm = Zl;
const Jl = class tc extends pm {
  constructor(t = {}) {
    t = { ...tc.defaultOptions, ...t }, super({
      width: t.width,
      height: t.height,
      verticesX: 4,
      verticesY: 4
    }), this.update(t);
  }
  /**
   * Updates the NineSliceGeometry with the options.
   * @param options - The options of the NineSliceGeometry.
   */
  update(t) {
    this.width = t.width ?? this.width, this.height = t.height ?? this.height, this._originalWidth = t.originalWidth ?? this._originalWidth, this._originalHeight = t.originalHeight ?? this._originalHeight, this._leftWidth = t.leftWidth ?? this._leftWidth, this._rightWidth = t.rightWidth ?? this._rightWidth, this._topHeight = t.topHeight ?? this._topHeight, this._bottomHeight = t.bottomHeight ?? this._bottomHeight, this._anchorX = t.anchor?.x, this._anchorY = t.anchor?.y, this.updateUvs(), this.updatePositions();
  }
  /** Updates the positions of the vertices. */
  updatePositions() {
    const t = this.positions, {
      width: e,
      height: s,
      _leftWidth: r,
      _rightWidth: n,
      _topHeight: o,
      _bottomHeight: a,
      _anchorX: h,
      _anchorY: l
    } = this, c = r + n, u = e > c ? 1 : e / c, f = o + a, d = s > f ? 1 : s / f, _ = Math.min(u, d), p = h * e, m = l * s;
    t[0] = t[8] = t[16] = t[24] = -p, t[2] = t[10] = t[18] = t[26] = r * _ - p, t[4] = t[12] = t[20] = t[28] = e - n * _ - p, t[6] = t[14] = t[22] = t[30] = e - p, t[1] = t[3] = t[5] = t[7] = -m, t[9] = t[11] = t[13] = t[15] = o * _ - m, t[17] = t[19] = t[21] = t[23] = s - a * _ - m, t[25] = t[27] = t[29] = t[31] = s - m, this.getBuffer("aPosition").update();
  }
  /** Updates the UVs of the vertices. */
  updateUvs() {
    const t = this.uvs;
    t[0] = t[8] = t[16] = t[24] = 0, t[1] = t[3] = t[5] = t[7] = 0, t[6] = t[14] = t[22] = t[30] = 1, t[25] = t[27] = t[29] = t[31] = 1;
    const e = 1 / this._originalWidth, s = 1 / this._originalHeight;
    t[2] = t[10] = t[18] = t[26] = e * this._leftWidth, t[9] = t[11] = t[13] = t[15] = s * this._topHeight, t[4] = t[12] = t[20] = t[28] = 1 - e * this._rightWidth, t[17] = t[19] = t[21] = t[23] = 1 - s * this._bottomHeight, this.getBuffer("aUV").update();
  }
};
Jl.defaultOptions = {
  /** The width of the NineSlicePlane, setting this will actually modify the vertices and UV's of this plane. */
  width: 100,
  /** The height of the NineSlicePlane, setting this will actually modify the vertices and UV's of this plane. */
  height: 100,
  /** The width of the left column. */
  leftWidth: 10,
  /** The height of the top row. */
  topHeight: 10,
  /** The width of the right column. */
  rightWidth: 10,
  /** The height of the bottom row. */
  bottomHeight: 10,
  /** The original width of the texture */
  originalWidth: 100,
  /** The original height of the texture */
  originalHeight: 100
};
let cs = Jl;
const ec = class sc extends dr {
  constructor(t) {
    t instanceof O && (t = { texture: t });
    const {
      width: e,
      height: s,
      anchor: r,
      leftWidth: n,
      rightWidth: o,
      topHeight: a,
      bottomHeight: h,
      texture: l,
      roundPixels: c,
      ...u
    } = t;
    super({
      label: "NineSliceSprite",
      ...u
    }), this.renderPipeId = "nineSliceSprite", this.batched = !0, this._leftWidth = n ?? l?.defaultBorders?.left ?? cs.defaultOptions.leftWidth, this._topHeight = a ?? l?.defaultBorders?.top ?? cs.defaultOptions.topHeight, this._rightWidth = o ?? l?.defaultBorders?.right ?? cs.defaultOptions.rightWidth, this._bottomHeight = h ?? l?.defaultBorders?.bottom ?? cs.defaultOptions.bottomHeight, this._width = e ?? l.width ?? cs.defaultOptions.width, this._height = s ?? l.height ?? cs.defaultOptions.height, this.allowChildren = !1, this.texture = l ?? sc.defaultOptions.texture, this.roundPixels = c ?? !1, this._anchor = new et(
      {
        _onUpdate: () => {
          this.onViewUpdate();
        }
      }
    ), r ? this.anchor = r : this.texture.defaultAnchor && (this.anchor = this.texture.defaultAnchor);
  }
  /**
   * The anchor sets the origin point of the sprite. The default value is taken from the {@link Texture}
   * and passed to the constructor.
   *
   * - The default is `(0,0)`, this means the sprite's origin is the top left.
   * - Setting the anchor to `(0.5,0.5)` means the sprite's origin is centered.
   * - Setting the anchor to `(1,1)` would mean the sprite's origin point will be the bottom right corner.
   *
   * If you pass only single parameter, it will set both x and y to the same value as shown in the example below.
   * @example
   * ```ts
   * // Center the anchor point
   * sprite.anchor = 0.5; // Sets both x and y to 0.5
   * sprite.position.set(400, 300); // Sprite will be centered at this position
   *
   * // Set specific x/y anchor points
   * sprite.anchor = {
   *     x: 1, // Right edge
   *     y: 0  // Top edge
   * };
   *
   * // Using individual coordinates
   * sprite.anchor.set(0.5, 1); // Center-bottom
   *
   * // For rotation around center
   * sprite.anchor.set(0.5);
   * sprite.rotation = Math.PI / 4; // 45 degrees around center
   *
   * // For scaling from center
   * sprite.anchor.set(0.5);
   * sprite.scale.set(2); // Scales from center point
   * ```
   */
  get anchor() {
    return this._anchor;
  }
  set anchor(t) {
    typeof t == "number" ? this._anchor.set(t) : this._anchor.copyFrom(t);
  }
  /**
   * The width of the NineSliceSprite, setting this will actually modify the vertices and UV's of this plane.
   * The width affects how the middle sections are scaled.
   * @example
   * ```ts
   * // Create a nine-slice sprite with fixed width
   * const panel = new NineSliceSprite({
   *     texture: Texture.from('panel.png'),
   *     width: 200  // Sets initial width
   * });
   *
   * // Adjust width dynamically
   * panel.width = 300;  // Stretches middle sections
   * ```
   * @see {@link NineSliceSprite#setSize} For setting both width and height efficiently
   * @see {@link NineSliceSprite#height} For setting height
   */
  get width() {
    return this._width;
  }
  set width(t) {
    this._width = t, this.onViewUpdate();
  }
  /**
   * The height of the NineSliceSprite, setting this will actually modify the vertices and UV's of this plane.
   * The height affects how the middle sections are scaled.
   * @example
   * ```ts
   * // Create a nine-slice sprite with fixed height
   * const panel = new NineSliceSprite({
   *     texture: Texture.from('panel.png'),
   *     height: 150  // Sets initial height
   * });
   *
   * // Adjust height dynamically
   * panel.height = 200;  // Stretches middle sections
   *
   * // Create responsive UI element
   * const dialog = new NineSliceSprite({
   *     texture: Texture.from('dialog.png'),
   *     topHeight: 30,
   *     bottomHeight: 30,
   *     height: parent.height * 0.5  // 50% of parent height
   * });
   * ```
   * @see {@link NineSliceSprite#setSize} For setting both width and height efficiently
   * @see {@link NineSliceSprite#width} For setting width
   */
  get height() {
    return this._height;
  }
  set height(t) {
    this._height = t, this.onViewUpdate();
  }
  /**
   * Sets the size of the NineSliceSprite to the specified width and height.
   * This method directly modifies the vertices and UV coordinates of the sprite.
   *
   * Using this is more efficient than setting width and height separately as it only triggers one update.
   * @example
   * ```ts
   * // Set to specific dimensions
   * panel.setSize(300, 200); // Width: 300, Height: 200
   *
   * // Set uniform size
   * panel.setSize(200); // Makes a square 200x200
   *
   * // Set size using object
   * panel.setSize({
   *     width: 400,
   *     height: 300
   * });
   * ```
   * @param value - This can be either a number or a Size object with width/height properties
   * @param height - The height to set. Defaults to the value of `width` if not provided
   * @see {@link NineSliceSprite#width} For setting width only
   * @see {@link NineSliceSprite#height} For setting height only
   */
  setSize(t, e) {
    typeof t == "object" && (e = t.height ?? t.width, t = t.width), this._width = t, this._height = e ?? t, this.onViewUpdate();
  }
  /**
   * Retrieves the size of the NineSliceSprite as a [Size]{@link Size} object.
   * This method is more efficient than getting width and height separately.
   * @example
   * ```ts
   * // Get basic size
   * const size = panel.getSize();
   * console.log(`Size: ${size.width}x${size.height}`);
   *
   * // Reuse existing size object
   * const reuseSize = { width: 0, height: 0 };
   * panel.getSize(reuseSize);
   * ```
   * @param out - Optional object to store the size in, to avoid allocating a new object
   * @returns The size of the NineSliceSprite
   * @see {@link NineSliceSprite#width} For getting just the width
   * @see {@link NineSliceSprite#height} For getting just the height
   * @see {@link NineSliceSprite#setSize} For setting both width and height efficiently
   */
  getSize(t) {
    return t || (t = {}), t.width = this._width, t.height = this._height, t;
  }
  /**
   * Width of the left vertical bar (A).
   * Controls the size of the left edge that remains unscaled
   * @example
   * ```ts
   * const sprite = new NineSliceSprite({ ..., leftWidth: 20 });
   * sprite.leftWidth = 20; // Set left border width
   * ```
   * @default 10
   */
  get leftWidth() {
    return this._leftWidth;
  }
  set leftWidth(t) {
    this._leftWidth = t, this.onViewUpdate();
  }
  /**
   * Height of the top horizontal bar (C).
   * Controls the size of the top edge that remains unscaled
   * @example
   * ```ts
   * const sprite = new NineSliceSprite({ ..., topHeight: 20 });
   * sprite.topHeight = 20; // Set top border height
   * ```
   * @default 10
   */
  get topHeight() {
    return this._topHeight;
  }
  set topHeight(t) {
    this._topHeight = t, this.onViewUpdate();
  }
  /**
   * Width of the right vertical bar (B).
   * Controls the size of the right edge that remains unscaled
   * @example
   * ```ts
   * const sprite = new NineSliceSprite({ ..., rightWidth: 20 });
   * sprite.rightWidth = 20; // Set right border width
   * ```
   * @default 10
   */
  get rightWidth() {
    return this._rightWidth;
  }
  set rightWidth(t) {
    this._rightWidth = t, this.onViewUpdate();
  }
  /**
   * Height of the bottom horizontal bar (D).
   * Controls the size of the bottom edge that remains unscaled
   * @example
   * ```ts
   * const sprite = new NineSliceSprite({ ..., bottomHeight: 20 });
   * sprite.bottomHeight = 20; // Set bottom border height
   * ```
   * @default 10
   */
  get bottomHeight() {
    return this._bottomHeight;
  }
  set bottomHeight(t) {
    this._bottomHeight = t, this.onViewUpdate();
  }
  /**
   * The texture to use on the NineSliceSprite.
   * ```ts
   * // Create a sprite with a texture
   * const sprite = new NineSliceSprite({
   *     texture: Texture.from('path/to/image.png')
   * });
   * // Update the texture later
   * sprite.texture = Texture.from('path/to/another-image.png');
   * ```
   * @default Texture.EMPTY
   */
  get texture() {
    return this._texture;
  }
  set texture(t) {
    t || (t = O.EMPTY);
    const e = this._texture;
    e !== t && (e && e.dynamic && e.off("update", this.onViewUpdate, this), t.dynamic && t.on("update", this.onViewUpdate, this), this._texture = t, this.onViewUpdate());
  }
  /**
   * The original width of the texture before any nine-slice scaling.
   * This is the width of the source texture used to create the nine-slice sprite.
   * @example
   * ```ts
   * // Get original dimensions
   * console.log(`Original size: ${sprite.originalWidth}x${sprite.originalHeight}`);
   *
   * // Use for relative scaling
   * sprite.width = sprite.originalWidth * 2; // Double the original width
   *
   * // Reset to original size
   * sprite.setSize(sprite.originalWidth, sprite.originalHeight);
   * ```
   * @readonly
   * @see {@link NineSliceSprite#width} For the current displayed width
   * @see {@link Texture#width} For direct texture width access
   * @returns The original width of the texture
   */
  get originalWidth() {
    return this._texture.width;
  }
  /**
   * The original height of the texture before any nine-slice scaling.
   * This is the height of the source texture used to create the nine-slice sprite.
   * @example
   * ```ts
   * // Get original dimensions
   * console.log(`Original size: ${sprite.originalWidth}x${sprite.originalHeight}`);
   *
   * // Use for relative scaling
   * sprite.height = sprite.originalHeight * 2; // Double the original height
   *
   * // Reset to original size
   * sprite.setSize(sprite.originalWidth, sprite.originalHeight);
   * ```
   * @readonly
   * @see {@link NineSliceSprite#height} For the current displayed height
   * @see {@link Texture#height} For direct texture height access
   * @returns The original height of the texture
   */
  get originalHeight() {
    return this._texture.height;
  }
  /**
   * Destroys this sprite renderable and optionally its texture.
   * @param options - Options parameter. A boolean will act as if all options
   *  have been set to that value
   * @example
   * nineSliceSprite.destroy();
   * nineSliceSprite.destroy(true);
   * nineSliceSprite.destroy({ texture: true, textureSource: true });
   */
  destroy(t) {
    if (super.destroy(t), typeof t == "boolean" ? t : t?.texture) {
      const s = typeof t == "boolean" ? t : t?.textureSource;
      this._texture.destroy(s);
    }
    this._texture = null;
  }
  /** @private */
  updateBounds() {
    const t = this._bounds, e = this._anchor, s = this._width, r = this._height;
    t.minX = -e._x * s, t.maxX = t.minX + s, t.minY = -e._y * r, t.maxY = t.minY + r;
  }
};
ec.defaultOptions = {
  /** @default Texture.EMPTY */
  texture: O.EMPTY
};
let _m = ec;
pt.add(mu, gu);
function xe(i) {
  if (i === void 0)
    throw new ReferenceError("this hasn't been initialised - super() hasn't been called");
  return i;
}
function ic(i, t) {
  i.prototype = Object.create(t.prototype), i.prototype.constructor = i, i.__proto__ = t;
}
var Xt = {
  autoSleep: 120,
  force3D: "auto",
  nullTargetWarn: 1,
  units: {
    lineHeight: ""
  }
}, Ms = {
  duration: 0.5,
  overwrite: !1,
  delay: 0
}, co, At, J, te = 1e8, j = 1 / te, En = Math.PI * 2, mm = En / 4, gm = 0, rc = Math.sqrt, ym = Math.cos, xm = Math.sin, bt = function(t) {
  return typeof t == "string";
}, at = function(t) {
  return typeof t == "function";
}, Ce = function(t) {
  return typeof t == "number";
}, uo = function(t) {
  return typeof t > "u";
}, ge = function(t) {
  return typeof t == "object";
}, Ft = function(t) {
  return t !== !1;
}, fo = function() {
  return typeof window < "u";
}, Ui = function(t) {
  return at(t) || bt(t);
}, nc = typeof ArrayBuffer == "function" && ArrayBuffer.isView || function() {
}, Ct = Array.isArray, In = /(?:-?\.?\d|\.)+/gi, oc = /[-+=.]*\d+[.e\-+]*\d*[e\-+]*\d*/g, gs = /[-+=.]*\d+[.e-]*\d*[a-z%]*/g, Zr = /[-+=.]*\d+\.?\d*(?:e-|e\+)?\d*/gi, ac = /[+-]=-?[.\d]+/, hc = /[^,'"\[\]\s]+/gi, bm = /^[+\-=e\s\d]*\d+[.\d]*([a-z]*|%)\s*$/i, st, fe, Rn, po, jt = {}, er = {}, lc, cc = function(t) {
  return (er = ks(t, jt)) && zt;
}, _o = function(t, e) {
  return console.warn("Invalid property", t, "set to", e, "Missing plugin? gsap.registerPlugin()");
}, fi = function(t, e) {
  return !e && console.warn(t);
}, uc = function(t, e) {
  return t && (jt[t] = e) && er && (er[t] = e) || jt;
}, pi = function() {
  return 0;
}, wm = {
  suppressEvents: !0,
  isStart: !0,
  kill: !1
}, Xi = {
  suppressEvents: !0,
  kill: !1
}, vm = {
  suppressEvents: !0
}, mo = {}, Fe = [], Bn = {}, dc, Ht = {}, Qr = {}, Xa = 30, ji = [], go = "", yo = function(t) {
  var e = t[0], s, r;
  if (ge(e) || at(e) || (t = [t]), !(s = (e._gsap || {}).harness)) {
    for (r = ji.length; r-- && !ji[r].targetTest(e); )
      ;
    s = ji[r];
  }
  for (r = t.length; r--; )
    t[r] && (t[r]._gsap || (t[r]._gsap = new Lc(t[r], s))) || t.splice(r, 1);
  return t;
}, ts = function(t) {
  return t._gsap || yo(ee(t))[0]._gsap;
}, fc = function(t, e, s) {
  return (s = t[e]) && at(s) ? t[e]() : uo(s) && t.getAttribute && t.getAttribute(e) || s;
}, Ot = function(t, e) {
  return (t = t.split(",")).forEach(e) || t;
}, ht = function(t) {
  return Math.round(t * 1e5) / 1e5 || 0;
}, ut = function(t) {
  return Math.round(t * 1e7) / 1e7 || 0;
}, ws = function(t, e) {
  var s = e.charAt(0), r = parseFloat(e.substr(2));
  return t = parseFloat(t), s === "+" ? t + r : s === "-" ? t - r : s === "*" ? t * r : t / r;
}, Am = function(t, e) {
  for (var s = e.length, r = 0; t.indexOf(e[r]) < 0 && ++r < s; )
    ;
  return r < s;
}, sr = function() {
  var t = Fe.length, e = Fe.slice(0), s, r;
  for (Bn = {}, Fe.length = 0, s = 0; s < t; s++)
    r = e[s], r && r._lazy && (r.render(r._lazy[0], r._lazy[1], !0)._lazy = 0);
}, xo = function(t) {
  return !!(t._initted || t._startAt || t.add);
}, pc = function(t, e, s, r) {
  Fe.length && !At && sr(), t.render(e, s, !!(At && e < 0 && xo(t))), Fe.length && !At && sr();
}, _c = function(t) {
  var e = parseFloat(t);
  return (e || e === 0) && (t + "").match(hc).length < 2 ? e : bt(t) ? t.trim() : t;
}, mc = function(t) {
  return t;
}, qt = function(t, e) {
  for (var s in e)
    s in t || (t[s] = e[s]);
  return t;
}, Sm = function(t) {
  return function(e, s) {
    for (var r in s)
      r in e || r === "duration" && t || r === "ease" || (e[r] = s[r]);
  };
}, ks = function(t, e) {
  for (var s in e)
    t[s] = e[s];
  return t;
}, ja = function i(t, e) {
  for (var s in e)
    s !== "__proto__" && s !== "constructor" && s !== "prototype" && (t[s] = ge(e[s]) ? i(t[s] || (t[s] = {}), e[s]) : e[s]);
  return t;
}, ir = function(t, e) {
  var s = {}, r;
  for (r in t)
    r in e || (s[r] = t[r]);
  return s;
}, ri = function(t) {
  var e = t.parent || st, s = t.keyframes ? Sm(Ct(t.keyframes)) : qt;
  if (Ft(t.inherit))
    for (; e; )
      s(t, e.vars.defaults), e = e.parent || e._dp;
  return t;
}, Tm = function(t, e) {
  for (var s = t.length, r = s === e.length; r && s-- && t[s] === e[s]; )
    ;
  return s < 0;
}, gc = function(t, e, s, r, n) {
  var o = t[r], a;
  if (n)
    for (a = e[n]; o && o[n] > a; )
      o = o._prev;
  return o ? (e._next = o._next, o._next = e) : (e._next = t[s], t[s] = e), e._next ? e._next._prev = e : t[r] = e, e._prev = o, e.parent = e._dp = t, e;
}, yr = function(t, e, s, r) {
  s === void 0 && (s = "_first"), r === void 0 && (r = "_last");
  var n = e._prev, o = e._next;
  n ? n._next = o : t[s] === e && (t[s] = o), o ? o._prev = n : t[r] === e && (t[r] = n), e._next = e._prev = e.parent = null;
}, Le = function(t, e) {
  t.parent && (!e || t.parent.autoRemoveChildren) && t.parent.remove && t.parent.remove(t), t._act = 0;
}, es = function(t, e) {
  if (t && (!e || e._end > t._dur || e._start < 0))
    for (var s = t; s; )
      s._dirty = 1, s = s.parent;
  return t;
}, Cm = function(t) {
  for (var e = t.parent; e && e.parent; )
    e._dirty = 1, e.totalDuration(), e = e.parent;
  return t;
}, Fn = function(t, e, s, r) {
  return t._startAt && (At ? t._startAt.revert(Xi) : t.vars.immediateRender && !t.vars.autoRevert || t._startAt.render(e, !0, r));
}, Pm = function i(t) {
  return !t || t._ts && i(t.parent);
}, qa = function(t) {
  return t._repeat ? Es(t._tTime, t = t.duration() + t._rDelay) * t : 0;
}, Es = function(t, e) {
  var s = Math.floor(t = ut(t / e));
  return t && s === t ? s - 1 : s;
}, rr = function(t, e) {
  return (t - e._start) * e._ts + (e._ts >= 0 ? 0 : e._dirty ? e.totalDuration() : e._tDur);
}, xr = function(t) {
  return t._end = ut(t._start + (t._tDur / Math.abs(t._ts || t._rts || j) || 0));
}, br = function(t, e) {
  var s = t._dp;
  return s && s.smoothChildTiming && t._ts && (t._start = ut(s._time - (t._ts > 0 ? e / t._ts : ((t._dirty ? t.totalDuration() : t._tDur) - e) / -t._ts)), xr(t), s._dirty || es(s, t)), t;
}, yc = function(t, e) {
  var s;
  if ((e._time || !e._dur && e._initted || e._start < t._time && (e._dur || !e.add)) && (s = rr(t.rawTime(), e), (!e._dur || Ai(0, e.totalDuration(), s) - e._tTime > j) && e.render(s, !0)), es(t, e)._dp && t._initted && t._time >= t._dur && t._ts) {
    if (t._dur < t.duration())
      for (s = t; s._dp; )
        s.rawTime() >= 0 && s.totalTime(s._tTime), s = s._dp;
    t._zTime = -j;
  }
}, _e = function(t, e, s, r) {
  return e.parent && Le(e), e._start = ut((Ce(s) ? s : s || t !== st ? Qt(t, s, e) : t._time) + e._delay), e._end = ut(e._start + (e.totalDuration() / Math.abs(e.timeScale()) || 0)), gc(t, e, "_first", "_last", t._sort ? "_start" : 0), On(e) || (t._recent = e), r || yc(t, e), t._ts < 0 && br(t, t._tTime), t;
}, xc = function(t, e) {
  return (jt.ScrollTrigger || _o("scrollTrigger", e)) && jt.ScrollTrigger.create(e, t);
}, bc = function(t, e, s, r, n) {
  if (wo(t, e, n), !t._initted)
    return 1;
  if (!s && t._pt && !At && (t._dur && t.vars.lazy !== !1 || !t._dur && t.vars.lazy) && dc !== $t.frame)
    return Fe.push(t), t._lazy = [n, r], 1;
}, Mm = function i(t) {
  var e = t.parent;
  return e && e._ts && e._initted && !e._lock && (e.rawTime() < 0 || i(e));
}, On = function(t) {
  var e = t.data;
  return e === "isFromStart" || e === "isStart";
}, km = function(t, e, s, r) {
  var n = t.ratio, o = e < 0 || !e && (!t._start && Mm(t) && !(!t._initted && On(t)) || (t._ts < 0 || t._dp._ts < 0) && !On(t)) ? 0 : 1, a = t._rDelay, h = 0, l, c, u;
  if (a && t._repeat && (h = Ai(0, t._tDur, e), c = Es(h, a), t._yoyo && c & 1 && (o = 1 - o), c !== Es(t._tTime, a) && (n = 1 - o, t.vars.repeatRefresh && t._initted && t.invalidate())), o !== n || At || r || t._zTime === j || !e && t._zTime) {
    if (!t._initted && bc(t, e, r, s, h))
      return;
    for (u = t._zTime, t._zTime = e || (s ? j : 0), s || (s = e && !u), t.ratio = o, t._from && (o = 1 - o), t._time = 0, t._tTime = h, l = t._pt; l; )
      l.r(o, l.d), l = l._next;
    e < 0 && Fn(t, e, s, !0), t._onUpdate && !s && Yt(t, "onUpdate"), h && t._repeat && !s && t.parent && Yt(t, "onRepeat"), (e >= t._tDur || e < 0) && t.ratio === o && (o && Le(t, 1), !s && !At && (Yt(t, o ? "onComplete" : "onReverseComplete", !0), t._prom && t._prom()));
  } else t._zTime || (t._zTime = e);
}, Em = function(t, e, s) {
  var r;
  if (s > e)
    for (r = t._first; r && r._start <= s; ) {
      if (r.data === "isPause" && r._start > e)
        return r;
      r = r._next;
    }
  else
    for (r = t._last; r && r._start >= s; ) {
      if (r.data === "isPause" && r._start < e)
        return r;
      r = r._prev;
    }
}, Is = function(t, e, s, r) {
  var n = t._repeat, o = ut(e) || 0, a = t._tTime / t._tDur;
  return a && !r && (t._time *= o / t._dur), t._dur = o, t._tDur = n ? n < 0 ? 1e10 : ut(o * (n + 1) + t._rDelay * n) : o, a > 0 && !r && br(t, t._tTime = t._tDur * a), t.parent && xr(t), s || es(t.parent, t), t;
}, Ka = function(t) {
  return t instanceof Et ? es(t) : Is(t, t._dur);
}, Im = {
  _start: 0,
  endTime: pi,
  totalDuration: pi
}, Qt = function i(t, e, s) {
  var r = t.labels, n = t._recent || Im, o = t.duration() >= te ? n.endTime(!1) : t._dur, a, h, l;
  return bt(e) && (isNaN(e) || e in r) ? (h = e.charAt(0), l = e.substr(-1) === "%", a = e.indexOf("="), h === "<" || h === ">" ? (a >= 0 && (e = e.replace(/=/, "")), (h === "<" ? n._start : n.endTime(n._repeat >= 0)) + (parseFloat(e.substr(1)) || 0) * (l ? (a < 0 ? n : s).totalDuration() / 100 : 1)) : a < 0 ? (e in r || (r[e] = o), r[e]) : (h = parseFloat(e.charAt(a - 1) + e.substr(a + 1)), l && s && (h = h / 100 * (Ct(s) ? s[0] : s).totalDuration()), a > 1 ? i(t, e.substr(0, a - 1), s) + h : o + h)) : e == null ? o : +e;
}, ni = function(t, e, s) {
  var r = Ce(e[1]), n = (r ? 2 : 1) + (t < 2 ? 0 : 1), o = e[n], a, h;
  if (r && (o.duration = e[1]), o.parent = s, t) {
    for (a = o, h = s; h && !("immediateRender" in a); )
      a = h.vars.defaults || {}, h = Ft(h.vars.inherit) && h.parent;
    o.immediateRender = Ft(a.immediateRender), t < 2 ? o.runBackwards = 1 : o.startAt = e[n - 1];
  }
  return new ct(e[0], o, e[n + 1]);
}, ze = function(t, e) {
  return t || t === 0 ? e(t) : e;
}, Ai = function(t, e, s) {
  return s < t ? t : s > e ? e : s;
}, St = function(t, e) {
  return !bt(t) || !(e = bm.exec(t)) ? "" : e[1];
}, Rm = function(t, e, s) {
  return ze(s, function(r) {
    return Ai(t, e, r);
  });
}, Ln = [].slice, wc = function(t, e) {
  return t && ge(t) && "length" in t && (!e && !t.length || t.length - 1 in t && ge(t[0])) && !t.nodeType && t !== fe;
}, Bm = function(t, e, s) {
  return s === void 0 && (s = []), t.forEach(function(r) {
    var n;
    return bt(r) && !e || wc(r, 1) ? (n = s).push.apply(n, ee(r)) : s.push(r);
  }) || s;
}, ee = function(t, e, s) {
  return J && !e && J.selector ? J.selector(t) : bt(t) && !s && (Rn || !Rs()) ? Ln.call((e || po).querySelectorAll(t), 0) : Ct(t) ? Bm(t, s) : wc(t) ? Ln.call(t, 0) : t ? [t] : [];
}, Dn = function(t) {
  return t = ee(t)[0] || fi("Invalid scope") || {}, function(e) {
    var s = t.current || t.nativeElement || t;
    return ee(e, s.querySelectorAll ? s : s === t ? fi("Invalid scope") || po.createElement("div") : t);
  };
}, vc = function(t) {
  return t.sort(function() {
    return 0.5 - Math.random();
  });
}, Ac = function(t) {
  if (at(t))
    return t;
  var e = ge(t) ? t : {
    each: t
  }, s = ss(e.ease), r = e.from || 0, n = parseFloat(e.base) || 0, o = {}, a = r > 0 && r < 1, h = isNaN(r) || a, l = e.axis, c = r, u = r;
  return bt(r) ? c = u = {
    center: 0.5,
    edges: 0.5,
    end: 1
  }[r] || 0 : !a && h && (c = r[0], u = r[1]), function(f, d, _) {
    var p = (_ || e).length, m = o[p], g, y, x, b, A, w, v, T, S;
    if (!m) {
      if (S = e.grid === "auto" ? 0 : (e.grid || [1, te])[1], !S) {
        for (v = -te; v < (v = _[S++].getBoundingClientRect().left) && S < p; )
          ;
        S < p && S--;
      }
      for (m = o[p] = [], g = h ? Math.min(S, p) * c - 0.5 : r % S, y = S === te ? 0 : h ? p * u / S - 0.5 : r / S | 0, v = 0, T = te, w = 0; w < p; w++)
        x = w % S - g, b = y - (w / S | 0), m[w] = A = l ? Math.abs(l === "y" ? b : x) : rc(x * x + b * b), A > v && (v = A), A < T && (T = A);
      r === "random" && vc(m), m.max = v - T, m.min = T, m.v = p = (parseFloat(e.amount) || parseFloat(e.each) * (S > p ? p - 1 : l ? l === "y" ? p / S : S : Math.max(S, p / S)) || 0) * (r === "edges" ? -1 : 1), m.b = p < 0 ? n - p : n, m.u = St(e.amount || e.each) || 0, s = s && p < 0 ? Bc(s) : s;
    }
    return p = (m[f] - m.min) / m.max || 0, ut(m.b + (s ? s(p) : p) * m.v) + m.u;
  };
}, zn = function(t) {
  var e = Math.pow(10, ((t + "").split(".")[1] || "").length);
  return function(s) {
    var r = ut(Math.round(parseFloat(s) / t) * t * e);
    return (r - r % 1) / e + (Ce(s) ? 0 : St(s));
  };
}, Sc = function(t, e) {
  var s = Ct(t), r, n;
  return !s && ge(t) && (r = s = t.radius || te, t.values ? (t = ee(t.values), (n = !Ce(t[0])) && (r *= r)) : t = zn(t.increment)), ze(e, s ? at(t) ? function(o) {
    return n = t(o), Math.abs(n - o) <= r ? n : o;
  } : function(o) {
    for (var a = parseFloat(n ? o.x : o), h = parseFloat(n ? o.y : 0), l = te, c = 0, u = t.length, f, d; u--; )
      n ? (f = t[u].x - a, d = t[u].y - h, f = f * f + d * d) : f = Math.abs(t[u] - a), f < l && (l = f, c = u);
    return c = !r || l <= r ? t[c] : o, n || c === o || Ce(o) ? c : c + St(o);
  } : zn(t));
}, Tc = function(t, e, s, r) {
  return ze(Ct(t) ? !e : s === !0 ? !!(s = 0) : !r, function() {
    return Ct(t) ? t[~~(Math.random() * t.length)] : (s = s || 1e-5) && (r = s < 1 ? Math.pow(10, (s + "").length - 2) : 1) && Math.floor(Math.round((t - s / 2 + Math.random() * (e - t + s * 0.99)) / s) * s * r) / r;
  });
}, Fm = function() {
  for (var t = arguments.length, e = new Array(t), s = 0; s < t; s++)
    e[s] = arguments[s];
  return function(r) {
    return e.reduce(function(n, o) {
      return o(n);
    }, r);
  };
}, Om = function(t, e) {
  return function(s) {
    return t(parseFloat(s)) + (e || St(s));
  };
}, Lm = function(t, e, s) {
  return Pc(t, e, 0, 1, s);
}, Cc = function(t, e, s) {
  return ze(s, function(r) {
    return t[~~e(r)];
  });
}, Dm = function i(t, e, s) {
  var r = e - t;
  return Ct(t) ? Cc(t, i(0, t.length), e) : ze(s, function(n) {
    return (r + (n - t) % r) % r + t;
  });
}, zm = function i(t, e, s) {
  var r = e - t, n = r * 2;
  return Ct(t) ? Cc(t, i(0, t.length - 1), e) : ze(s, function(o) {
    return o = (n + (o - t) % n) % n || 0, t + (o > r ? n - o : o);
  });
}, _i = function(t) {
  for (var e = 0, s = "", r, n, o, a; ~(r = t.indexOf("random(", e)); )
    o = t.indexOf(")", r), a = t.charAt(r + 7) === "[", n = t.substr(r + 7, o - r - 7).match(a ? hc : In), s += t.substr(e, r - e) + Tc(a ? n : +n[0], a ? 0 : +n[1], +n[2] || 1e-5), e = o + 1;
  return s + t.substr(e, t.length - e);
}, Pc = function(t, e, s, r, n) {
  var o = e - t, a = r - s;
  return ze(n, function(h) {
    return s + ((h - t) / o * a || 0);
  });
}, Gm = function i(t, e, s, r) {
  var n = isNaN(t + e) ? 0 : function(d) {
    return (1 - d) * t + d * e;
  };
  if (!n) {
    var o = bt(t), a = {}, h, l, c, u, f;
    if (s === !0 && (r = 1) && (s = null), o)
      t = {
        p: t
      }, e = {
        p: e
      };
    else if (Ct(t) && !Ct(e)) {
      for (c = [], u = t.length, f = u - 2, l = 1; l < u; l++)
        c.push(i(t[l - 1], t[l]));
      u--, n = function(_) {
        _ *= u;
        var p = Math.min(f, ~~_);
        return c[p](_ - p);
      }, s = e;
    } else r || (t = ks(Ct(t) ? [] : {}, t));
    if (!c) {
      for (h in e)
        bo.call(a, t, h, "get", e[h]);
      n = function(_) {
        return So(_, a) || (o ? t.p : t);
      };
    }
  }
  return ze(s, n);
}, Za = function(t, e, s) {
  var r = t.labels, n = te, o, a, h;
  for (o in r)
    a = r[o] - e, a < 0 == !!s && a && n > (a = Math.abs(a)) && (h = o, n = a);
  return h;
}, Yt = function(t, e, s) {
  var r = t.vars, n = r[e], o = J, a = t._ctx, h, l, c;
  if (n)
    return h = r[e + "Params"], l = r.callbackScope || t, s && Fe.length && sr(), a && (J = a), c = h ? n.apply(l, h) : n.call(l), J = o, c;
}, qs = function(t) {
  return Le(t), t.scrollTrigger && t.scrollTrigger.kill(!!At), t.progress() < 1 && Yt(t, "onInterrupt"), t;
}, ys, Mc = [], kc = function(t) {
  if (t)
    if (t = !t.name && t.default || t, fo() || t.headless) {
      var e = t.name, s = at(t), r = e && !s && t.init ? function() {
        this._props = [];
      } : t, n = {
        init: pi,
        render: So,
        add: bo,
        kill: eg,
        modifier: tg,
        rawVars: 0
      }, o = {
        targetTest: 0,
        get: 0,
        getSetter: Ao,
        aliases: {},
        register: 0
      };
      if (Rs(), t !== r) {
        if (Ht[e])
          return;
        qt(r, qt(ir(t, n), o)), ks(r.prototype, ks(n, ir(t, o))), Ht[r.prop = e] = r, t.targetTest && (ji.push(r), mo[e] = 1), e = (e === "css" ? "CSS" : e.charAt(0).toUpperCase() + e.substr(1)) + "Plugin";
      }
      uc(e, r), t.register && t.register(zt, r, Lt);
    } else
      Mc.push(t);
}, X = 255, Ks = {
  aqua: [0, X, X],
  lime: [0, X, 0],
  silver: [192, 192, 192],
  black: [0, 0, 0],
  maroon: [128, 0, 0],
  teal: [0, 128, 128],
  blue: [0, 0, X],
  navy: [0, 0, 128],
  white: [X, X, X],
  olive: [128, 128, 0],
  yellow: [X, X, 0],
  orange: [X, 165, 0],
  gray: [128, 128, 128],
  purple: [128, 0, 128],
  green: [0, 128, 0],
  red: [X, 0, 0],
  pink: [X, 192, 203],
  cyan: [0, X, X],
  transparent: [X, X, X, 0]
}, Jr = function(t, e, s) {
  return t += t < 0 ? 1 : t > 1 ? -1 : 0, (t * 6 < 1 ? e + (s - e) * t * 6 : t < 0.5 ? s : t * 3 < 2 ? e + (s - e) * (2 / 3 - t) * 6 : e) * X + 0.5 | 0;
}, Ec = function(t, e, s) {
  var r = t ? Ce(t) ? [t >> 16, t >> 8 & X, t & X] : 0 : Ks.black, n, o, a, h, l, c, u, f, d, _;
  if (!r) {
    if (t.substr(-1) === "," && (t = t.substr(0, t.length - 1)), Ks[t])
      r = Ks[t];
    else if (t.charAt(0) === "#") {
      if (t.length < 6 && (n = t.charAt(1), o = t.charAt(2), a = t.charAt(3), t = "#" + n + n + o + o + a + a + (t.length === 5 ? t.charAt(4) + t.charAt(4) : "")), t.length === 9)
        return r = parseInt(t.substr(1, 6), 16), [r >> 16, r >> 8 & X, r & X, parseInt(t.substr(7), 16) / 255];
      t = parseInt(t.substr(1), 16), r = [t >> 16, t >> 8 & X, t & X];
    } else if (t.substr(0, 3) === "hsl") {
      if (r = _ = t.match(In), !e)
        h = +r[0] % 360 / 360, l = +r[1] / 100, c = +r[2] / 100, o = c <= 0.5 ? c * (l + 1) : c + l - c * l, n = c * 2 - o, r.length > 3 && (r[3] *= 1), r[0] = Jr(h + 1 / 3, n, o), r[1] = Jr(h, n, o), r[2] = Jr(h - 1 / 3, n, o);
      else if (~t.indexOf("="))
        return r = t.match(oc), s && r.length < 4 && (r[3] = 1), r;
    } else
      r = t.match(In) || Ks.transparent;
    r = r.map(Number);
  }
  return e && !_ && (n = r[0] / X, o = r[1] / X, a = r[2] / X, u = Math.max(n, o, a), f = Math.min(n, o, a), c = (u + f) / 2, u === f ? h = l = 0 : (d = u - f, l = c > 0.5 ? d / (2 - u - f) : d / (u + f), h = u === n ? (o - a) / d + (o < a ? 6 : 0) : u === o ? (a - n) / d + 2 : (n - o) / d + 4, h *= 60), r[0] = ~~(h + 0.5), r[1] = ~~(l * 100 + 0.5), r[2] = ~~(c * 100 + 0.5)), s && r.length < 4 && (r[3] = 1), r;
}, Ic = function(t) {
  var e = [], s = [], r = -1;
  return t.split(Oe).forEach(function(n) {
    var o = n.match(gs) || [];
    e.push.apply(e, o), s.push(r += o.length + 1);
  }), e.c = s, e;
}, Qa = function(t, e, s) {
  var r = "", n = (t + r).match(Oe), o = e ? "hsla(" : "rgba(", a = 0, h, l, c, u;
  if (!n)
    return t;
  if (n = n.map(function(f) {
    return (f = Ec(f, e, 1)) && o + (e ? f[0] + "," + f[1] + "%," + f[2] + "%," + f[3] : f.join(",")) + ")";
  }), s && (c = Ic(t), h = s.c, h.join(r) !== c.c.join(r)))
    for (l = t.replace(Oe, "1").split(gs), u = l.length - 1; a < u; a++)
      r += l[a] + (~h.indexOf(a) ? n.shift() || o + "0,0,0,0)" : (c.length ? c : n.length ? n : s).shift());
  if (!l)
    for (l = t.split(Oe), u = l.length - 1; a < u; a++)
      r += l[a] + n[a];
  return r + l[u];
}, Oe = (function() {
  var i = "(?:\\b(?:(?:rgb|rgba|hsl|hsla)\\(.+?\\))|\\B#(?:[0-9a-f]{3,4}){1,2}\\b", t;
  for (t in Ks)
    i += "|" + t + "\\b";
  return new RegExp(i + ")", "gi");
})(), Um = /hsl[a]?\(/, Rc = function(t) {
  var e = t.join(" "), s;
  if (Oe.lastIndex = 0, Oe.test(e))
    return s = Um.test(e), t[1] = Qa(t[1], s), t[0] = Qa(t[0], s, Ic(t[1])), !0;
}, mi, $t = (function() {
  var i = Date.now, t = 500, e = 33, s = i(), r = s, n = 1e3 / 240, o = n, a = [], h, l, c, u, f, d, _ = function p(m) {
    var g = i() - r, y = m === !0, x, b, A, w;
    if ((g > t || g < 0) && (s += g - e), r += g, A = r - s, x = A - o, (x > 0 || y) && (w = ++u.frame, f = A - u.time * 1e3, u.time = A = A / 1e3, o += x + (x >= n ? 4 : n - x), b = 1), y || (h = l(p)), b)
      for (d = 0; d < a.length; d++)
        a[d](A, f, w, m);
  };
  return u = {
    time: 0,
    frame: 0,
    tick: function() {
      _(!0);
    },
    deltaRatio: function(m) {
      return f / (1e3 / (m || 60));
    },
    wake: function() {
      lc && (!Rn && fo() && (fe = Rn = window, po = fe.document || {}, jt.gsap = zt, (fe.gsapVersions || (fe.gsapVersions = [])).push(zt.version), cc(er || fe.GreenSockGlobals || !fe.gsap && fe || {}), Mc.forEach(kc)), c = typeof requestAnimationFrame < "u" && requestAnimationFrame, h && u.sleep(), l = c || function(m) {
        return setTimeout(m, o - u.time * 1e3 + 1 | 0);
      }, mi = 1, _(2));
    },
    sleep: function() {
      (c ? cancelAnimationFrame : clearTimeout)(h), mi = 0, l = pi;
    },
    lagSmoothing: function(m, g) {
      t = m || 1 / 0, e = Math.min(g || 33, t);
    },
    fps: function(m) {
      n = 1e3 / (m || 240), o = u.time * 1e3 + n;
    },
    add: function(m, g, y) {
      var x = g ? function(b, A, w, v) {
        m(b, A, w, v), u.remove(x);
      } : m;
      return u.remove(m), a[y ? "unshift" : "push"](x), Rs(), x;
    },
    remove: function(m, g) {
      ~(g = a.indexOf(m)) && a.splice(g, 1) && d >= g && d--;
    },
    _listeners: a
  }, u;
})(), Rs = function() {
  return !mi && $t.wake();
}, U = {}, Wm = /^[\d.\-M][\d.\-,\s]/, Vm = /["']/g, Nm = function(t) {
  for (var e = {}, s = t.substr(1, t.length - 3).split(":"), r = s[0], n = 1, o = s.length, a, h, l; n < o; n++)
    h = s[n], a = n !== o - 1 ? h.lastIndexOf(",") : h.length, l = h.substr(0, a), e[r] = isNaN(l) ? l.replace(Vm, "").trim() : +l, r = h.substr(a + 1).trim();
  return e;
}, Hm = function(t) {
  var e = t.indexOf("(") + 1, s = t.indexOf(")"), r = t.indexOf("(", e);
  return t.substring(e, ~r && r < s ? t.indexOf(")", s + 1) : s);
}, $m = function(t) {
  var e = (t + "").split("("), s = U[e[0]];
  return s && e.length > 1 && s.config ? s.config.apply(null, ~t.indexOf("{") ? [Nm(e[1])] : Hm(t).split(",").map(_c)) : U._CE && Wm.test(t) ? U._CE("", t) : s;
}, Bc = function(t) {
  return function(e) {
    return 1 - t(1 - e);
  };
}, Fc = function i(t, e) {
  for (var s = t._first, r; s; )
    s instanceof Et ? i(s, e) : s.vars.yoyoEase && (!s._yoyo || !s._repeat) && s._yoyo !== e && (s.timeline ? i(s.timeline, e) : (r = s._ease, s._ease = s._yEase, s._yEase = r, s._yoyo = e)), s = s._next;
}, ss = function(t, e) {
  return t && (at(t) ? t : U[t] || $m(t)) || e;
}, hs = function(t, e, s, r) {
  s === void 0 && (s = function(h) {
    return 1 - e(1 - h);
  }), r === void 0 && (r = function(h) {
    return h < 0.5 ? e(h * 2) / 2 : 1 - e((1 - h) * 2) / 2;
  });
  var n = {
    easeIn: e,
    easeOut: s,
    easeInOut: r
  }, o;
  return Ot(t, function(a) {
    U[a] = jt[a] = n, U[o = a.toLowerCase()] = s;
    for (var h in n)
      U[o + (h === "easeIn" ? ".in" : h === "easeOut" ? ".out" : ".inOut")] = U[a + "." + h] = n[h];
  }), n;
}, Oc = function(t) {
  return function(e) {
    return e < 0.5 ? (1 - t(1 - e * 2)) / 2 : 0.5 + t((e - 0.5) * 2) / 2;
  };
}, tn = function i(t, e, s) {
  var r = e >= 1 ? e : 1, n = (s || (t ? 0.3 : 0.45)) / (e < 1 ? e : 1), o = n / En * (Math.asin(1 / r) || 0), a = function(c) {
    return c === 1 ? 1 : r * Math.pow(2, -10 * c) * xm((c - o) * n) + 1;
  }, h = t === "out" ? a : t === "in" ? function(l) {
    return 1 - a(1 - l);
  } : Oc(a);
  return n = En / n, h.config = function(l, c) {
    return i(t, l, c);
  }, h;
}, en = function i(t, e) {
  e === void 0 && (e = 1.70158);
  var s = function(o) {
    return o ? --o * o * ((e + 1) * o + e) + 1 : 0;
  }, r = t === "out" ? s : t === "in" ? function(n) {
    return 1 - s(1 - n);
  } : Oc(s);
  return r.config = function(n) {
    return i(t, n);
  }, r;
};
Ot("Linear,Quad,Cubic,Quart,Quint,Strong", function(i, t) {
  var e = t < 5 ? t + 1 : t;
  hs(i + ",Power" + (e - 1), t ? function(s) {
    return Math.pow(s, e);
  } : function(s) {
    return s;
  }, function(s) {
    return 1 - Math.pow(1 - s, e);
  }, function(s) {
    return s < 0.5 ? Math.pow(s * 2, e) / 2 : 1 - Math.pow((1 - s) * 2, e) / 2;
  });
});
U.Linear.easeNone = U.none = U.Linear.easeIn;
hs("Elastic", tn("in"), tn("out"), tn());
(function(i, t) {
  var e = 1 / t, s = 2 * e, r = 2.5 * e, n = function(a) {
    return a < e ? i * a * a : a < s ? i * Math.pow(a - 1.5 / t, 2) + 0.75 : a < r ? i * (a -= 2.25 / t) * a + 0.9375 : i * Math.pow(a - 2.625 / t, 2) + 0.984375;
  };
  hs("Bounce", function(o) {
    return 1 - n(1 - o);
  }, n);
})(7.5625, 2.75);
hs("Expo", function(i) {
  return Math.pow(2, 10 * (i - 1)) * i + i * i * i * i * i * i * (1 - i);
});
hs("Circ", function(i) {
  return -(rc(1 - i * i) - 1);
});
hs("Sine", function(i) {
  return i === 1 ? 1 : -ym(i * mm) + 1;
});
hs("Back", en("in"), en("out"), en());
U.SteppedEase = U.steps = jt.SteppedEase = {
  config: function(t, e) {
    t === void 0 && (t = 1);
    var s = 1 / t, r = t + (e ? 0 : 1), n = e ? 1 : 0, o = 1 - j;
    return function(a) {
      return ((r * Ai(0, o, a) | 0) + n) * s;
    };
  }
};
Ms.ease = U["quad.out"];
Ot("onComplete,onUpdate,onStart,onRepeat,onReverseComplete,onInterrupt", function(i) {
  return go += i + "," + i + "Params,";
});
var Lc = function(t, e) {
  this.id = gm++, t._gsap = this, this.target = t, this.harness = e, this.get = e ? e.get : fc, this.set = e ? e.getSetter : Ao;
}, gi = /* @__PURE__ */ (function() {
  function i(e) {
    this.vars = e, this._delay = +e.delay || 0, (this._repeat = e.repeat === 1 / 0 ? -2 : e.repeat || 0) && (this._rDelay = e.repeatDelay || 0, this._yoyo = !!e.yoyo || !!e.yoyoEase), this._ts = 1, Is(this, +e.duration, 1, 1), this.data = e.data, J && (this._ctx = J, J.data.push(this)), mi || $t.wake();
  }
  var t = i.prototype;
  return t.delay = function(s) {
    return s || s === 0 ? (this.parent && this.parent.smoothChildTiming && this.startTime(this._start + s - this._delay), this._delay = s, this) : this._delay;
  }, t.duration = function(s) {
    return arguments.length ? this.totalDuration(this._repeat > 0 ? s + (s + this._rDelay) * this._repeat : s) : this.totalDuration() && this._dur;
  }, t.totalDuration = function(s) {
    return arguments.length ? (this._dirty = 0, Is(this, this._repeat < 0 ? s : (s - this._repeat * this._rDelay) / (this._repeat + 1))) : this._tDur;
  }, t.totalTime = function(s, r) {
    if (Rs(), !arguments.length)
      return this._tTime;
    var n = this._dp;
    if (n && n.smoothChildTiming && this._ts) {
      for (br(this, s), !n._dp || n.parent || yc(n, this); n && n.parent; )
        n.parent._time !== n._start + (n._ts >= 0 ? n._tTime / n._ts : (n.totalDuration() - n._tTime) / -n._ts) && n.totalTime(n._tTime, !0), n = n.parent;
      !this.parent && this._dp.autoRemoveChildren && (this._ts > 0 && s < this._tDur || this._ts < 0 && s > 0 || !this._tDur && !s) && _e(this._dp, this, this._start - this._delay);
    }
    return (this._tTime !== s || !this._dur && !r || this._initted && Math.abs(this._zTime) === j || !s && !this._initted && (this.add || this._ptLookup)) && (this._ts || (this._pTime = s), pc(this, s, r)), this;
  }, t.time = function(s, r) {
    return arguments.length ? this.totalTime(Math.min(this.totalDuration(), s + qa(this)) % (this._dur + this._rDelay) || (s ? this._dur : 0), r) : this._time;
  }, t.totalProgress = function(s, r) {
    return arguments.length ? this.totalTime(this.totalDuration() * s, r) : this.totalDuration() ? Math.min(1, this._tTime / this._tDur) : this.rawTime() >= 0 && this._initted ? 1 : 0;
  }, t.progress = function(s, r) {
    return arguments.length ? this.totalTime(this.duration() * (this._yoyo && !(this.iteration() & 1) ? 1 - s : s) + qa(this), r) : this.duration() ? Math.min(1, this._time / this._dur) : this.rawTime() > 0 ? 1 : 0;
  }, t.iteration = function(s, r) {
    var n = this.duration() + this._rDelay;
    return arguments.length ? this.totalTime(this._time + (s - 1) * n, r) : this._repeat ? Es(this._tTime, n) + 1 : 1;
  }, t.timeScale = function(s, r) {
    if (!arguments.length)
      return this._rts === -j ? 0 : this._rts;
    if (this._rts === s)
      return this;
    var n = this.parent && this._ts ? rr(this.parent._time, this) : this._tTime;
    return this._rts = +s || 0, this._ts = this._ps || s === -j ? 0 : this._rts, this.totalTime(Ai(-Math.abs(this._delay), this.totalDuration(), n), r !== !1), xr(this), Cm(this);
  }, t.paused = function(s) {
    return arguments.length ? (this._ps !== s && (this._ps = s, s ? (this._pTime = this._tTime || Math.max(-this._delay, this.rawTime()), this._ts = this._act = 0) : (Rs(), this._ts = this._rts, this.totalTime(this.parent && !this.parent.smoothChildTiming ? this.rawTime() : this._tTime || this._pTime, this.progress() === 1 && Math.abs(this._zTime) !== j && (this._tTime -= j)))), this) : this._ps;
  }, t.startTime = function(s) {
    if (arguments.length) {
      this._start = s;
      var r = this.parent || this._dp;
      return r && (r._sort || !this.parent) && _e(r, this, s - this._delay), this;
    }
    return this._start;
  }, t.endTime = function(s) {
    return this._start + (Ft(s) ? this.totalDuration() : this.duration()) / Math.abs(this._ts || 1);
  }, t.rawTime = function(s) {
    var r = this.parent || this._dp;
    return r ? s && (!this._ts || this._repeat && this._time && this.totalProgress() < 1) ? this._tTime % (this._dur + this._rDelay) : this._ts ? rr(r.rawTime(s), this) : this._tTime : this._tTime;
  }, t.revert = function(s) {
    s === void 0 && (s = vm);
    var r = At;
    return At = s, xo(this) && (this.timeline && this.timeline.revert(s), this.totalTime(-0.01, s.suppressEvents)), this.data !== "nested" && s.kill !== !1 && this.kill(), At = r, this;
  }, t.globalTime = function(s) {
    for (var r = this, n = arguments.length ? s : r.rawTime(); r; )
      n = r._start + n / (Math.abs(r._ts) || 1), r = r._dp;
    return !this.parent && this._sat ? this._sat.globalTime(s) : n;
  }, t.repeat = function(s) {
    return arguments.length ? (this._repeat = s === 1 / 0 ? -2 : s, Ka(this)) : this._repeat === -2 ? 1 / 0 : this._repeat;
  }, t.repeatDelay = function(s) {
    if (arguments.length) {
      var r = this._time;
      return this._rDelay = s, Ka(this), r ? this.time(r) : this;
    }
    return this._rDelay;
  }, t.yoyo = function(s) {
    return arguments.length ? (this._yoyo = s, this) : this._yoyo;
  }, t.seek = function(s, r) {
    return this.totalTime(Qt(this, s), Ft(r));
  }, t.restart = function(s, r) {
    return this.play().totalTime(s ? -this._delay : 0, Ft(r)), this._dur || (this._zTime = -j), this;
  }, t.play = function(s, r) {
    return s != null && this.seek(s, r), this.reversed(!1).paused(!1);
  }, t.reverse = function(s, r) {
    return s != null && this.seek(s || this.totalDuration(), r), this.reversed(!0).paused(!1);
  }, t.pause = function(s, r) {
    return s != null && this.seek(s, r), this.paused(!0);
  }, t.resume = function() {
    return this.paused(!1);
  }, t.reversed = function(s) {
    return arguments.length ? (!!s !== this.reversed() && this.timeScale(-this._rts || (s ? -j : 0)), this) : this._rts < 0;
  }, t.invalidate = function() {
    return this._initted = this._act = 0, this._zTime = -j, this;
  }, t.isActive = function() {
    var s = this.parent || this._dp, r = this._start, n;
    return !!(!s || this._ts && this._initted && s.isActive() && (n = s.rawTime(!0)) >= r && n < this.endTime(!0) - j);
  }, t.eventCallback = function(s, r, n) {
    var o = this.vars;
    return arguments.length > 1 ? (r ? (o[s] = r, n && (o[s + "Params"] = n), s === "onUpdate" && (this._onUpdate = r)) : delete o[s], this) : o[s];
  }, t.then = function(s) {
    var r = this;
    return new Promise(function(n) {
      var o = at(s) ? s : mc, a = function() {
        var l = r.then;
        r.then = null, at(o) && (o = o(r)) && (o.then || o === r) && (r.then = l), n(o), r.then = l;
      };
      r._initted && r.totalProgress() === 1 && r._ts >= 0 || !r._tTime && r._ts < 0 ? a() : r._prom = a;
    });
  }, t.kill = function() {
    qs(this);
  }, i;
})();
qt(gi.prototype, {
  _time: 0,
  _start: 0,
  _end: 0,
  _tTime: 0,
  _tDur: 0,
  _dirty: 0,
  _repeat: 0,
  _yoyo: !1,
  parent: null,
  _initted: !1,
  _rDelay: 0,
  _ts: 1,
  _dp: 0,
  ratio: 0,
  _zTime: -j,
  _prom: 0,
  _ps: !1,
  _rts: 1
});
var Et = /* @__PURE__ */ (function(i) {
  ic(t, i);
  function t(s, r) {
    var n;
    return s === void 0 && (s = {}), n = i.call(this, s) || this, n.labels = {}, n.smoothChildTiming = !!s.smoothChildTiming, n.autoRemoveChildren = !!s.autoRemoveChildren, n._sort = Ft(s.sortChildren), st && _e(s.parent || st, xe(n), r), s.reversed && n.reverse(), s.paused && n.paused(!0), s.scrollTrigger && xc(xe(n), s.scrollTrigger), n;
  }
  var e = t.prototype;
  return e.to = function(r, n, o) {
    return ni(0, arguments, this), this;
  }, e.from = function(r, n, o) {
    return ni(1, arguments, this), this;
  }, e.fromTo = function(r, n, o, a) {
    return ni(2, arguments, this), this;
  }, e.set = function(r, n, o) {
    return n.duration = 0, n.parent = this, ri(n).repeatDelay || (n.repeat = 0), n.immediateRender = !!n.immediateRender, new ct(r, n, Qt(this, o), 1), this;
  }, e.call = function(r, n, o) {
    return _e(this, ct.delayedCall(0, r, n), o);
  }, e.staggerTo = function(r, n, o, a, h, l, c) {
    return o.duration = n, o.stagger = o.stagger || a, o.onComplete = l, o.onCompleteParams = c, o.parent = this, new ct(r, o, Qt(this, h)), this;
  }, e.staggerFrom = function(r, n, o, a, h, l, c) {
    return o.runBackwards = 1, ri(o).immediateRender = Ft(o.immediateRender), this.staggerTo(r, n, o, a, h, l, c);
  }, e.staggerFromTo = function(r, n, o, a, h, l, c, u) {
    return a.startAt = o, ri(a).immediateRender = Ft(a.immediateRender), this.staggerTo(r, n, a, h, l, c, u);
  }, e.render = function(r, n, o) {
    var a = this._time, h = this._dirty ? this.totalDuration() : this._tDur, l = this._dur, c = r <= 0 ? 0 : ut(r), u = this._zTime < 0 != r < 0 && (this._initted || !l), f, d, _, p, m, g, y, x, b, A, w, v;
    if (this !== st && c > h && r >= 0 && (c = h), c !== this._tTime || o || u) {
      if (a !== this._time && l && (c += this._time - a, r += this._time - a), f = c, b = this._start, x = this._ts, g = !x, u && (l || (a = this._zTime), (r || !n) && (this._zTime = r)), this._repeat) {
        if (w = this._yoyo, m = l + this._rDelay, this._repeat < -1 && r < 0)
          return this.totalTime(m * 100 + r, n, o);
        if (f = ut(c % m), c === h ? (p = this._repeat, f = l) : (A = ut(c / m), p = ~~A, p && p === A && (f = l, p--), f > l && (f = l)), A = Es(this._tTime, m), !a && this._tTime && A !== p && this._tTime - A * m - this._dur <= 0 && (A = p), w && p & 1 && (f = l - f, v = 1), p !== A && !this._lock) {
          var T = w && A & 1, S = T === (w && p & 1);
          if (p < A && (T = !T), a = T ? 0 : c % l ? l : c, this._lock = 1, this.render(a || (v ? 0 : ut(p * m)), n, !l)._lock = 0, this._tTime = c, !n && this.parent && Yt(this, "onRepeat"), this.vars.repeatRefresh && !v && (this.invalidate()._lock = 1), a && a !== this._time || g !== !this._ts || this.vars.onRepeat && !this.parent && !this._act)
            return this;
          if (l = this._dur, h = this._tDur, S && (this._lock = 2, a = T ? l : -1e-4, this.render(a, !0), this.vars.repeatRefresh && !v && this.invalidate()), this._lock = 0, !this._ts && !g)
            return this;
          Fc(this, v);
        }
      }
      if (this._hasPause && !this._forcing && this._lock < 2 && (y = Em(this, ut(a), ut(f)), y && (c -= f - (f = y._start))), this._tTime = c, this._time = f, this._act = !x, this._initted || (this._onUpdate = this.vars.onUpdate, this._initted = 1, this._zTime = r, a = 0), !a && c && !n && !A && (Yt(this, "onStart"), this._tTime !== c))
        return this;
      if (f >= a && r >= 0)
        for (d = this._first; d; ) {
          if (_ = d._next, (d._act || f >= d._start) && d._ts && y !== d) {
            if (d.parent !== this)
              return this.render(r, n, o);
            if (d.render(d._ts > 0 ? (f - d._start) * d._ts : (d._dirty ? d.totalDuration() : d._tDur) + (f - d._start) * d._ts, n, o), f !== this._time || !this._ts && !g) {
              y = 0, _ && (c += this._zTime = -j);
              break;
            }
          }
          d = _;
        }
      else {
        d = this._last;
        for (var C = r < 0 ? r : f; d; ) {
          if (_ = d._prev, (d._act || C <= d._end) && d._ts && y !== d) {
            if (d.parent !== this)
              return this.render(r, n, o);
            if (d.render(d._ts > 0 ? (C - d._start) * d._ts : (d._dirty ? d.totalDuration() : d._tDur) + (C - d._start) * d._ts, n, o || At && xo(d)), f !== this._time || !this._ts && !g) {
              y = 0, _ && (c += this._zTime = C ? -j : j);
              break;
            }
          }
          d = _;
        }
      }
      if (y && !n && (this.pause(), y.render(f >= a ? 0 : -j)._zTime = f >= a ? 1 : -1, this._ts))
        return this._start = b, xr(this), this.render(r, n, o);
      this._onUpdate && !n && Yt(this, "onUpdate", !0), (c === h && this._tTime >= this.totalDuration() || !c && a) && (b === this._start || Math.abs(x) !== Math.abs(this._ts)) && (this._lock || ((r || !l) && (c === h && this._ts > 0 || !c && this._ts < 0) && Le(this, 1), !n && !(r < 0 && !a) && (c || a || !h) && (Yt(this, c === h && r >= 0 ? "onComplete" : "onReverseComplete", !0), this._prom && !(c < h && this.timeScale() > 0) && this._prom())));
    }
    return this;
  }, e.add = function(r, n) {
    var o = this;
    if (Ce(n) || (n = Qt(this, n, r)), !(r instanceof gi)) {
      if (Ct(r))
        return r.forEach(function(a) {
          return o.add(a, n);
        }), this;
      if (bt(r))
        return this.addLabel(r, n);
      if (at(r))
        r = ct.delayedCall(0, r);
      else
        return this;
    }
    return this !== r ? _e(this, r, n) : this;
  }, e.getChildren = function(r, n, o, a) {
    r === void 0 && (r = !0), n === void 0 && (n = !0), o === void 0 && (o = !0), a === void 0 && (a = -te);
    for (var h = [], l = this._first; l; )
      l._start >= a && (l instanceof ct ? n && h.push(l) : (o && h.push(l), r && h.push.apply(h, l.getChildren(!0, n, o)))), l = l._next;
    return h;
  }, e.getById = function(r) {
    for (var n = this.getChildren(1, 1, 1), o = n.length; o--; )
      if (n[o].vars.id === r)
        return n[o];
  }, e.remove = function(r) {
    return bt(r) ? this.removeLabel(r) : at(r) ? this.killTweensOf(r) : (r.parent === this && yr(this, r), r === this._recent && (this._recent = this._last), es(this));
  }, e.totalTime = function(r, n) {
    return arguments.length ? (this._forcing = 1, !this._dp && this._ts && (this._start = ut($t.time - (this._ts > 0 ? r / this._ts : (this.totalDuration() - r) / -this._ts))), i.prototype.totalTime.call(this, r, n), this._forcing = 0, this) : this._tTime;
  }, e.addLabel = function(r, n) {
    return this.labels[r] = Qt(this, n), this;
  }, e.removeLabel = function(r) {
    return delete this.labels[r], this;
  }, e.addPause = function(r, n, o) {
    var a = ct.delayedCall(0, n || pi, o);
    return a.data = "isPause", this._hasPause = 1, _e(this, a, Qt(this, r));
  }, e.removePause = function(r) {
    var n = this._first;
    for (r = Qt(this, r); n; )
      n._start === r && n.data === "isPause" && Le(n), n = n._next;
  }, e.killTweensOf = function(r, n, o) {
    for (var a = this.getTweensOf(r, o), h = a.length; h--; )
      Ee !== a[h] && a[h].kill(r, n);
    return this;
  }, e.getTweensOf = function(r, n) {
    for (var o = [], a = ee(r), h = this._first, l = Ce(n), c; h; )
      h instanceof ct ? Am(h._targets, a) && (l ? (!Ee || h._initted && h._ts) && h.globalTime(0) <= n && h.globalTime(h.totalDuration()) > n : !n || h.isActive()) && o.push(h) : (c = h.getTweensOf(a, n)).length && o.push.apply(o, c), h = h._next;
    return o;
  }, e.tweenTo = function(r, n) {
    n = n || {};
    var o = this, a = Qt(o, r), h = n, l = h.startAt, c = h.onStart, u = h.onStartParams, f = h.immediateRender, d, _ = ct.to(o, qt({
      ease: n.ease || "none",
      lazy: !1,
      immediateRender: !1,
      time: a,
      overwrite: "auto",
      duration: n.duration || Math.abs((a - (l && "time" in l ? l.time : o._time)) / o.timeScale()) || j,
      onStart: function() {
        if (o.pause(), !d) {
          var m = n.duration || Math.abs((a - (l && "time" in l ? l.time : o._time)) / o.timeScale());
          _._dur !== m && Is(_, m, 0, 1).render(_._time, !0, !0), d = 1;
        }
        c && c.apply(_, u || []);
      }
    }, n));
    return f ? _.render(0) : _;
  }, e.tweenFromTo = function(r, n, o) {
    return this.tweenTo(n, qt({
      startAt: {
        time: Qt(this, r)
      }
    }, o));
  }, e.recent = function() {
    return this._recent;
  }, e.nextLabel = function(r) {
    return r === void 0 && (r = this._time), Za(this, Qt(this, r));
  }, e.previousLabel = function(r) {
    return r === void 0 && (r = this._time), Za(this, Qt(this, r), 1);
  }, e.currentLabel = function(r) {
    return arguments.length ? this.seek(r, !0) : this.previousLabel(this._time + j);
  }, e.shiftChildren = function(r, n, o) {
    o === void 0 && (o = 0);
    for (var a = this._first, h = this.labels, l; a; )
      a._start >= o && (a._start += r, a._end += r), a = a._next;
    if (n)
      for (l in h)
        h[l] >= o && (h[l] += r);
    return es(this);
  }, e.invalidate = function(r) {
    var n = this._first;
    for (this._lock = 0; n; )
      n.invalidate(r), n = n._next;
    return i.prototype.invalidate.call(this, r);
  }, e.clear = function(r) {
    r === void 0 && (r = !0);
    for (var n = this._first, o; n; )
      o = n._next, this.remove(n), n = o;
    return this._dp && (this._time = this._tTime = this._pTime = 0), r && (this.labels = {}), es(this);
  }, e.totalDuration = function(r) {
    var n = 0, o = this, a = o._last, h = te, l, c, u;
    if (arguments.length)
      return o.timeScale((o._repeat < 0 ? o.duration() : o.totalDuration()) / (o.reversed() ? -r : r));
    if (o._dirty) {
      for (u = o.parent; a; )
        l = a._prev, a._dirty && a.totalDuration(), c = a._start, c > h && o._sort && a._ts && !o._lock ? (o._lock = 1, _e(o, a, c - a._delay, 1)._lock = 0) : h = c, c < 0 && a._ts && (n -= c, (!u && !o._dp || u && u.smoothChildTiming) && (o._start += c / o._ts, o._time -= c, o._tTime -= c), o.shiftChildren(-c, !1, -1 / 0), h = 0), a._end > n && a._ts && (n = a._end), a = l;
      Is(o, o === st && o._time > n ? o._time : n, 1, 1), o._dirty = 0;
    }
    return o._tDur;
  }, t.updateRoot = function(r) {
    if (st._ts && (pc(st, rr(r, st)), dc = $t.frame), $t.frame >= Xa) {
      Xa += Xt.autoSleep || 120;
      var n = st._first;
      if ((!n || !n._ts) && Xt.autoSleep && $t._listeners.length < 2) {
        for (; n && !n._ts; )
          n = n._next;
        n || $t.sleep();
      }
    }
  }, t;
})(gi);
qt(Et.prototype, {
  _lock: 0,
  _hasPause: 0,
  _forcing: 0
});
var Ym = function(t, e, s, r, n, o, a) {
  var h = new Lt(this._pt, t, e, 0, 1, Vc, null, n), l = 0, c = 0, u, f, d, _, p, m, g, y;
  for (h.b = s, h.e = r, s += "", r += "", (g = ~r.indexOf("random(")) && (r = _i(r)), o && (y = [s, r], o(y, t, e), s = y[0], r = y[1]), f = s.match(Zr) || []; u = Zr.exec(r); )
    _ = u[0], p = r.substring(l, u.index), d ? d = (d + 1) % 5 : p.substr(-5) === "rgba(" && (d = 1), _ !== f[c++] && (m = parseFloat(f[c - 1]) || 0, h._pt = {
      _next: h._pt,
      p: p || c === 1 ? p : ",",
      //note: SVG spec allows omission of comma/space when a negative sign is wedged between two numbers, like 2.5-5.3 instead of 2.5,-5.3 but when tweening, the negative value may switch to positive, so we insert the comma just in case.
      s: m,
      c: _.charAt(1) === "=" ? ws(m, _) - m : parseFloat(_) - m,
      m: d && d < 4 ? Math.round : 0
    }, l = Zr.lastIndex);
  return h.c = l < r.length ? r.substring(l, r.length) : "", h.fp = a, (ac.test(r) || g) && (h.e = 0), this._pt = h, h;
}, bo = function(t, e, s, r, n, o, a, h, l, c) {
  at(r) && (r = r(n || 0, t, o));
  var u = t[e], f = s !== "get" ? s : at(u) ? l ? t[e.indexOf("set") || !at(t["get" + e.substr(3)]) ? e : "get" + e.substr(3)](l) : t[e]() : u, d = at(u) ? l ? Zm : Uc : vo, _;
  if (bt(r) && (~r.indexOf("random(") && (r = _i(r)), r.charAt(1) === "=" && (_ = ws(f, r) + (St(f) || 0), (_ || _ === 0) && (r = _))), !c || f !== r || Gn)
    return !isNaN(f * r) && r !== "" ? (_ = new Lt(this._pt, t, e, +f || 0, r - (f || 0), typeof u == "boolean" ? Jm : Wc, 0, d), l && (_.fp = l), a && _.modifier(a, this, t), this._pt = _) : (!u && !(e in t) && _o(e, r), Ym.call(this, t, e, f, r, d, h || Xt.stringFilter, l));
}, Xm = function(t, e, s, r, n) {
  if (at(t) && (t = oi(t, n, e, s, r)), !ge(t) || t.style && t.nodeType || Ct(t) || nc(t))
    return bt(t) ? oi(t, n, e, s, r) : t;
  var o = {}, a;
  for (a in t)
    o[a] = oi(t[a], n, e, s, r);
  return o;
}, Dc = function(t, e, s, r, n, o) {
  var a, h, l, c;
  if (Ht[t] && (a = new Ht[t]()).init(n, a.rawVars ? e[t] : Xm(e[t], r, n, o, s), s, r, o) !== !1 && (s._pt = h = new Lt(s._pt, n, t, 0, 1, a.render, a, 0, a.priority), s !== ys))
    for (l = s._ptLookup[s._targets.indexOf(n)], c = a._props.length; c--; )
      l[a._props[c]] = h;
  return a;
}, Ee, Gn, wo = function i(t, e, s) {
  var r = t.vars, n = r.ease, o = r.startAt, a = r.immediateRender, h = r.lazy, l = r.onUpdate, c = r.runBackwards, u = r.yoyoEase, f = r.keyframes, d = r.autoRevert, _ = t._dur, p = t._startAt, m = t._targets, g = t.parent, y = g && g.data === "nested" ? g.vars.targets : m, x = t._overwrite === "auto" && !co, b = t.timeline, A, w, v, T, S, C, P, B, I, L, H, M, k;
  if (b && (!f || !n) && (n = "none"), t._ease = ss(n, Ms.ease), t._yEase = u ? Bc(ss(u === !0 ? n : u, Ms.ease)) : 0, u && t._yoyo && !t._repeat && (u = t._yEase, t._yEase = t._ease, t._ease = u), t._from = !b && !!r.runBackwards, !b || f && !r.stagger) {
    if (B = m[0] ? ts(m[0]).harness : 0, M = B && r[B.prop], A = ir(r, mo), p && (p._zTime < 0 && p.progress(1), e < 0 && c && a && !d ? p.render(-1, !0) : p.revert(c && _ ? Xi : wm), p._lazy = 0), o) {
      if (Le(t._startAt = ct.set(m, qt({
        data: "isStart",
        overwrite: !1,
        parent: g,
        immediateRender: !0,
        lazy: !p && Ft(h),
        startAt: null,
        delay: 0,
        onUpdate: l && function() {
          return Yt(t, "onUpdate");
        },
        stagger: 0
      }, o))), t._startAt._dp = 0, t._startAt._sat = t, e < 0 && (At || !a && !d) && t._startAt.revert(Xi), a && _ && e <= 0 && s <= 0) {
        e && (t._zTime = e);
        return;
      }
    } else if (c && _ && !p) {
      if (e && (a = !1), v = qt({
        overwrite: !1,
        data: "isFromStart",
        //we tag the tween with as "isFromStart" so that if [inside a plugin] we need to only do something at the very END of a tween, we have a way of identifying this tween as merely the one that's setting the beginning values for a "from()" tween. For example, clearProps in CSSPlugin should only get applied at the very END of a tween and without this tag, from(...{height:100, clearProps:"height", delay:1}) would wipe the height at the beginning of the tween and after 1 second, it'd kick back in.
        lazy: a && !p && Ft(h),
        immediateRender: a,
        //zero-duration tweens render immediately by default, but if we're not specifically instructed to render this tween immediately, we should skip this and merely _init() to record the starting values (rendering them immediately would push them to completion which is wasteful in that case - we'd have to render(-1) immediately after)
        stagger: 0,
        parent: g
        //ensures that nested tweens that had a stagger are handled properly, like gsap.from(".class", {y: gsap.utils.wrap([-100,100]), stagger: 0.5})
      }, A), M && (v[B.prop] = M), Le(t._startAt = ct.set(m, v)), t._startAt._dp = 0, t._startAt._sat = t, e < 0 && (At ? t._startAt.revert(Xi) : t._startAt.render(-1, !0)), t._zTime = e, !a)
        i(t._startAt, j, j);
      else if (!e)
        return;
    }
    for (t._pt = t._ptCache = 0, h = _ && Ft(h) || h && !_, w = 0; w < m.length; w++) {
      if (S = m[w], P = S._gsap || yo(m)[w]._gsap, t._ptLookup[w] = L = {}, Bn[P.id] && Fe.length && sr(), H = y === m ? w : y.indexOf(S), B && (I = new B()).init(S, M || A, t, H, y) !== !1 && (t._pt = T = new Lt(t._pt, S, I.name, 0, 1, I.render, I, 0, I.priority), I._props.forEach(function(lt) {
        L[lt] = T;
      }), I.priority && (C = 1)), !B || M)
        for (v in A)
          Ht[v] && (I = Dc(v, A, t, H, S, y)) ? I.priority && (C = 1) : L[v] = T = bo.call(t, S, v, "get", A[v], H, y, 0, r.stringFilter);
      t._op && t._op[w] && t.kill(S, t._op[w]), x && t._pt && (Ee = t, st.killTweensOf(S, L, t.globalTime(e)), k = !t.parent, Ee = 0), t._pt && h && (Bn[P.id] = 1);
    }
    C && Nc(t), t._onInit && t._onInit(t);
  }
  t._onUpdate = l, t._initted = (!t._op || t._pt) && !k, f && e <= 0 && b.render(te, !0, !0);
}, jm = function(t, e, s, r, n, o, a, h) {
  var l = (t._pt && t._ptCache || (t._ptCache = {}))[e], c, u, f, d;
  if (!l)
    for (l = t._ptCache[e] = [], f = t._ptLookup, d = t._targets.length; d--; ) {
      if (c = f[d][e], c && c.d && c.d._pt)
        for (c = c.d._pt; c && c.p !== e && c.fp !== e; )
          c = c._next;
      if (!c)
        return Gn = 1, t.vars[e] = "+=0", wo(t, a), Gn = 0, h ? fi(e + " not eligible for reset") : 1;
      l.push(c);
    }
  for (d = l.length; d--; )
    u = l[d], c = u._pt || u, c.s = (r || r === 0) && !n ? r : c.s + (r || 0) + o * c.c, c.c = s - c.s, u.e && (u.e = ht(s) + St(u.e)), u.b && (u.b = c.s + St(u.b));
}, qm = function(t, e) {
  var s = t[0] ? ts(t[0]).harness : 0, r = s && s.aliases, n, o, a, h;
  if (!r)
    return e;
  n = ks({}, e);
  for (o in r)
    if (o in n)
      for (h = r[o].split(","), a = h.length; a--; )
        n[h[a]] = n[o];
  return n;
}, Km = function(t, e, s, r) {
  var n = e.ease || r || "power1.inOut", o, a;
  if (Ct(e))
    a = s[t] || (s[t] = []), e.forEach(function(h, l) {
      return a.push({
        t: l / (e.length - 1) * 100,
        v: h,
        e: n
      });
    });
  else
    for (o in e)
      a = s[o] || (s[o] = []), o === "ease" || a.push({
        t: parseFloat(t),
        v: e[o],
        e: n
      });
}, oi = function(t, e, s, r, n) {
  return at(t) ? t.call(e, s, r, n) : bt(t) && ~t.indexOf("random(") ? _i(t) : t;
}, zc = go + "repeat,repeatDelay,yoyo,repeatRefresh,yoyoEase,autoRevert", Gc = {};
Ot(zc + ",id,stagger,delay,duration,paused,scrollTrigger", function(i) {
  return Gc[i] = 1;
});
var ct = /* @__PURE__ */ (function(i) {
  ic(t, i);
  function t(s, r, n, o) {
    var a;
    typeof r == "number" && (n.duration = r, r = n, n = null), a = i.call(this, o ? r : ri(r)) || this;
    var h = a.vars, l = h.duration, c = h.delay, u = h.immediateRender, f = h.stagger, d = h.overwrite, _ = h.keyframes, p = h.defaults, m = h.scrollTrigger, g = h.yoyoEase, y = r.parent || st, x = (Ct(s) || nc(s) ? Ce(s[0]) : "length" in r) ? [s] : ee(s), b, A, w, v, T, S, C, P;
    if (a._targets = x.length ? yo(x) : fi("GSAP target " + s + " not found. https://gsap.com", !Xt.nullTargetWarn) || [], a._ptLookup = [], a._overwrite = d, _ || f || Ui(l) || Ui(c)) {
      if (r = a.vars, b = a.timeline = new Et({
        data: "nested",
        defaults: p || {},
        targets: y && y.data === "nested" ? y.vars.targets : x
      }), b.kill(), b.parent = b._dp = xe(a), b._start = 0, f || Ui(l) || Ui(c)) {
        if (v = x.length, C = f && Ac(f), ge(f))
          for (T in f)
            ~zc.indexOf(T) && (P || (P = {}), P[T] = f[T]);
        for (A = 0; A < v; A++)
          w = ir(r, Gc), w.stagger = 0, g && (w.yoyoEase = g), P && ks(w, P), S = x[A], w.duration = +oi(l, xe(a), A, S, x), w.delay = (+oi(c, xe(a), A, S, x) || 0) - a._delay, !f && v === 1 && w.delay && (a._delay = c = w.delay, a._start += c, w.delay = 0), b.to(S, w, C ? C(A, S, x) : 0), b._ease = U.none;
        b.duration() ? l = c = 0 : a.timeline = 0;
      } else if (_) {
        ri(qt(b.vars.defaults, {
          ease: "none"
        })), b._ease = ss(_.ease || r.ease || "none");
        var B = 0, I, L, H;
        if (Ct(_))
          _.forEach(function(M) {
            return b.to(x, M, ">");
          }), b.duration();
        else {
          w = {};
          for (T in _)
            T === "ease" || T === "easeEach" || Km(T, _[T], w, _.easeEach);
          for (T in w)
            for (I = w[T].sort(function(M, k) {
              return M.t - k.t;
            }), B = 0, A = 0; A < I.length; A++)
              L = I[A], H = {
                ease: L.e,
                duration: (L.t - (A ? I[A - 1].t : 0)) / 100 * l
              }, H[T] = L.v, b.to(x, H, B), B += H.duration;
          b.duration() < l && b.to({}, {
            duration: l - b.duration()
          });
        }
      }
      l || a.duration(l = b.duration());
    } else
      a.timeline = 0;
    return d === !0 && !co && (Ee = xe(a), st.killTweensOf(x), Ee = 0), _e(y, xe(a), n), r.reversed && a.reverse(), r.paused && a.paused(!0), (u || !l && !_ && a._start === ut(y._time) && Ft(u) && Pm(xe(a)) && y.data !== "nested") && (a._tTime = -j, a.render(Math.max(0, -c) || 0)), m && xc(xe(a), m), a;
  }
  var e = t.prototype;
  return e.render = function(r, n, o) {
    var a = this._time, h = this._tDur, l = this._dur, c = r < 0, u = r > h - j && !c ? h : r < j ? 0 : r, f, d, _, p, m, g, y, x, b;
    if (!l)
      km(this, r, n, o);
    else if (u !== this._tTime || !r || o || !this._initted && this._tTime || this._startAt && this._zTime < 0 !== c || this._lazy) {
      if (f = u, x = this.timeline, this._repeat) {
        if (p = l + this._rDelay, this._repeat < -1 && c)
          return this.totalTime(p * 100 + r, n, o);
        if (f = ut(u % p), u === h ? (_ = this._repeat, f = l) : (m = ut(u / p), _ = ~~m, _ && _ === m ? (f = l, _--) : f > l && (f = l)), g = this._yoyo && _ & 1, g && (b = this._yEase, f = l - f), m = Es(this._tTime, p), f === a && !o && this._initted && _ === m)
          return this._tTime = u, this;
        _ !== m && (x && this._yEase && Fc(x, g), this.vars.repeatRefresh && !g && !this._lock && f !== p && this._initted && (this._lock = o = 1, this.render(ut(p * _), !0).invalidate()._lock = 0));
      }
      if (!this._initted) {
        if (bc(this, c ? r : f, o, n, u))
          return this._tTime = 0, this;
        if (a !== this._time && !(o && this.vars.repeatRefresh && _ !== m))
          return this;
        if (l !== this._dur)
          return this.render(r, n, o);
      }
      if (this._tTime = u, this._time = f, !this._act && this._ts && (this._act = 1, this._lazy = 0), this.ratio = y = (b || this._ease)(f / l), this._from && (this.ratio = y = 1 - y), !a && u && !n && !m && (Yt(this, "onStart"), this._tTime !== u))
        return this;
      for (d = this._pt; d; )
        d.r(y, d.d), d = d._next;
      x && x.render(r < 0 ? r : x._dur * x._ease(f / this._dur), n, o) || this._startAt && (this._zTime = r), this._onUpdate && !n && (c && Fn(this, r, n, o), Yt(this, "onUpdate")), this._repeat && _ !== m && this.vars.onRepeat && !n && this.parent && Yt(this, "onRepeat"), (u === this._tDur || !u) && this._tTime === u && (c && !this._onUpdate && Fn(this, r, !0, !0), (r || !l) && (u === this._tDur && this._ts > 0 || !u && this._ts < 0) && Le(this, 1), !n && !(c && !a) && (u || a || g) && (Yt(this, u === h ? "onComplete" : "onReverseComplete", !0), this._prom && !(u < h && this.timeScale() > 0) && this._prom()));
    }
    return this;
  }, e.targets = function() {
    return this._targets;
  }, e.invalidate = function(r) {
    return (!r || !this.vars.runBackwards) && (this._startAt = 0), this._pt = this._op = this._onUpdate = this._lazy = this.ratio = 0, this._ptLookup = [], this.timeline && this.timeline.invalidate(r), i.prototype.invalidate.call(this, r);
  }, e.resetTo = function(r, n, o, a, h) {
    mi || $t.wake(), this._ts || this.play();
    var l = Math.min(this._dur, (this._dp._time - this._start) * this._ts), c;
    return this._initted || wo(this, l), c = this._ease(l / this._dur), jm(this, r, n, o, a, c, l, h) ? this.resetTo(r, n, o, a, 1) : (br(this, 0), this.parent || gc(this._dp, this, "_first", "_last", this._dp._sort ? "_start" : 0), this.render(0));
  }, e.kill = function(r, n) {
    if (n === void 0 && (n = "all"), !r && (!n || n === "all"))
      return this._lazy = this._pt = 0, this.parent ? qs(this) : this.scrollTrigger && this.scrollTrigger.kill(!!At), this;
    if (this.timeline) {
      var o = this.timeline.totalDuration();
      return this.timeline.killTweensOf(r, n, Ee && Ee.vars.overwrite !== !0)._first || qs(this), this.parent && o !== this.timeline.totalDuration() && Is(this, this._dur * this.timeline._tDur / o, 0, 1), this;
    }
    var a = this._targets, h = r ? ee(r) : a, l = this._ptLookup, c = this._pt, u, f, d, _, p, m, g;
    if ((!n || n === "all") && Tm(a, h))
      return n === "all" && (this._pt = 0), qs(this);
    for (u = this._op = this._op || [], n !== "all" && (bt(n) && (p = {}, Ot(n, function(y) {
      return p[y] = 1;
    }), n = p), n = qm(a, n)), g = a.length; g--; )
      if (~h.indexOf(a[g])) {
        f = l[g], n === "all" ? (u[g] = n, _ = f, d = {}) : (d = u[g] = u[g] || {}, _ = n);
        for (p in _)
          m = f && f[p], m && ((!("kill" in m.d) || m.d.kill(p) === !0) && yr(this, m, "_pt"), delete f[p]), d !== "all" && (d[p] = 1);
      }
    return this._initted && !this._pt && c && qs(this), this;
  }, t.to = function(r, n) {
    return new t(r, n, arguments[2]);
  }, t.from = function(r, n) {
    return ni(1, arguments);
  }, t.delayedCall = function(r, n, o, a) {
    return new t(n, 0, {
      immediateRender: !1,
      lazy: !1,
      overwrite: !1,
      delay: r,
      onComplete: n,
      onReverseComplete: n,
      onCompleteParams: o,
      onReverseCompleteParams: o,
      callbackScope: a
    });
  }, t.fromTo = function(r, n, o) {
    return ni(2, arguments);
  }, t.set = function(r, n) {
    return n.duration = 0, n.repeatDelay || (n.repeat = 0), new t(r, n);
  }, t.killTweensOf = function(r, n, o) {
    return st.killTweensOf(r, n, o);
  }, t;
})(gi);
qt(ct.prototype, {
  _targets: [],
  _lazy: 0,
  _startAt: 0,
  _op: 0,
  _onInit: 0
});
Ot("staggerTo,staggerFrom,staggerFromTo", function(i) {
  ct[i] = function() {
    var t = new Et(), e = Ln.call(arguments, 0);
    return e.splice(i === "staggerFromTo" ? 5 : 4, 0, 0), t[i].apply(t, e);
  };
});
var vo = function(t, e, s) {
  return t[e] = s;
}, Uc = function(t, e, s) {
  return t[e](s);
}, Zm = function(t, e, s, r) {
  return t[e](r.fp, s);
}, Qm = function(t, e, s) {
  return t.setAttribute(e, s);
}, Ao = function(t, e) {
  return at(t[e]) ? Uc : uo(t[e]) && t.setAttribute ? Qm : vo;
}, Wc = function(t, e) {
  return e.set(e.t, e.p, Math.round((e.s + e.c * t) * 1e6) / 1e6, e);
}, Jm = function(t, e) {
  return e.set(e.t, e.p, !!(e.s + e.c * t), e);
}, Vc = function(t, e) {
  var s = e._pt, r = "";
  if (!t && e.b)
    r = e.b;
  else if (t === 1 && e.e)
    r = e.e;
  else {
    for (; s; )
      r = s.p + (s.m ? s.m(s.s + s.c * t) : Math.round((s.s + s.c * t) * 1e4) / 1e4) + r, s = s._next;
    r += e.c;
  }
  e.set(e.t, e.p, r, e);
}, So = function(t, e) {
  for (var s = e._pt; s; )
    s.r(t, s.d), s = s._next;
}, tg = function(t, e, s, r) {
  for (var n = this._pt, o; n; )
    o = n._next, n.p === r && n.modifier(t, e, s), n = o;
}, eg = function(t) {
  for (var e = this._pt, s, r; e; )
    r = e._next, e.p === t && !e.op || e.op === t ? yr(this, e, "_pt") : e.dep || (s = 1), e = r;
  return !s;
}, sg = function(t, e, s, r) {
  r.mSet(t, e, r.m.call(r.tween, s, r.mt), r);
}, Nc = function(t) {
  for (var e = t._pt, s, r, n, o; e; ) {
    for (s = e._next, r = n; r && r.pr > e.pr; )
      r = r._next;
    (e._prev = r ? r._prev : o) ? e._prev._next = e : n = e, (e._next = r) ? r._prev = e : o = e, e = s;
  }
  t._pt = n;
}, Lt = /* @__PURE__ */ (function() {
  function i(e, s, r, n, o, a, h, l, c) {
    this.t = s, this.s = n, this.c = o, this.p = r, this.r = a || Wc, this.d = h || this, this.set = l || vo, this.pr = c || 0, this._next = e, e && (e._prev = this);
  }
  var t = i.prototype;
  return t.modifier = function(s, r, n) {
    this.mSet = this.mSet || this.set, this.set = sg, this.m = s, this.mt = n, this.tween = r;
  }, i;
})();
Ot(go + "parent,duration,ease,delay,overwrite,runBackwards,startAt,yoyo,immediateRender,repeat,repeatDelay,data,paused,reversed,lazy,callbackScope,stringFilter,id,yoyoEase,stagger,inherit,repeatRefresh,keyframes,autoRevert,scrollTrigger", function(i) {
  return mo[i] = 1;
});
jt.TweenMax = jt.TweenLite = ct;
jt.TimelineLite = jt.TimelineMax = Et;
st = new Et({
  sortChildren: !1,
  defaults: Ms,
  autoRemoveChildren: !0,
  id: "root",
  smoothChildTiming: !0
});
Xt.stringFilter = Rc;
var is = [], qi = {}, ig = [], Ja = 0, rg = 0, sn = function(t) {
  return (qi[t] || ig).map(function(e) {
    return e();
  });
}, Un = function() {
  var t = Date.now(), e = [];
  t - Ja > 2 && (sn("matchMediaInit"), is.forEach(function(s) {
    var r = s.queries, n = s.conditions, o, a, h, l;
    for (a in r)
      o = fe.matchMedia(r[a]).matches, o && (h = 1), o !== n[a] && (n[a] = o, l = 1);
    l && (s.revert(), h && e.push(s));
  }), sn("matchMediaRevert"), e.forEach(function(s) {
    return s.onMatch(s, function(r) {
      return s.add(null, r);
    });
  }), Ja = t, sn("matchMedia"));
}, Hc = /* @__PURE__ */ (function() {
  function i(e, s) {
    this.selector = s && Dn(s), this.data = [], this._r = [], this.isReverted = !1, this.id = rg++, e && this.add(e);
  }
  var t = i.prototype;
  return t.add = function(s, r, n) {
    at(s) && (n = r, r = s, s = at);
    var o = this, a = function() {
      var l = J, c = o.selector, u;
      return l && l !== o && l.data.push(o), n && (o.selector = Dn(n)), J = o, u = r.apply(o, arguments), at(u) && o._r.push(u), J = l, o.selector = c, o.isReverted = !1, u;
    };
    return o.last = a, s === at ? a(o, function(h) {
      return o.add(null, h);
    }) : s ? o[s] = a : a;
  }, t.ignore = function(s) {
    var r = J;
    J = null, s(this), J = r;
  }, t.getTweens = function() {
    var s = [];
    return this.data.forEach(function(r) {
      return r instanceof i ? s.push.apply(s, r.getTweens()) : r instanceof ct && !(r.parent && r.parent.data === "nested") && s.push(r);
    }), s;
  }, t.clear = function() {
    this._r.length = this.data.length = 0;
  }, t.kill = function(s, r) {
    var n = this;
    if (s ? (function() {
      for (var a = n.getTweens(), h = n.data.length, l; h--; )
        l = n.data[h], l.data === "isFlip" && (l.revert(), l.getChildren(!0, !0, !1).forEach(function(c) {
          return a.splice(a.indexOf(c), 1);
        }));
      for (a.map(function(c) {
        return {
          g: c._dur || c._delay || c._sat && !c._sat.vars.immediateRender ? c.globalTime(0) : -1 / 0,
          t: c
        };
      }).sort(function(c, u) {
        return u.g - c.g || -1 / 0;
      }).forEach(function(c) {
        return c.t.revert(s);
      }), h = n.data.length; h--; )
        l = n.data[h], l instanceof Et ? l.data !== "nested" && (l.scrollTrigger && l.scrollTrigger.revert(), l.kill()) : !(l instanceof ct) && l.revert && l.revert(s);
      n._r.forEach(function(c) {
        return c(s, n);
      }), n.isReverted = !0;
    })() : this.data.forEach(function(a) {
      return a.kill && a.kill();
    }), this.clear(), r)
      for (var o = is.length; o--; )
        is[o].id === this.id && is.splice(o, 1);
  }, t.revert = function(s) {
    this.kill(s || {});
  }, i;
})(), ng = /* @__PURE__ */ (function() {
  function i(e) {
    this.contexts = [], this.scope = e, J && J.data.push(this);
  }
  var t = i.prototype;
  return t.add = function(s, r, n) {
    ge(s) || (s = {
      matches: s
    });
    var o = new Hc(0, n || this.scope), a = o.conditions = {}, h, l, c;
    J && !o.selector && (o.selector = J.selector), this.contexts.push(o), r = o.add("onMatch", r), o.queries = s;
    for (l in s)
      l === "all" ? c = 1 : (h = fe.matchMedia(s[l]), h && (is.indexOf(o) < 0 && is.push(o), (a[l] = h.matches) && (c = 1), h.addListener ? h.addListener(Un) : h.addEventListener("change", Un)));
    return c && r(o, function(u) {
      return o.add(null, u);
    }), this;
  }, t.revert = function(s) {
    this.kill(s || {});
  }, t.kill = function(s) {
    this.contexts.forEach(function(r) {
      return r.kill(s, !0);
    });
  }, i;
})(), nr = {
  registerPlugin: function() {
    for (var t = arguments.length, e = new Array(t), s = 0; s < t; s++)
      e[s] = arguments[s];
    e.forEach(function(r) {
      return kc(r);
    });
  },
  timeline: function(t) {
    return new Et(t);
  },
  getTweensOf: function(t, e) {
    return st.getTweensOf(t, e);
  },
  getProperty: function(t, e, s, r) {
    bt(t) && (t = ee(t)[0]);
    var n = ts(t || {}).get, o = s ? mc : _c;
    return s === "native" && (s = ""), t && (e ? o((Ht[e] && Ht[e].get || n)(t, e, s, r)) : function(a, h, l) {
      return o((Ht[a] && Ht[a].get || n)(t, a, h, l));
    });
  },
  quickSetter: function(t, e, s) {
    if (t = ee(t), t.length > 1) {
      var r = t.map(function(c) {
        return zt.quickSetter(c, e, s);
      }), n = r.length;
      return function(c) {
        for (var u = n; u--; )
          r[u](c);
      };
    }
    t = t[0] || {};
    var o = Ht[e], a = ts(t), h = a.harness && (a.harness.aliases || {})[e] || e, l = o ? function(c) {
      var u = new o();
      ys._pt = 0, u.init(t, s ? c + s : c, ys, 0, [t]), u.render(1, u), ys._pt && So(1, ys);
    } : a.set(t, h);
    return o ? l : function(c) {
      return l(t, h, s ? c + s : c, a, 1);
    };
  },
  quickTo: function(t, e, s) {
    var r, n = zt.to(t, qt((r = {}, r[e] = "+=0.1", r.paused = !0, r.stagger = 0, r), s || {})), o = function(h, l, c) {
      return n.resetTo(e, h, l, c);
    };
    return o.tween = n, o;
  },
  isTweening: function(t) {
    return st.getTweensOf(t, !0).length > 0;
  },
  defaults: function(t) {
    return t && t.ease && (t.ease = ss(t.ease, Ms.ease)), ja(Ms, t || {});
  },
  config: function(t) {
    return ja(Xt, t || {});
  },
  registerEffect: function(t) {
    var e = t.name, s = t.effect, r = t.plugins, n = t.defaults, o = t.extendTimeline;
    (r || "").split(",").forEach(function(a) {
      return a && !Ht[a] && !jt[a] && fi(e + " effect requires " + a + " plugin.");
    }), Qr[e] = function(a, h, l) {
      return s(ee(a), qt(h || {}, n), l);
    }, o && (Et.prototype[e] = function(a, h, l) {
      return this.add(Qr[e](a, ge(h) ? h : (l = h) && {}, this), l);
    });
  },
  registerEase: function(t, e) {
    U[t] = ss(e);
  },
  parseEase: function(t, e) {
    return arguments.length ? ss(t, e) : U;
  },
  getById: function(t) {
    return st.getById(t);
  },
  exportRoot: function(t, e) {
    t === void 0 && (t = {});
    var s = new Et(t), r, n;
    for (s.smoothChildTiming = Ft(t.smoothChildTiming), st.remove(s), s._dp = 0, s._time = s._tTime = st._time, r = st._first; r; )
      n = r._next, (e || !(!r._dur && r instanceof ct && r.vars.onComplete === r._targets[0])) && _e(s, r, r._start - r._delay), r = n;
    return _e(st, s, 0), s;
  },
  context: function(t, e) {
    return t ? new Hc(t, e) : J;
  },
  matchMedia: function(t) {
    return new ng(t);
  },
  matchMediaRefresh: function() {
    return is.forEach(function(t) {
      var e = t.conditions, s, r;
      for (r in e)
        e[r] && (e[r] = !1, s = 1);
      s && t.revert();
    }) || Un();
  },
  addEventListener: function(t, e) {
    var s = qi[t] || (qi[t] = []);
    ~s.indexOf(e) || s.push(e);
  },
  removeEventListener: function(t, e) {
    var s = qi[t], r = s && s.indexOf(e);
    r >= 0 && s.splice(r, 1);
  },
  utils: {
    wrap: Dm,
    wrapYoyo: zm,
    distribute: Ac,
    random: Tc,
    snap: Sc,
    normalize: Lm,
    getUnit: St,
    clamp: Rm,
    splitColor: Ec,
    toArray: ee,
    selector: Dn,
    mapRange: Pc,
    pipe: Fm,
    unitize: Om,
    interpolate: Gm,
    shuffle: vc
  },
  install: cc,
  effects: Qr,
  ticker: $t,
  updateRoot: Et.updateRoot,
  plugins: Ht,
  globalTimeline: st,
  core: {
    PropTween: Lt,
    globals: uc,
    Tween: ct,
    Timeline: Et,
    Animation: gi,
    getCache: ts,
    _removeLinkedListItem: yr,
    reverting: function() {
      return At;
    },
    context: function(t) {
      return t && J && (J.data.push(t), t._ctx = J), J;
    },
    suppressOverwrites: function(t) {
      return co = t;
    }
  }
};
Ot("to,from,fromTo,delayedCall,set,killTweensOf", function(i) {
  return nr[i] = ct[i];
});
$t.add(Et.updateRoot);
ys = nr.to({}, {
  duration: 0
});
var og = function(t, e) {
  for (var s = t._pt; s && s.p !== e && s.op !== e && s.fp !== e; )
    s = s._next;
  return s;
}, ag = function(t, e) {
  var s = t._targets, r, n, o;
  for (r in e)
    for (n = s.length; n--; )
      o = t._ptLookup[n][r], o && (o = o.d) && (o._pt && (o = og(o, r)), o && o.modifier && o.modifier(e[r], t, s[n], r));
}, rn = function(t, e) {
  return {
    name: t,
    headless: 1,
    rawVars: 1,
    //don't pre-process function-based values or "random()" strings.
    init: function(r, n, o) {
      o._onInit = function(a) {
        var h, l;
        if (bt(n) && (h = {}, Ot(n, function(c) {
          return h[c] = 1;
        }), n = h), e) {
          h = {};
          for (l in n)
            h[l] = e(n[l]);
          n = h;
        }
        ag(a, n);
      };
    }
  };
}, zt = nr.registerPlugin({
  name: "attr",
  init: function(t, e, s, r, n) {
    var o, a, h;
    this.tween = s;
    for (o in e)
      h = t.getAttribute(o) || "", a = this.add(t, "setAttribute", (h || 0) + "", e[o], r, n, 0, 0, o), a.op = o, a.b = h, this._props.push(o);
  },
  render: function(t, e) {
    for (var s = e._pt; s; )
      At ? s.set(s.t, s.p, s.b, s) : s.r(t, s.d), s = s._next;
  }
}, {
  name: "endArray",
  headless: 1,
  init: function(t, e) {
    for (var s = e.length; s--; )
      this.add(t, s, t[s] || 0, e[s], 0, 0, 0, 0, 0, 1);
  }
}, rn("roundProps", zn), rn("modifiers"), rn("snap", Sc)) || nr;
ct.version = Et.version = zt.version = "3.13.0";
lc = 1;
fo() && Rs();
U.Power0;
U.Power1;
U.Power2;
U.Power3;
U.Power4;
U.Linear;
U.Quad;
U.Cubic;
U.Quart;
U.Quint;
U.Strong;
U.Elastic;
U.Back;
U.SteppedEase;
U.Bounce;
U.Sine;
U.Expo;
U.Circ;
var th, Ie, vs, To, Qe, eh, Co, hg = function() {
  return typeof window < "u";
}, Pe = {}, Ke = 180 / Math.PI, As = Math.PI / 180, us = Math.atan2, sh = 1e8, Po = /([A-Z])/g, lg = /(left|right|width|margin|padding|x)/i, cg = /[\s,\(]\S/, me = {
  autoAlpha: "opacity,visibility",
  scale: "scaleX,scaleY",
  alpha: "opacity"
}, Wn = function(t, e) {
  return e.set(e.t, e.p, Math.round((e.s + e.c * t) * 1e4) / 1e4 + e.u, e);
}, ug = function(t, e) {
  return e.set(e.t, e.p, t === 1 ? e.e : Math.round((e.s + e.c * t) * 1e4) / 1e4 + e.u, e);
}, dg = function(t, e) {
  return e.set(e.t, e.p, t ? Math.round((e.s + e.c * t) * 1e4) / 1e4 + e.u : e.b, e);
}, fg = function(t, e) {
  var s = e.s + e.c * t;
  e.set(e.t, e.p, ~~(s + (s < 0 ? -0.5 : 0.5)) + e.u, e);
}, $c = function(t, e) {
  return e.set(e.t, e.p, t ? e.e : e.b, e);
}, Yc = function(t, e) {
  return e.set(e.t, e.p, t !== 1 ? e.b : e.e, e);
}, pg = function(t, e, s) {
  return t.style[e] = s;
}, _g = function(t, e, s) {
  return t.style.setProperty(e, s);
}, mg = function(t, e, s) {
  return t._gsap[e] = s;
}, gg = function(t, e, s) {
  return t._gsap.scaleX = t._gsap.scaleY = s;
}, yg = function(t, e, s, r, n) {
  var o = t._gsap;
  o.scaleX = o.scaleY = s, o.renderTransform(n, o);
}, xg = function(t, e, s, r, n) {
  var o = t._gsap;
  o[e] = s, o.renderTransform(n, o);
}, rt = "transform", Dt = rt + "Origin", bg = function i(t, e) {
  var s = this, r = this.target, n = r.style, o = r._gsap;
  if (t in Pe && n) {
    if (this.tfm = this.tfm || {}, t !== "transform")
      t = me[t] || t, ~t.indexOf(",") ? t.split(",").forEach(function(a) {
        return s.tfm[a] = we(r, a);
      }) : this.tfm[t] = o.x ? o[t] : we(r, t), t === Dt && (this.tfm.zOrigin = o.zOrigin);
    else
      return me.transform.split(",").forEach(function(a) {
        return i.call(s, a, e);
      });
    if (this.props.indexOf(rt) >= 0)
      return;
    o.svg && (this.svgo = r.getAttribute("data-svg-origin"), this.props.push(Dt, e, "")), t = rt;
  }
  (n || e) && this.props.push(t, e, n[t]);
}, Xc = function(t) {
  t.translate && (t.removeProperty("translate"), t.removeProperty("scale"), t.removeProperty("rotate"));
}, wg = function() {
  var t = this.props, e = this.target, s = e.style, r = e._gsap, n, o;
  for (n = 0; n < t.length; n += 3)
    t[n + 1] ? t[n + 1] === 2 ? e[t[n]](t[n + 2]) : e[t[n]] = t[n + 2] : t[n + 2] ? s[t[n]] = t[n + 2] : s.removeProperty(t[n].substr(0, 2) === "--" ? t[n] : t[n].replace(Po, "-$1").toLowerCase());
  if (this.tfm) {
    for (o in this.tfm)
      r[o] = this.tfm[o];
    r.svg && (r.renderTransform(), e.setAttribute("data-svg-origin", this.svgo || "")), n = Co(), (!n || !n.isStart) && !s[rt] && (Xc(s), r.zOrigin && s[Dt] && (s[Dt] += " " + r.zOrigin + "px", r.zOrigin = 0, r.renderTransform()), r.uncache = 1);
  }
}, jc = function(t, e) {
  var s = {
    target: t,
    props: [],
    revert: wg,
    save: bg
  };
  return t._gsap || zt.core.getCache(t), e && t.style && t.nodeType && e.split(",").forEach(function(r) {
    return s.save(r);
  }), s;
}, qc, Vn = function(t, e) {
  var s = Ie.createElementNS ? Ie.createElementNS((e || "http://www.w3.org/1999/xhtml").replace(/^https/, "http"), t) : Ie.createElement(t);
  return s && s.style ? s : Ie.createElement(t);
}, se = function i(t, e, s) {
  var r = getComputedStyle(t);
  return r[e] || r.getPropertyValue(e.replace(Po, "-$1").toLowerCase()) || r.getPropertyValue(e) || !s && i(t, Bs(e) || e, 1) || "";
}, ih = "O,Moz,ms,Ms,Webkit".split(","), Bs = function(t, e, s) {
  var r = e || Qe, n = r.style, o = 5;
  if (t in n && !s)
    return t;
  for (t = t.charAt(0).toUpperCase() + t.substr(1); o-- && !(ih[o] + t in n); )
    ;
  return o < 0 ? null : (o === 3 ? "ms" : o >= 0 ? ih[o] : "") + t;
}, Nn = function() {
  hg() && window.document && (th = window, Ie = th.document, vs = Ie.documentElement, Qe = Vn("div") || {
    style: {}
  }, Vn("div"), rt = Bs(rt), Dt = rt + "Origin", Qe.style.cssText = "border-width:0;line-height:0;position:absolute;padding:0", qc = !!Bs("perspective"), Co = zt.core.reverting, To = 1);
}, rh = function(t) {
  var e = t.ownerSVGElement, s = Vn("svg", e && e.getAttribute("xmlns") || "http://www.w3.org/2000/svg"), r = t.cloneNode(!0), n;
  r.style.display = "block", s.appendChild(r), vs.appendChild(s);
  try {
    n = r.getBBox();
  } catch {
  }
  return s.removeChild(r), vs.removeChild(s), n;
}, nh = function(t, e) {
  for (var s = e.length; s--; )
    if (t.hasAttribute(e[s]))
      return t.getAttribute(e[s]);
}, Kc = function(t) {
  var e, s;
  try {
    e = t.getBBox();
  } catch {
    e = rh(t), s = 1;
  }
  return e && (e.width || e.height) || s || (e = rh(t)), e && !e.width && !e.x && !e.y ? {
    x: +nh(t, ["x", "cx", "x1"]) || 0,
    y: +nh(t, ["y", "cy", "y1"]) || 0,
    width: 0,
    height: 0
  } : e;
}, Zc = function(t) {
  return !!(t.getCTM && (!t.parentNode || t.ownerSVGElement) && Kc(t));
}, os = function(t, e) {
  if (e) {
    var s = t.style, r;
    e in Pe && e !== Dt && (e = rt), s.removeProperty ? (r = e.substr(0, 2), (r === "ms" || e.substr(0, 6) === "webkit") && (e = "-" + e), s.removeProperty(r === "--" ? e : e.replace(Po, "-$1").toLowerCase())) : s.removeAttribute(e);
  }
}, Re = function(t, e, s, r, n, o) {
  var a = new Lt(t._pt, e, s, 0, 1, o ? Yc : $c);
  return t._pt = a, a.b = r, a.e = n, t._props.push(s), a;
}, oh = {
  deg: 1,
  rad: 1,
  turn: 1
}, vg = {
  grid: 1,
  flex: 1
}, De = function i(t, e, s, r) {
  var n = parseFloat(s) || 0, o = (s + "").trim().substr((n + "").length) || "px", a = Qe.style, h = lg.test(e), l = t.tagName.toLowerCase() === "svg", c = (l ? "client" : "offset") + (h ? "Width" : "Height"), u = 100, f = r === "px", d = r === "%", _, p, m, g;
  if (r === o || !n || oh[r] || oh[o])
    return n;
  if (o !== "px" && !f && (n = i(t, e, s, "px")), g = t.getCTM && Zc(t), (d || o === "%") && (Pe[e] || ~e.indexOf("adius")))
    return _ = g ? t.getBBox()[h ? "width" : "height"] : t[c], ht(d ? n / _ * u : n / 100 * _);
  if (a[h ? "width" : "height"] = u + (f ? o : r), p = r !== "rem" && ~e.indexOf("adius") || r === "em" && t.appendChild && !l ? t : t.parentNode, g && (p = (t.ownerSVGElement || {}).parentNode), (!p || p === Ie || !p.appendChild) && (p = Ie.body), m = p._gsap, m && d && m.width && h && m.time === $t.time && !m.uncache)
    return ht(n / m.width * u);
  if (d && (e === "height" || e === "width")) {
    var y = t.style[e];
    t.style[e] = u + r, _ = t[c], y ? t.style[e] = y : os(t, e);
  } else
    (d || o === "%") && !vg[se(p, "display")] && (a.position = se(t, "position")), p === t && (a.position = "static"), p.appendChild(Qe), _ = Qe[c], p.removeChild(Qe), a.position = "absolute";
  return h && d && (m = ts(p), m.time = $t.time, m.width = p[c]), ht(f ? _ * n / u : _ && n ? u / _ * n : 0);
}, we = function(t, e, s, r) {
  var n;
  return To || Nn(), e in me && e !== "transform" && (e = me[e], ~e.indexOf(",") && (e = e.split(",")[0])), Pe[e] && e !== "transform" ? (n = xi(t, r), n = e !== "transformOrigin" ? n[e] : n.svg ? n.origin : ar(se(t, Dt)) + " " + n.zOrigin + "px") : (n = t.style[e], (!n || n === "auto" || r || ~(n + "").indexOf("calc(")) && (n = or[e] && or[e](t, e, s) || se(t, e) || fc(t, e) || (e === "opacity" ? 1 : 0))), s && !~(n + "").trim().indexOf(" ") ? De(t, e, n, s) + s : n;
}, Ag = function(t, e, s, r) {
  if (!s || s === "none") {
    var n = Bs(e, t, 1), o = n && se(t, n, 1);
    o && o !== s ? (e = n, s = o) : e === "borderColor" && (s = se(t, "borderTopColor"));
  }
  var a = new Lt(this._pt, t.style, e, 0, 1, Vc), h = 0, l = 0, c, u, f, d, _, p, m, g, y, x, b, A;
  if (a.b = s, a.e = r, s += "", r += "", r.substring(0, 6) === "var(--" && (r = se(t, r.substring(4, r.indexOf(")")))), r === "auto" && (p = t.style[e], t.style[e] = r, r = se(t, e) || r, p ? t.style[e] = p : os(t, e)), c = [s, r], Rc(c), s = c[0], r = c[1], f = s.match(gs) || [], A = r.match(gs) || [], A.length) {
    for (; u = gs.exec(r); )
      m = u[0], y = r.substring(h, u.index), _ ? _ = (_ + 1) % 5 : (y.substr(-5) === "rgba(" || y.substr(-5) === "hsla(") && (_ = 1), m !== (p = f[l++] || "") && (d = parseFloat(p) || 0, b = p.substr((d + "").length), m.charAt(1) === "=" && (m = ws(d, m) + b), g = parseFloat(m), x = m.substr((g + "").length), h = gs.lastIndex - x.length, x || (x = x || Xt.units[e] || b, h === r.length && (r += x, a.e += x)), b !== x && (d = De(t, e, p, x) || 0), a._pt = {
        _next: a._pt,
        p: y || l === 1 ? y : ",",
        //note: SVG spec allows omission of comma/space when a negative sign is wedged between two numbers, like 2.5-5.3 instead of 2.5,-5.3 but when tweening, the negative value may switch to positive, so we insert the comma just in case.
        s: d,
        c: g - d,
        m: _ && _ < 4 || e === "zIndex" ? Math.round : 0
      });
    a.c = h < r.length ? r.substring(h, r.length) : "";
  } else
    a.r = e === "display" && r === "none" ? Yc : $c;
  return ac.test(r) && (a.e = 0), this._pt = a, a;
}, ah = {
  top: "0%",
  bottom: "100%",
  left: "0%",
  right: "100%",
  center: "50%"
}, Sg = function(t) {
  var e = t.split(" "), s = e[0], r = e[1] || "50%";
  return (s === "top" || s === "bottom" || r === "left" || r === "right") && (t = s, s = r, r = t), e[0] = ah[s] || s, e[1] = ah[r] || r, e.join(" ");
}, Tg = function(t, e) {
  if (e.tween && e.tween._time === e.tween._dur) {
    var s = e.t, r = s.style, n = e.u, o = s._gsap, a, h, l;
    if (n === "all" || n === !0)
      r.cssText = "", h = 1;
    else
      for (n = n.split(","), l = n.length; --l > -1; )
        a = n[l], Pe[a] && (h = 1, a = a === "transformOrigin" ? Dt : rt), os(s, a);
    h && (os(s, rt), o && (o.svg && s.removeAttribute("transform"), r.scale = r.rotate = r.translate = "none", xi(s, 1), o.uncache = 1, Xc(r)));
  }
}, or = {
  clearProps: function(t, e, s, r, n) {
    if (n.data !== "isFromStart") {
      var o = t._pt = new Lt(t._pt, e, s, 0, 0, Tg);
      return o.u = r, o.pr = -10, o.tween = n, t._props.push(s), 1;
    }
  }
  /* className feature (about 0.4kb gzipped).
  , className(plugin, target, property, endValue, tween) {
  	let _renderClassName = (ratio, data) => {
  			data.css.render(ratio, data.css);
  			if (!ratio || ratio === 1) {
  				let inline = data.rmv,
  					target = data.t,
  					p;
  				target.setAttribute("class", ratio ? data.e : data.b);
  				for (p in inline) {
  					_removeProperty(target, p);
  				}
  			}
  		},
  		_getAllStyles = (target) => {
  			let styles = {},
  				computed = getComputedStyle(target),
  				p;
  			for (p in computed) {
  				if (isNaN(p) && p !== "cssText" && p !== "length") {
  					styles[p] = computed[p];
  				}
  			}
  			_setDefaults(styles, _parseTransform(target, 1));
  			return styles;
  		},
  		startClassList = target.getAttribute("class"),
  		style = target.style,
  		cssText = style.cssText,
  		cache = target._gsap,
  		classPT = cache.classPT,
  		inlineToRemoveAtEnd = {},
  		data = {t:target, plugin:plugin, rmv:inlineToRemoveAtEnd, b:startClassList, e:(endValue.charAt(1) !== "=") ? endValue : startClassList.replace(new RegExp("(?:\\s|^)" + endValue.substr(2) + "(?![\\w-])"), "") + ((endValue.charAt(0) === "+") ? " " + endValue.substr(2) : "")},
  		changingVars = {},
  		startVars = _getAllStyles(target),
  		transformRelated = /(transform|perspective)/i,
  		endVars, p;
  	if (classPT) {
  		classPT.r(1, classPT.d);
  		_removeLinkedListItem(classPT.d.plugin, classPT, "_pt");
  	}
  	target.setAttribute("class", data.e);
  	endVars = _getAllStyles(target, true);
  	target.setAttribute("class", startClassList);
  	for (p in endVars) {
  		if (endVars[p] !== startVars[p] && !transformRelated.test(p)) {
  			changingVars[p] = endVars[p];
  			if (!style[p] && style[p] !== "0") {
  				inlineToRemoveAtEnd[p] = 1;
  			}
  		}
  	}
  	cache.classPT = plugin._pt = new PropTween(plugin._pt, target, "className", 0, 0, _renderClassName, data, 0, -11);
  	if (style.cssText !== cssText) { //only apply if things change. Otherwise, in cases like a background-image that's pulled dynamically, it could cause a refresh. See https://gsap.com/forums/topic/20368-possible-gsap-bug-switching-classnames-in-chrome/.
  		style.cssText = cssText; //we recorded cssText before we swapped classes and ran _getAllStyles() because in cases when a className tween is overwritten, we remove all the related tweening properties from that class change (otherwise class-specific stuff can't override properties we've directly set on the target's style object due to specificity).
  	}
  	_parseTransform(target, true); //to clear the caching of transforms
  	data.css = new gsap.plugins.css();
  	data.css.init(target, changingVars, tween);
  	plugin._props.push(...data.css._props);
  	return 1;
  }
  */
}, yi = [1, 0, 0, 1, 0, 0], Qc = {}, Jc = function(t) {
  return t === "matrix(1, 0, 0, 1, 0, 0)" || t === "none" || !t;
}, hh = function(t) {
  var e = se(t, rt);
  return Jc(e) ? yi : e.substr(7).match(oc).map(ht);
}, Mo = function(t, e) {
  var s = t._gsap || ts(t), r = t.style, n = hh(t), o, a, h, l;
  return s.svg && t.getAttribute("transform") ? (h = t.transform.baseVal.consolidate().matrix, n = [h.a, h.b, h.c, h.d, h.e, h.f], n.join(",") === "1,0,0,1,0,0" ? yi : n) : (n === yi && !t.offsetParent && t !== vs && !s.svg && (h = r.display, r.display = "block", o = t.parentNode, (!o || !t.offsetParent && !t.getBoundingClientRect().width) && (l = 1, a = t.nextElementSibling, vs.appendChild(t)), n = hh(t), h ? r.display = h : os(t, "display"), l && (a ? o.insertBefore(t, a) : o ? o.appendChild(t) : vs.removeChild(t))), e && n.length > 6 ? [n[0], n[1], n[4], n[5], n[12], n[13]] : n);
}, Hn = function(t, e, s, r, n, o) {
  var a = t._gsap, h = n || Mo(t, !0), l = a.xOrigin || 0, c = a.yOrigin || 0, u = a.xOffset || 0, f = a.yOffset || 0, d = h[0], _ = h[1], p = h[2], m = h[3], g = h[4], y = h[5], x = e.split(" "), b = parseFloat(x[0]) || 0, A = parseFloat(x[1]) || 0, w, v, T, S;
  s ? h !== yi && (v = d * m - _ * p) && (T = b * (m / v) + A * (-p / v) + (p * y - m * g) / v, S = b * (-_ / v) + A * (d / v) - (d * y - _ * g) / v, b = T, A = S) : (w = Kc(t), b = w.x + (~x[0].indexOf("%") ? b / 100 * w.width : b), A = w.y + (~(x[1] || x[0]).indexOf("%") ? A / 100 * w.height : A)), r || r !== !1 && a.smooth ? (g = b - l, y = A - c, a.xOffset = u + (g * d + y * p) - g, a.yOffset = f + (g * _ + y * m) - y) : a.xOffset = a.yOffset = 0, a.xOrigin = b, a.yOrigin = A, a.smooth = !!r, a.origin = e, a.originIsAbsolute = !!s, t.style[Dt] = "0px 0px", o && (Re(o, a, "xOrigin", l, b), Re(o, a, "yOrigin", c, A), Re(o, a, "xOffset", u, a.xOffset), Re(o, a, "yOffset", f, a.yOffset)), t.setAttribute("data-svg-origin", b + " " + A);
}, xi = function(t, e) {
  var s = t._gsap || new Lc(t);
  if ("x" in s && !e && !s.uncache)
    return s;
  var r = t.style, n = s.scaleX < 0, o = "px", a = "deg", h = getComputedStyle(t), l = se(t, Dt) || "0", c, u, f, d, _, p, m, g, y, x, b, A, w, v, T, S, C, P, B, I, L, H, M, k, lt, D, mt, Gt, Mt, Kt, Rt, Bt;
  return c = u = f = p = m = g = y = x = b = 0, d = _ = 1, s.svg = !!(t.getCTM && Zc(t)), h.translate && ((h.translate !== "none" || h.scale !== "none" || h.rotate !== "none") && (r[rt] = (h.translate !== "none" ? "translate3d(" + (h.translate + " 0 0").split(" ").slice(0, 3).join(", ") + ") " : "") + (h.rotate !== "none" ? "rotate(" + h.rotate + ") " : "") + (h.scale !== "none" ? "scale(" + h.scale.split(" ").join(",") + ") " : "") + (h[rt] !== "none" ? h[rt] : "")), r.scale = r.rotate = r.translate = "none"), v = Mo(t, s.svg), s.svg && (s.uncache ? (lt = t.getBBox(), l = s.xOrigin - lt.x + "px " + (s.yOrigin - lt.y) + "px", k = "") : k = !e && t.getAttribute("data-svg-origin"), Hn(t, k || l, !!k || s.originIsAbsolute, s.smooth !== !1, v)), A = s.xOrigin || 0, w = s.yOrigin || 0, v !== yi && (P = v[0], B = v[1], I = v[2], L = v[3], c = H = v[4], u = M = v[5], v.length === 6 ? (d = Math.sqrt(P * P + B * B), _ = Math.sqrt(L * L + I * I), p = P || B ? us(B, P) * Ke : 0, y = I || L ? us(I, L) * Ke + p : 0, y && (_ *= Math.abs(Math.cos(y * As))), s.svg && (c -= A - (A * P + w * I), u -= w - (A * B + w * L))) : (Bt = v[6], Kt = v[7], mt = v[8], Gt = v[9], Mt = v[10], Rt = v[11], c = v[12], u = v[13], f = v[14], T = us(Bt, Mt), m = T * Ke, T && (S = Math.cos(-T), C = Math.sin(-T), k = H * S + mt * C, lt = M * S + Gt * C, D = Bt * S + Mt * C, mt = H * -C + mt * S, Gt = M * -C + Gt * S, Mt = Bt * -C + Mt * S, Rt = Kt * -C + Rt * S, H = k, M = lt, Bt = D), T = us(-I, Mt), g = T * Ke, T && (S = Math.cos(-T), C = Math.sin(-T), k = P * S - mt * C, lt = B * S - Gt * C, D = I * S - Mt * C, Rt = L * C + Rt * S, P = k, B = lt, I = D), T = us(B, P), p = T * Ke, T && (S = Math.cos(T), C = Math.sin(T), k = P * S + B * C, lt = H * S + M * C, B = B * S - P * C, M = M * S - H * C, P = k, H = lt), m && Math.abs(m) + Math.abs(p) > 359.9 && (m = p = 0, g = 180 - g), d = ht(Math.sqrt(P * P + B * B + I * I)), _ = ht(Math.sqrt(M * M + Bt * Bt)), T = us(H, M), y = Math.abs(T) > 2e-4 ? T * Ke : 0, b = Rt ? 1 / (Rt < 0 ? -Rt : Rt) : 0), s.svg && (k = t.getAttribute("transform"), s.forceCSS = t.setAttribute("transform", "") || !Jc(se(t, rt)), k && t.setAttribute("transform", k))), Math.abs(y) > 90 && Math.abs(y) < 270 && (n ? (d *= -1, y += p <= 0 ? 180 : -180, p += p <= 0 ? 180 : -180) : (_ *= -1, y += y <= 0 ? 180 : -180)), e = e || s.uncache, s.x = c - ((s.xPercent = c && (!e && s.xPercent || (Math.round(t.offsetWidth / 2) === Math.round(-c) ? -50 : 0))) ? t.offsetWidth * s.xPercent / 100 : 0) + o, s.y = u - ((s.yPercent = u && (!e && s.yPercent || (Math.round(t.offsetHeight / 2) === Math.round(-u) ? -50 : 0))) ? t.offsetHeight * s.yPercent / 100 : 0) + o, s.z = f + o, s.scaleX = ht(d), s.scaleY = ht(_), s.rotation = ht(p) + a, s.rotationX = ht(m) + a, s.rotationY = ht(g) + a, s.skewX = y + a, s.skewY = x + a, s.transformPerspective = b + o, (s.zOrigin = parseFloat(l.split(" ")[2]) || !e && s.zOrigin || 0) && (r[Dt] = ar(l)), s.xOffset = s.yOffset = 0, s.force3D = Xt.force3D, s.renderTransform = s.svg ? Pg : qc ? tu : Cg, s.uncache = 0, s;
}, ar = function(t) {
  return (t = t.split(" "))[0] + " " + t[1];
}, nn = function(t, e, s) {
  var r = St(e);
  return ht(parseFloat(e) + parseFloat(De(t, "x", s + "px", r))) + r;
}, Cg = function(t, e) {
  e.z = "0px", e.rotationY = e.rotationX = "0deg", e.force3D = 0, tu(t, e);
}, Ne = "0deg", Vs = "0px", He = ") ", tu = function(t, e) {
  var s = e || this, r = s.xPercent, n = s.yPercent, o = s.x, a = s.y, h = s.z, l = s.rotation, c = s.rotationY, u = s.rotationX, f = s.skewX, d = s.skewY, _ = s.scaleX, p = s.scaleY, m = s.transformPerspective, g = s.force3D, y = s.target, x = s.zOrigin, b = "", A = g === "auto" && t && t !== 1 || g === !0;
  if (x && (u !== Ne || c !== Ne)) {
    var w = parseFloat(c) * As, v = Math.sin(w), T = Math.cos(w), S;
    w = parseFloat(u) * As, S = Math.cos(w), o = nn(y, o, v * S * -x), a = nn(y, a, -Math.sin(w) * -x), h = nn(y, h, T * S * -x + x);
  }
  m !== Vs && (b += "perspective(" + m + He), (r || n) && (b += "translate(" + r + "%, " + n + "%) "), (A || o !== Vs || a !== Vs || h !== Vs) && (b += h !== Vs || A ? "translate3d(" + o + ", " + a + ", " + h + ") " : "translate(" + o + ", " + a + He), l !== Ne && (b += "rotate(" + l + He), c !== Ne && (b += "rotateY(" + c + He), u !== Ne && (b += "rotateX(" + u + He), (f !== Ne || d !== Ne) && (b += "skew(" + f + ", " + d + He), (_ !== 1 || p !== 1) && (b += "scale(" + _ + ", " + p + He), y.style[rt] = b || "translate(0, 0)";
}, Pg = function(t, e) {
  var s = e || this, r = s.xPercent, n = s.yPercent, o = s.x, a = s.y, h = s.rotation, l = s.skewX, c = s.skewY, u = s.scaleX, f = s.scaleY, d = s.target, _ = s.xOrigin, p = s.yOrigin, m = s.xOffset, g = s.yOffset, y = s.forceCSS, x = parseFloat(o), b = parseFloat(a), A, w, v, T, S;
  h = parseFloat(h), l = parseFloat(l), c = parseFloat(c), c && (c = parseFloat(c), l += c, h += c), h || l ? (h *= As, l *= As, A = Math.cos(h) * u, w = Math.sin(h) * u, v = Math.sin(h - l) * -f, T = Math.cos(h - l) * f, l && (c *= As, S = Math.tan(l - c), S = Math.sqrt(1 + S * S), v *= S, T *= S, c && (S = Math.tan(c), S = Math.sqrt(1 + S * S), A *= S, w *= S)), A = ht(A), w = ht(w), v = ht(v), T = ht(T)) : (A = u, T = f, w = v = 0), (x && !~(o + "").indexOf("px") || b && !~(a + "").indexOf("px")) && (x = De(d, "x", o, "px"), b = De(d, "y", a, "px")), (_ || p || m || g) && (x = ht(x + _ - (_ * A + p * v) + m), b = ht(b + p - (_ * w + p * T) + g)), (r || n) && (S = d.getBBox(), x = ht(x + r / 100 * S.width), b = ht(b + n / 100 * S.height)), S = "matrix(" + A + "," + w + "," + v + "," + T + "," + x + "," + b + ")", d.setAttribute("transform", S), y && (d.style[rt] = S);
}, Mg = function(t, e, s, r, n) {
  var o = 360, a = bt(n), h = parseFloat(n) * (a && ~n.indexOf("rad") ? Ke : 1), l = h - r, c = r + l + "deg", u, f;
  return a && (u = n.split("_")[1], u === "short" && (l %= o, l !== l % (o / 2) && (l += l < 0 ? o : -o)), u === "cw" && l < 0 ? l = (l + o * sh) % o - ~~(l / o) * o : u === "ccw" && l > 0 && (l = (l - o * sh) % o - ~~(l / o) * o)), t._pt = f = new Lt(t._pt, e, s, r, l, ug), f.e = c, f.u = "deg", t._props.push(s), f;
}, lh = function(t, e) {
  for (var s in e)
    t[s] = e[s];
  return t;
}, kg = function(t, e, s) {
  var r = lh({}, s._gsap), n = "perspective,force3D,transformOrigin,svgOrigin", o = s.style, a, h, l, c, u, f, d, _;
  r.svg ? (l = s.getAttribute("transform"), s.setAttribute("transform", ""), o[rt] = e, a = xi(s, 1), os(s, rt), s.setAttribute("transform", l)) : (l = getComputedStyle(s)[rt], o[rt] = e, a = xi(s, 1), o[rt] = l);
  for (h in Pe)
    l = r[h], c = a[h], l !== c && n.indexOf(h) < 0 && (d = St(l), _ = St(c), u = d !== _ ? De(s, h, l, _) : parseFloat(l), f = parseFloat(c), t._pt = new Lt(t._pt, a, h, u, f - u, Wn), t._pt.u = _ || 0, t._props.push(h));
  lh(a, r);
};
Ot("padding,margin,Width,Radius", function(i, t) {
  var e = "Top", s = "Right", r = "Bottom", n = "Left", o = (t < 3 ? [e, s, r, n] : [e + n, e + s, r + s, r + n]).map(function(a) {
    return t < 2 ? i + a : "border" + a + i;
  });
  or[t > 1 ? "border" + i : i] = function(a, h, l, c, u) {
    var f, d;
    if (arguments.length < 4)
      return f = o.map(function(_) {
        return we(a, _, l);
      }), d = f.join(" "), d.split(f[0]).length === 5 ? f[0] : d;
    f = (c + "").split(" "), d = {}, o.forEach(function(_, p) {
      return d[_] = f[p] = f[p] || f[(p - 1) / 2 | 0];
    }), a.init(h, d, u);
  };
});
var eu = {
  name: "css",
  register: Nn,
  targetTest: function(t) {
    return t.style && t.nodeType;
  },
  init: function(t, e, s, r, n) {
    var o = this._props, a = t.style, h = s.vars.startAt, l, c, u, f, d, _, p, m, g, y, x, b, A, w, v, T;
    To || Nn(), this.styles = this.styles || jc(t), T = this.styles.props, this.tween = s;
    for (p in e)
      if (p !== "autoRound" && (c = e[p], !(Ht[p] && Dc(p, e, s, r, t, n)))) {
        if (d = typeof c, _ = or[p], d === "function" && (c = c.call(s, r, t, n), d = typeof c), d === "string" && ~c.indexOf("random(") && (c = _i(c)), _)
          _(this, t, p, c, s) && (v = 1);
        else if (p.substr(0, 2) === "--")
          l = (getComputedStyle(t).getPropertyValue(p) + "").trim(), c += "", Oe.lastIndex = 0, Oe.test(l) || (m = St(l), g = St(c)), g ? m !== g && (l = De(t, p, l, g) + g) : m && (c += m), this.add(a, "setProperty", l, c, r, n, 0, 0, p), o.push(p), T.push(p, 0, a[p]);
        else if (d !== "undefined") {
          if (h && p in h ? (l = typeof h[p] == "function" ? h[p].call(s, r, t, n) : h[p], bt(l) && ~l.indexOf("random(") && (l = _i(l)), St(l + "") || l === "auto" || (l += Xt.units[p] || St(we(t, p)) || ""), (l + "").charAt(1) === "=" && (l = we(t, p))) : l = we(t, p), f = parseFloat(l), y = d === "string" && c.charAt(1) === "=" && c.substr(0, 2), y && (c = c.substr(2)), u = parseFloat(c), p in me && (p === "autoAlpha" && (f === 1 && we(t, "visibility") === "hidden" && u && (f = 0), T.push("visibility", 0, a.visibility), Re(this, a, "visibility", f ? "inherit" : "hidden", u ? "inherit" : "hidden", !u)), p !== "scale" && p !== "transform" && (p = me[p], ~p.indexOf(",") && (p = p.split(",")[0]))), x = p in Pe, x) {
            if (this.styles.save(p), d === "string" && c.substring(0, 6) === "var(--" && (c = se(t, c.substring(4, c.indexOf(")"))), u = parseFloat(c)), b || (A = t._gsap, A.renderTransform && !e.parseTransform || xi(t, e.parseTransform), w = e.smoothOrigin !== !1 && A.smooth, b = this._pt = new Lt(this._pt, a, rt, 0, 1, A.renderTransform, A, 0, -1), b.dep = 1), p === "scale")
              this._pt = new Lt(this._pt, A, "scaleY", A.scaleY, (y ? ws(A.scaleY, y + u) : u) - A.scaleY || 0, Wn), this._pt.u = 0, o.push("scaleY", p), p += "X";
            else if (p === "transformOrigin") {
              T.push(Dt, 0, a[Dt]), c = Sg(c), A.svg ? Hn(t, c, 0, w, 0, this) : (g = parseFloat(c.split(" ")[2]) || 0, g !== A.zOrigin && Re(this, A, "zOrigin", A.zOrigin, g), Re(this, a, p, ar(l), ar(c)));
              continue;
            } else if (p === "svgOrigin") {
              Hn(t, c, 1, w, 0, this);
              continue;
            } else if (p in Qc) {
              Mg(this, A, p, f, y ? ws(f, y + c) : c);
              continue;
            } else if (p === "smoothOrigin") {
              Re(this, A, "smooth", A.smooth, c);
              continue;
            } else if (p === "force3D") {
              A[p] = c;
              continue;
            } else if (p === "transform") {
              kg(this, c, t);
              continue;
            }
          } else p in a || (p = Bs(p) || p);
          if (x || (u || u === 0) && (f || f === 0) && !cg.test(c) && p in a)
            m = (l + "").substr((f + "").length), u || (u = 0), g = St(c) || (p in Xt.units ? Xt.units[p] : m), m !== g && (f = De(t, p, l, g)), this._pt = new Lt(this._pt, x ? A : a, p, f, (y ? ws(f, y + u) : u) - f, !x && (g === "px" || p === "zIndex") && e.autoRound !== !1 ? fg : Wn), this._pt.u = g || 0, m !== g && g !== "%" && (this._pt.b = l, this._pt.r = dg);
          else if (p in a)
            Ag.call(this, t, p, l, y ? y + c : c);
          else if (p in t)
            this.add(t, p, l || t[p], y ? y + c : c, r, n);
          else if (p !== "parseTransform") {
            _o(p, c);
            continue;
          }
          x || (p in a ? T.push(p, 0, a[p]) : typeof t[p] == "function" ? T.push(p, 2, t[p]()) : T.push(p, 1, l || t[p])), o.push(p);
        }
      }
    v && Nc(this);
  },
  render: function(t, e) {
    if (e.tween._time || !Co())
      for (var s = e._pt; s; )
        s.r(t, s.d), s = s._next;
    else
      e.styles.revert();
  },
  get: we,
  aliases: me,
  getSetter: function(t, e, s) {
    var r = me[e];
    return r && r.indexOf(",") < 0 && (e = r), e in Pe && e !== Dt && (t._gsap.x || we(t, "x")) ? s && eh === s ? e === "scale" ? gg : mg : (eh = s || {}) && (e === "scale" ? yg : xg) : t.style && !uo(t.style[e]) ? pg : ~e.indexOf("-") ? _g : Ao(t, e);
  },
  core: {
    _removeProperty: os,
    _getMatrix: Mo
  }
};
zt.utils.checkPrefix = Bs;
zt.core.getStyleSaver = jc;
(function(i, t, e, s) {
  var r = Ot(i + "," + t + "," + e, function(n) {
    Pe[n] = 1;
  });
  Ot(t, function(n) {
    Xt.units[n] = "deg", Qc[n] = 1;
  }), me[r[13]] = i + "," + t, Ot(s, function(n) {
    var o = n.split(":");
    me[o[1]] = r[o[0]];
  });
})("x,y,z,scale,scaleX,scaleY,xPercent,yPercent", "rotation,rotationX,rotationY,skewX,skewY", "transform,transformOrigin,svgOrigin,force3D,smoothOrigin,transformPerspective", "0:translateX,1:translateY,2:translateZ,8:rotate,8:rotationZ,8:rotateZ,9:rotateX,10:rotateY");
Ot("x,y,z,top,right,bottom,left,width,height,fontSize,padding,margin,perspective", function(i) {
  Xt.units[i] = "px";
});
zt.registerPlugin(eu);
var xt = zt.registerPlugin(eu) || zt;
xt.core.Tween;
function Eg(i, t, e = !0) {
  const s = Math.random() * (t - i) + i;
  return e ? Math.floor(s) : s;
}
function on(i, t = Math.random) {
  return i[Math.floor(t() * i.length)];
}
const Ig = 428, hr = {
  content: {
    width: Ig
  },
  /** Tile scale for the background elements found in each screen. */
  backgroundTileScale: 2
}, Rg = ["yellow", "green", "red", "blue"], Bg = ["bomb", "super", "timer"], Fg = 13, Og = hr.content.width / Fg, Lg = {
  yellow: 16763458,
  green: 5832494,
  red: 16736095,
  blue: 6583295
}, oe = {
  /** All available regular bubble types. */
  bubbleTypes: Rg,
  /** All available special bubble types. */
  specialBubbleTypes: Bg,
  /** Map of regular bubble types to colors. */
  bubbleTypeToColor: Lg,
  /** The size of each bubble. */
  bubbleSize: Og
};
function Dg(i) {
  switch (i) {
    case "all":
      return on([...oe.specialBubbleTypes, ...oe.bubbleTypes]);
    case "special":
      return on(oe.specialBubbleTypes);
    default:
      return on(oe.bubbleTypes);
  }
}
class ko {
  /**
   * @param type - The type of the bubble.
   */
  constructor(t, e = !1) {
    this.reducedMotion = e, this._sprite = t ? wt.from(`bubble-${t}`) : new wt(O.WHITE), this._sprite.anchor.set(0.5), this._sprite.width = oe.bubbleSize, this._sprite.height = oe.bubbleSize, this._shadow = wt.from("bubble-shadow"), this._shadow.anchor.set(0.5), this._shadow.tint = 16777215, this._shadow.visible = !!t, this._shadow.width = this._sprite.width * 1.1, this._shadow.height = this._sprite.height * 1.1, this._shadow.y = (this._shadow.height - this._sprite.height) * 1.5, this._sprite.visible = !!t, this._shadow.visible = !!t, this._shine = wt.from("bubble-shine"), this._shine.anchor.set(0.5), this._shine.width = this._sprite.width, this._shine.height = this._sprite.height, this._shine.alpha = 0, this._shine.visible = !1, this.view.addChild(this._shadow, this._sprite, this._shine);
    const s = 0.1;
    this._shimmerTimeline = xt.timeline({ paused: !0 }).set(this._shine, { rotation: 0, alpha: 0 }).to(this._shine, {
      rotation: Math.PI,
      ease: "power3.out",
      duration: s
    }).to(
      this._shine,
      {
        alpha: 1,
        yoyo: !0,
        repeat: 1,
        onComplete: () => {
          this._shine.visible = !1;
        },
        duration: s * 0.6
      },
      "<"
    ), t && (this.type = t);
  }
  /** The Container instance which contains all the visual elements for this class. */
  view = new _t();
  /** The sprite for the shadow of the bubble. */
  _shadow;
  /** The sprite for the bubble itself. */
  _sprite;
  /** The sprite for the shine effect. */
  _shine;
  /** The type of the bubble. */
  _type;
  /** The timeline for the shimmer animation. */
  _shimmerTimeline;
  /**
   * Gets the type of the bubble.
   * @returns - The type of the bubble.
   */
  get type() {
    return this._type;
  }
  /**
   * Setter for the type of the bubble.
   * It updates the texture, tint, and visibility of the sprite and shadow based on the new type.
   * @param value - The type of the bubble (or "glow").
   */
  set type(t) {
    this._type = t, this._sprite.texture = O.from(`bubble-${this._type}`), this._sprite.width = oe.bubbleSize, this._sprite.height = oe.bubbleSize, this._shadow.tint = oe.bubbleTypeToColor[t] ?? 6316128, this._sprite.visible = !0, this._shadow.visible = t !== "glow";
  }
  /** This function starts the shimmer effect. */
  shimmer() {
    return this.reducedMotion || this.view.destroyed ? this._shimmerTimeline : (this._shine.rotation = 0, this._shine.alpha = 0, this._shine.visible = !0, this._shimmerTimeline.play(0));
  }
  /** Release only this source view's animation, including a cancelled shimmer. */
  cancel() {
    this._shimmerTimeline.pause(0), this._shine.visible = !1;
  }
  destroy() {
    this._shimmerTimeline.kill(), this.view.destroy({ children: !0 });
  }
}
class su {
  constructor(t = !1) {
    this.reducedMotion = t, this._build(), this._bubbleView = new ko(void 0, t), this._bubbleView.view.scale.set(0), this.view.addChild(this._bubbleView.view);
  }
  /** The Container instance which contains all the visual elements for this class. */
  view = new _t();
  /** The view of the current bubble in the cannon. */
  _bubbleView;
  /** Define the default scale of the bubble, to keep constant values in one place */
  _defaultBubbleScale = 2.5;
  /** Holds the references to the various cannon parts as Sprite objects. */
  _parts = {};
  /** The type of the current bubble in the cannon. */
  _type;
  /** The rotation angle of the cannon. */
  _rotation = 0;
  /**
   * Getter for the rotation angle of the cannon.
   */
  get rotation() {
    return this._rotation;
  }
  /**
   * Setter for the rotation angle of the cannon.
   * @param value - The rotation of the cannon.
   */
  set rotation(t) {
    this._rotation = t, this._parts["cannon-barrel"].rotation = this._parts["cannon-arrow"].rotation = t;
  }
  /**
   * Setter for the type of the current bubble in the cannon.
   * @param value - The type of the bubble (or "empty" if you want no bubble).
   */
  set type(t) {
    if (this._type !== t) {
      if (xt.killTweensOf(this._bubbleView.view.scale), this._bubbleView.view.scale.set(0), this._type = t, t === "empty") {
        this._parts["cannon-arrow"].tint = this._parts["cannon-main"].tint = 16777215;
        return;
      }
      if (this._parts["cannon-arrow"].tint = this._parts["cannon-main"].tint = oe.bubbleTypeToColor[t], this._bubbleView.type = t, this.reducedMotion) {
        this._bubbleView.view.scale.set(this._defaultBubbleScale);
        return;
      }
      xt.to(this._bubbleView.view.scale, {
        x: this._defaultBubbleScale,
        y: this._defaultBubbleScale,
        duration: 0.4,
        ease: "back.out"
      });
    }
  }
  /**
   * Getter for the type of the current bubble in the cannon
   */
  get type() {
    return this._type;
  }
  cancel() {
    xt.killTweensOf(this._bubbleView.view.scale), this._bubbleView.cancel(), this._bubbleView.view.scale.set(this._type === "empty" ? 0 : this._defaultBubbleScale);
  }
  destroy() {
    this.cancel(), this._bubbleView.destroy(), this.view.destroy({ children: !0 });
  }
  /**
   * Helper function to build the cannon
   */
  _build() {
    ((...e) => {
      e.forEach((s) => {
        const r = wt.from(s);
        r.anchor.set(0.5), this._parts[s] = r, this.view.addChild(r);
      });
    })("cannon-barrel", "cannon-main", "cannon-arrow", "cannon-top");
  }
}
class zg {
  constructor(t = !1) {
    this.reducedMotion = t;
    const e = new _t();
    e.scale.set(0.9), this.view.addChild(e), this._base = wt.from("bubble-reserve-base"), this._base.anchor.set(0.5), e.addChild(this._base);
    const s = new _t();
    s.scale = 0.85, s.y -= 2, e.addChild(s);
    const r = wt.from("bubble-reserve-ring");
    r.anchor.set(0.5), s.addChild(r), this._bubbleView = new ko(void 0, t), this._bubbleView.view.scale.set(0), s.addChild(this._bubbleView.view);
  }
  /** The Container instance which contains all the visual elements for this class. */
  view = new _t();
  /** An instance of the BubbleView class, representing the next bubble that will be shot from the cannon. */
  _bubbleView;
  /** Define the default scale of the bubble, to keep constant values in one place */
  _defaultBubbleScale = 2;
  /** The type of the bubble. */
  _type;
  /** The visual base of the reserve, which contains the bubble view */
  _base;
  /**
   * Gets the type of the bubble.
   * @returns - The type of the bubble.
   */
  get type() {
    return this._type;
  }
  /**
   * Setter for the type of the bubble.
   * It updates the texture, tint, and visibility of the sprite and shadow based on the new type.
   * @param value - The type of the bubble (or "empty" if you want no bubble).
   */
  set type(t) {
    if (this._type !== t) {
      if (xt.killTweensOf(this._bubbleView.view.scale), this._bubbleView.view.scale.set(0), this._type = t, t === "empty") {
        this._base.tint = 16777215;
        return;
      }
      if (this._bubbleView.type = t, this._base.tint = oe.bubbleTypeToColor[t], this.reducedMotion) {
        this._bubbleView.view.scale.set(this._defaultBubbleScale);
        return;
      }
      xt.to(this._bubbleView.view.scale, {
        x: this._defaultBubbleScale,
        y: this._defaultBubbleScale,
        duration: 0.4,
        ease: "back.out"
      });
    }
  }
  cancel() {
    xt.killTweensOf(this._bubbleView.view.scale), this._bubbleView.cancel(), this._bubbleView.view.scale.set(this._type === "empty" ? 0 : this._defaultBubbleScale);
  }
  destroy() {
    this.cancel(), this._bubbleView.destroy(), this.view.destroy({ children: !0 });
  }
}
class Gg {
  /* The container instance that is the root of all visuals in this class */
  view = new _t();
  /**
   * @param header The header text to be displayed above the logo
   */
  constructor(t) {
    const e = wt.from("pixi-logo");
    if (e.anchor.set(0.5), this.view.addChild(e), t) {
      const s = new fm({
        text: t,
        style: {
          fontSize: 20,
          align: "center"
        }
      });
      s.anchor.set(0.5), s.y = -(e.height * 0.5) - 15, this.view.addChild(s);
    }
  }
}
const Ug = {
  pixiLogoHeader: "Made with",
  gameTitle: "BUBBO",
  gameSubtitle: "SPACE MACHINE",
  titlePlay: "SHOOT BUBBLES!",
  forkGithub: `Fork me
on Github`,
  helperMobile: `Hold to aim
Release to shoot!`,
  helperDesktop: `Move mouse to aim
Left click to shoot!`,
  paused: "GAME PAUSED",
  score: "CURRENT SCORE",
  sound: "Sound",
  resume: "Resume",
  quit: "Quit",
  resultsPlay: "BUB AGAIN",
  resultsTitle: "YOUR SCORE!",
  resultsBreakdownTitle: "BUB BREAKDOWN",
  resultsBreakdownPopped: "Bubbles popped",
  resultsBreakdownPowerups: "Powerups used",
  resultsBreakdownCombo: "Best combo",
  resultsScoreTitle: "FINAL SCORE",
  resultsHighscoreTitle: "HIGHSCORE"
};
class Wg {
  /**
   * Property that stores the i18n dictionary.
   */
  dict = Ug;
  /**
   * Method that returns the translated string for a given key and parameters.
   * @param k - The key of the i18n string to be translated.
   * @param params - The parameters to replace placeholders in the i18n string.
   * @returns The translated string.
   */
  t(t, e) {
    let s = this.dict[t];
    if (e) {
      if (typeof e.variation == "number") {
        const r = /\[(.*?)\]/.exec(s);
        if (r) {
          const o = r[1].split("|")[e.variation];
          s = s.replace(r[0], o);
        }
      }
      for (const r in e) {
        const n = new RegExp(`{${r}}`, "g");
        s = s.replace(n, String(e[r]));
      }
    }
    return s;
  }
}
const Vg = new Wg();
function Ng(i, t, e) {
  return (1 - e) * i + e * t;
}
class Hg extends _t {
  constructor(t = !1) {
    super(), this.reducedMotion = t, this._background = new Kl({
      texture: O.from("background-tile"),
      width: 64,
      height: 64,
      tileScale: {
        x: hr.backgroundTileScale,
        y: hr.backgroundTileScale
      }
    }), this.addChild(this._background), this._spinner = wt.from("loading-circle"), this._spinner.anchor.set(0.5), this.addChild(this._spinner), this._cannon = new su(t), this._cannon.view.scale.set(0.5), this._cannon.type = Dg(), this.addChild(this._cannon.view), this._pixiLogo = new Gg(Vg.t("pixiLogoHeader")), this._pixiLogo.view.scale.set(0.75), this._bottomContainer.addChild(this._pixiLogo.view), this.addChild(this._bottomContainer);
  }
  /** A unique identifier for the screen */
  static SCREEN_ID = "loader";
  /** An array of bundle IDs for dynamic asset loading. */
  static assetBundles = ["preload"];
  _background;
  _spinner;
  _cannon;
  _pixiLogo;
  /** An added container to animate the pixi logo off screen. */
  _bottomContainer = new _t();
  /** An rotational offset that gets randomised. */
  _targetOffset = 0;
  /** A variable used to store the current time state of animation */
  _tick = 0;
  /** Called when the screen is being shown. */
  async show() {
    xt.killTweensOf(this), this.alpha = 0, this._bottomContainer.y = 0, await xt.to(this, { alpha: 1, duration: 0.2, ease: "linear" });
  }
  /** Called when the screen is being hidden. */
  async hide() {
    xt.killTweensOf(this), await xt.to(this._bottomContainer, {
      y: 100,
      duration: 0.25
    }), await xt.to(this, { alpha: 0, delay: 0.1, duration: 0.2, ease: "linear" });
  }
  /**
   * Called every frame
   * @param time - Ticker object with time related data.
   */
  update(t) {
    if (this.reducedMotion) return;
    const e = t.deltaTime;
    this._spinner.rotation -= e / 60, this._cannon.rotation = Ng(this._cannon.rotation, this._spinner.rotation - this._targetOffset, 0.1), this._tick <= 0 ? (this._targetOffset = Eg(Math.PI * 0.2, Math.PI * 0.5), this._tick = 1) : this._tick -= e / 60;
  }
  /**
   * Gets called every time the screen resizes.
   * @param w - width of the screen.
   * @param h - height of the screen.
   */
  resize(t, e) {
    this._background.width = t, this._background.height = e, this._spinner.x = this._cannon.view.x = t * 0.5, this._spinner.y = this._cannon.view.y = e * 0.5, this._pixiLogo.view.x = t * 0.5, this._pixiLogo.view.y = e - 55;
  }
  destroy(t) {
    xt.killTweensOf(this), xt.killTweensOf(this._bottomContainer), this._cannon.destroy(), super.destroy(t);
  }
}
class $g {
  /* The container instance that is the root of all visuals in this class. */
  view = new _t();
  /** The visual line. */
  _line;
  /** The glowing effect of the line. */
  _glow;
  /** The alpha target for glow effect */
  _targetAlpha = 1;
  /** The direction in which the alpha value should change. */
  _alphaDirection = 1;
  /** The speed of the alpha change. */
  _alphaSpeed = 0.2;
  /** The minimum value the alpha can reach. */
  _minAlpha = 0.2;
  /** The maximum value the alpha can reach. */
  _maxAlpha = 0.5;
  /** The alpha value of the pulse effect. */
  _pulseAlpha = 1;
  /** Whether the line is currently pulsing. */
  _isPulsing = !1;
  constructor() {
    this._line = new _m({ texture: O.from("laser-line") }), this._line.height -= 12, this._line.pivot.y = this._line.height * 0.5 - 6, this._line.width = hr.content.width, this._glow = wt.from("laser-line-glow"), this._glow.anchor.set(0.5), this._glow.x = this._line.width * 0.5, this.view.addChild(this._glow, this._line), this._glow.alpha = 0.25;
  }
  /**
   * Called every frame.
   * @param delta - The time elapsed since the last update.
   */
  update(t) {
    this._isPulsing || (this._targetAlpha += t / 60 * (this._alphaDirection * this._alphaSpeed), this._targetAlpha <= this._minAlpha ? (this._targetAlpha = this._minAlpha, this._alphaDirection = 1) : this._targetAlpha >= this._maxAlpha && (this._targetAlpha = this._maxAlpha, this._alphaDirection = -1), this._glow.alpha = this._targetAlpha);
  }
  /**
   * Animate a pulsing effect
   */
  pulse() {
    this._isPulsing = !0, this._glow.alpha = this._pulseAlpha, xt.killTweensOf(this._glow), xt.to(this._glow, {
      alpha: this._targetAlpha,
      delay: 0.2,
      onComplete: () => {
        this._isPulsing = !1;
      }
    });
  }
  cancel() {
    xt.killTweensOf(this._glow), this._isPulsing = !1, this._glow.alpha = this._targetAlpha;
  }
  destroy() {
    this.cancel(), this.view.destroy({ children: !0 });
  }
}
let iu;
function Yg(i) {
  return iu = i, i;
}
function bi() {
  return iu;
}
class $n {
  /**
   * Dezippering is removed in the future Web Audio API, instead
   * we use the `setValueAtTime` method, however, this is not available
   * in all environments (e.g., Android webview), so we fallback to the `value` setter.
   * @param param - AudioNode parameter object
   * @param value - Value to set
   * @return The value set
   */
  static setParamValue(t, e) {
    if (t.setValueAtTime) {
      const s = bi().context;
      t.setValueAtTime(e, s.audioContext.currentTime);
    } else
      t.value = e;
    return e;
  }
}
class Xg extends Pt {
  constructor() {
    super(...arguments), this.speed = 1, this.muted = !1, this.volume = 1, this.paused = !1;
  }
  /** Internal trigger when volume, mute or speed changes */
  refresh() {
    this.emit("refresh");
  }
  /** Internal trigger paused changes */
  refreshPaused() {
    this.emit("refreshPaused");
  }
  /**
   * HTML Audio does not support filters, this is non-functional API.
   */
  get filters() {
    return console.warn("HTML Audio does not support filters"), null;
  }
  set filters(t) {
    console.warn("HTML Audio does not support filters");
  }
  /**
   * HTML Audio does not support `audioContext`
   * @readonly
   * @type {AudioContext}
   */
  get audioContext() {
    return console.warn("HTML Audio does not support audioContext"), null;
  }
  /**
   * Toggles the muted state.
   * @return The current muted state.
   */
  toggleMute() {
    return this.muted = !this.muted, this.refresh(), this.muted;
  }
  /**
   * Toggles the paused state.
   * @return The current paused state.
   */
  togglePause() {
    return this.paused = !this.paused, this.refreshPaused(), this.paused;
  }
  /** Destroy and don't use after this */
  destroy() {
    this.removeAllListeners();
  }
}
let jg = 0;
const Yn = class extends Pt {
  /** @param parent - Parent element */
  constructor(i) {
    super(), this.id = jg++, this.init(i);
  }
  /**
   * Set a property by name, this makes it easy to chain values
   * @param name - Name of the property to set
   * @param value - Value to set property to
   */
  set(i, t) {
    if (this[i] === void 0)
      throw new Error(`Property with name ${i} does not exist.`);
    switch (i) {
      case "speed":
        this.speed = t;
        break;
      case "volume":
        this.volume = t;
        break;
      case "paused":
        this.paused = t;
        break;
      case "loop":
        this.loop = t;
        break;
      case "muted":
        this.muted = t;
        break;
    }
    return this;
  }
  /** The current playback progress from 0 to 1. */
  get progress() {
    const { currentTime: i } = this._source;
    return i / this._duration;
  }
  /** Pauses the sound. */
  get paused() {
    return this._paused;
  }
  set paused(i) {
    this._paused = i, this.refreshPaused();
  }
  /**
   * Reference: http://stackoverflow.com/a/40370077
   * @private
   */
  _onPlay() {
    this._playing = !0;
  }
  /**
   * Reference: http://stackoverflow.com/a/40370077
   * @private
   */
  _onPause() {
    this._playing = !1;
  }
  /**
   * Initialize the instance.
   * @param {htmlaudio.HTMLAudioMedia} media - Same as constructor
   */
  init(i) {
    this._playing = !1, this._duration = i.source.duration;
    const t = this._source = i.source.cloneNode(!1);
    t.src = i.parent.url, t.onplay = this._onPlay.bind(this), t.onpause = this._onPause.bind(this), i.context.on("refresh", this.refresh, this), i.context.on("refreshPaused", this.refreshPaused, this), this._media = i;
  }
  /**
   * Stop the sound playing
   * @private
   */
  _internalStop() {
    this._source && this._playing && (this._source.onended = null, this._source.pause());
  }
  /** Stop the sound playing */
  stop() {
    this._internalStop(), this._source && this.emit("stop");
  }
  /** Set the instance speed from 0 to 1 */
  get speed() {
    return this._speed;
  }
  set speed(i) {
    this._speed = i, this.refresh();
  }
  /** Get the set the volume for this instance from 0 to 1 */
  get volume() {
    return this._volume;
  }
  set volume(i) {
    this._volume = i, this.refresh();
  }
  /** If the sound instance should loop playback */
  get loop() {
    return this._loop;
  }
  set loop(i) {
    this._loop = i, this.refresh();
  }
  /** `true` if the sound is muted */
  get muted() {
    return this._muted;
  }
  set muted(i) {
    this._muted = i, this.refresh();
  }
  /**
   * HTML Audio does not support filters, this is non-functional API.
   */
  get filters() {
    return console.warn("HTML Audio does not support filters"), null;
  }
  set filters(i) {
    console.warn("HTML Audio does not support filters");
  }
  /** Call whenever the loop, speed or volume changes */
  refresh() {
    const i = this._media.context, t = this._media.parent;
    this._source.loop = this._loop || t.loop;
    const e = i.volume * (i.muted ? 0 : 1), s = t.volume * (t.muted ? 0 : 1), r = this._volume * (this._muted ? 0 : 1);
    this._source.volume = r * e * s, this._source.playbackRate = this._speed * i.speed * t.speed;
  }
  /** Handle changes in paused state, either globally or sound or instance */
  refreshPaused() {
    const i = this._media.context, t = this._media.parent, e = this._paused || t.paused || i.paused;
    e !== this._pausedReal && (this._pausedReal = e, e ? (this._internalStop(), this.emit("paused")) : (this.emit("resumed"), this.play({
      start: this._source.currentTime,
      end: this._end,
      volume: this._volume,
      speed: this._speed,
      loop: this._loop
    })), this.emit("pause", e));
  }
  /** Start playing the sound/ */
  play(i) {
    const { start: t, end: e, speed: s, loop: r, volume: n, muted: o } = i;
    e && console.assert(e > t, "End time is before start time"), this._speed = s, this._volume = n, this._loop = !!r, this._muted = o, this.refresh(), this.loop && e !== null && (console.warn('Looping not support when specifying an "end" time'), this.loop = !1), this._start = t, this._end = e || this._duration, this._start = Math.max(0, this._start - Yn.PADDING), this._end = Math.min(this._end + Yn.PADDING, this._duration), this._source.onloadedmetadata = () => {
      this._source && (this._source.currentTime = t, this._source.onloadedmetadata = null, this.emit("progress", t / this._duration, this._duration), ve.shared.add(this._onUpdate, this));
    }, this._source.onended = this._onComplete.bind(this), this._source.play(), this.emit("start");
  }
  /**
   * Handle time update on sound.
   * @private
   */
  _onUpdate() {
    this.emit("progress", this.progress, this._duration), this._source.currentTime >= this._end && !this._source.loop && this._onComplete();
  }
  /**
   * Callback when completed.
   * @private
   */
  _onComplete() {
    ve.shared.remove(this._onUpdate, this), this._internalStop(), this.emit("progress", 1, this._duration), this.emit("end", this);
  }
  /** Don't use after this. */
  destroy() {
    ve.shared.remove(this._onUpdate, this), this.removeAllListeners();
    const i = this._source;
    i && (i.onended = null, i.onplay = null, i.onpause = null, this._internalStop()), this._source = null, this._speed = 1, this._volume = 1, this._loop = !1, this._end = null, this._start = 0, this._duration = 0, this._playing = !1, this._pausedReal = !1, this._paused = !1, this._muted = !1, this._media && (this._media.context.off("refresh", this.refresh, this), this._media.context.off("refreshPaused", this.refreshPaused, this), this._media = null);
  }
  /**
   * To string method for instance.
   * @return The string representation of instance.
   */
  toString() {
    return `[HTMLAudioInstance id=${this.id}]`;
  }
};
let ru = Yn;
ru.PADDING = 0.1;
class qg extends Pt {
  init(t) {
    this.parent = t, this._source = t.options.source || new Audio(), t.url && (this._source.src = t.url);
  }
  // Implement create
  create() {
    return new ru(this);
  }
  /**
   * If the audio media is playable (ready).
   * @readonly
   */
  get isPlayable() {
    return !!this._source && this._source.readyState === 4;
  }
  /**
   * THe duration of the media in seconds.
   * @readonly
   */
  get duration() {
    return this._source.duration;
  }
  /**
   * Reference to the context.
   * @readonly
   */
  get context() {
    return this.parent.context;
  }
  /** The collection of filters, does not apply to HTML Audio. */
  get filters() {
    return null;
  }
  set filters(t) {
    console.warn("HTML Audio does not support filters");
  }
  // Override the destroy
  destroy() {
    this.removeAllListeners(), this.parent = null, this._source && (this._source.src = "", this._source.load(), this._source = null);
  }
  /**
   * Get the audio source element.
   * @type {HTMLAudioElement}
   * @readonly
   */
  get source() {
    return this._source;
  }
  // Implement the method to being preloading
  load(t) {
    const e = this._source, s = this.parent;
    if (e.readyState === 4) {
      s.isLoaded = !0;
      const h = s.autoPlayStart();
      t && setTimeout(() => {
        t(null, s, h);
      }, 0);
      return;
    }
    if (!s.url) {
      t(new Error("sound.url or sound.source must be set"));
      return;
    }
    e.src = s.url;
    const r = () => {
      a(), s.isLoaded = !0;
      const h = s.autoPlayStart();
      t && t(null, s, h);
    }, n = () => {
      a(), t && t(new Error("Sound loading has been aborted"));
    }, o = () => {
      a();
      const h = `Failed to load audio element (code: ${e.error.code})`;
      t ? t(new Error(h)) : console.error(h);
    }, a = () => {
      e.removeEventListener("canplaythrough", r), e.removeEventListener("load", r), e.removeEventListener("abort", n), e.removeEventListener("error", o);
    };
    e.addEventListener("canplaythrough", r, !1), e.addEventListener("load", r, !1), e.addEventListener("abort", n, !1), e.addEventListener("error", o, !1), e.load();
  }
}
class Kg {
  /**
   * @param parent - The parent sound
   * @param options - Data associated with object.
   */
  constructor(t, e) {
    this.parent = t, Object.assign(this, e), this.duration = this.end - this.start, console.assert(this.duration > 0, "End time must be after start time");
  }
  /**
   * Play the sound sprite.
   * @param {Function} [complete] - Function call when complete
   * @return Sound instance being played.
   */
  play(t) {
    return this.parent.play({
      complete: t,
      speed: this.speed || this.parent.speed,
      end: this.end,
      start: this.start,
      loop: this.loop
    });
  }
  /** Destroy and don't use after this */
  destroy() {
    this.parent = null;
  }
}
const lr = [
  "ogg",
  "oga",
  "opus",
  "m4a",
  "mp3",
  "mpeg",
  "wav",
  "aiff",
  "wma",
  "mid",
  "caf"
], Zg = [
  "audio/mpeg",
  "audio/ogg"
], cr = {};
function Qg(i) {
  const t = {
    m4a: "audio/mp4",
    oga: "audio/ogg",
    opus: 'audio/ogg; codecs="opus"',
    caf: 'audio/x-caf; codecs="opus"'
  }, e = document.createElement("audio"), s = {}, r = /^no$/;
  lr.forEach((n) => {
    const o = e.canPlayType(`audio/${n}`).replace(r, ""), a = t[n] ? e.canPlayType(t[n]).replace(r, "") : "";
    s[n] = !!o || !!a;
  }), Object.assign(cr, s);
}
Qg();
let Jg = 0;
class ty extends Pt {
  constructor(t) {
    super(), this.id = Jg++, this._media = null, this._paused = !1, this._muted = !1, this._elapsed = 0, this.init(t);
  }
  /**
   * Set a property by name, this makes it easy to chain values
   * @param name - Name of the property to set.
   * @param value - Value to set property to.
   */
  set(t, e) {
    if (this[t] === void 0)
      throw new Error(`Property with name ${t} does not exist.`);
    switch (t) {
      case "speed":
        this.speed = e;
        break;
      case "volume":
        this.volume = e;
        break;
      case "muted":
        this.muted = e;
        break;
      case "loop":
        this.loop = e;
        break;
      case "paused":
        this.paused = e;
        break;
    }
    return this;
  }
  /** Stops the instance, don't use after this. */
  stop() {
    this._source && (this._internalStop(), this.emit("stop"));
  }
  /** Set the instance speed from 0 to 1 */
  get speed() {
    return this._speed;
  }
  set speed(t) {
    this._speed = t, this.refresh(), this._update(!0);
  }
  /** Get the set the volume for this instance from 0 to 1 */
  get volume() {
    return this._volume;
  }
  set volume(t) {
    this._volume = t, this.refresh();
  }
  /** `true` if the sound is muted */
  get muted() {
    return this._muted;
  }
  set muted(t) {
    this._muted = t, this.refresh();
  }
  /** If the sound instance should loop playback */
  get loop() {
    return this._loop;
  }
  set loop(t) {
    this._loop = t, this.refresh();
  }
  /** The collection of filters. */
  get filters() {
    return this._filters;
  }
  set filters(t) {
    this._filters && (this._filters?.filter((e) => e).forEach((e) => e.disconnect()), this._filters = null, this._source.connect(this._gain)), this._filters = t?.length ? t.slice(0) : null, this.refresh();
  }
  /** Refresh loop, volume and speed based on changes to parent */
  refresh() {
    if (!this._source)
      return;
    const t = this._media.context, e = this._media.parent;
    this._source.loop = this._loop || e.loop;
    const s = t.volume * (t.muted ? 0 : 1), r = e.volume * (e.muted ? 0 : 1), n = this._volume * (this._muted ? 0 : 1);
    $n.setParamValue(this._gain.gain, n * r * s), $n.setParamValue(this._source.playbackRate, this._speed * e.speed * t.speed), this.applyFilters();
  }
  /** Connect filters nodes to audio context */
  applyFilters() {
    if (this._filters?.length) {
      this._source.disconnect();
      let t = this._source;
      this._filters.forEach((e) => {
        t.connect(e.destination), t = e;
      }), t.connect(this._gain);
    }
  }
  /** Handle changes in paused state, either globally or sound or instance */
  refreshPaused() {
    const t = this._media.context, e = this._media.parent, s = this._paused || e.paused || t.paused;
    s !== this._pausedReal && (this._pausedReal = s, s ? (this._internalStop(), this.emit("paused")) : (this.emit("resumed"), this.play({
      start: this._elapsed % this._duration,
      end: this._end,
      speed: this._speed,
      loop: this._loop,
      volume: this._volume
    })), this.emit("pause", s));
  }
  /**
   * Plays the sound.
   * @param options - Play options.
   */
  play(t) {
    const { start: e, end: s, speed: r, loop: n, volume: o, muted: a, filters: h } = t;
    s && console.assert(s > e, "End time is before start time"), this._paused = !1;
    const { source: l, gain: c } = this._media.nodes.cloneBufferSource();
    this._source = l, this._gain = c, this._speed = r, this._volume = o, this._loop = !!n, this._muted = a, this._filters = h, this.refresh();
    const u = this._source.buffer.duration;
    this._duration = u, this._end = s, this._lastUpdate = this._now(), this._elapsed = e, this._source.onended = this._onComplete.bind(this), this._loop ? (this._source.loopEnd = s, this._source.loopStart = e, this._source.start(0, e)) : s ? this._source.start(0, e, s - e) : this._source.start(0, e), this.emit("start"), this._update(!0), this.enableTicker(!0);
  }
  /** Start the update progress. */
  enableTicker(t) {
    ve.shared.remove(this._updateListener, this), t && ve.shared.add(this._updateListener, this);
  }
  /** The current playback progress from 0 to 1. */
  get progress() {
    return this._progress;
  }
  /** Pauses the sound. */
  get paused() {
    return this._paused;
  }
  set paused(t) {
    this._paused = t, this.refreshPaused();
  }
  /** Don't use after this. */
  destroy() {
    this.removeAllListeners(), this._internalStop(), this._gain && (this._gain.disconnect(), this._gain = null), this._media && (this._media.context.events.off("refresh", this.refresh, this), this._media.context.events.off("refreshPaused", this.refreshPaused, this), this._media = null), this._filters?.forEach((t) => t.disconnect()), this._filters = null, this._end = null, this._speed = 1, this._volume = 1, this._loop = !1, this._elapsed = 0, this._duration = 0, this._paused = !1, this._muted = !1, this._pausedReal = !1;
  }
  /**
   * To string method for instance.
   * @return The string representation of instance.
   */
  toString() {
    return `[WebAudioInstance id=${this.id}]`;
  }
  /**
   * Get the current time in seconds.
   * @return Seconds since start of context
   */
  _now() {
    return this._media.context.audioContext.currentTime;
  }
  /** Callback for update listener */
  _updateListener() {
    this._update();
  }
  /** Internal update the progress. */
  _update(t = !1) {
    if (this._source) {
      const e = this._now(), s = e - this._lastUpdate;
      if (s > 0 || t) {
        const r = this._source.playbackRate.value;
        this._elapsed += s * r, this._lastUpdate = e;
        const n = this._duration;
        let o;
        if (this._source.loopStart) {
          const a = this._source.loopEnd - this._source.loopStart;
          o = (this._source.loopStart + this._elapsed % a) / n;
        } else
          o = this._elapsed % n / n;
        this._progress = o, this.emit("progress", this._progress, n);
      }
    }
  }
  /** Initializes the instance. */
  init(t) {
    this._media = t, t.context.events.on("refresh", this.refresh, this), t.context.events.on("refreshPaused", this.refreshPaused, this);
  }
  /** Stops the instance. */
  _internalStop() {
    if (this._source) {
      this.enableTicker(!1), this._source.onended = null, this._source.stop(0), this._source.disconnect();
      try {
        this._source.buffer = null;
      } catch (t) {
        console.warn("Failed to set AudioBufferSourceNode.buffer to null:", t);
      }
      this._source = null;
    }
  }
  /** Callback when completed. */
  _onComplete() {
    if (this._source) {
      this.enableTicker(!1), this._source.onended = null, this._source.disconnect();
      try {
        this._source.buffer = null;
      } catch (t) {
        console.warn("Failed to set AudioBufferSourceNode.buffer to null:", t);
      }
    }
    this._source = null, this._progress = 1, this.emit("progress", 1, this._duration), this.emit("end", this);
  }
}
class nu {
  /**
   * @param input - The source audio node
   * @param output - The output audio node
   */
  constructor(t, e) {
    this._output = e, this._input = t;
  }
  /** The destination output audio node */
  get destination() {
    return this._input;
  }
  /** The collection of filters. */
  get filters() {
    return this._filters;
  }
  set filters(t) {
    if (this._filters && (this._filters.forEach((e) => {
      e && e.disconnect();
    }), this._filters = null, this._input.connect(this._output)), t && t.length) {
      this._filters = t.slice(0), this._input.disconnect();
      let e = null;
      t.forEach((s) => {
        e === null ? this._input.connect(s.destination) : e.connect(s.destination), e = s;
      }), e.connect(this._output);
    }
  }
  /** Cleans up. */
  destroy() {
    this.filters = null, this._input = null, this._output = null;
  }
}
const ou = class extends nu {
  /**
   * @param context - The audio context.
   */
  constructor(i) {
    const t = i.audioContext, e = t.createBufferSource(), s = t.createGain(), r = t.createAnalyser();
    e.connect(r), r.connect(s), s.connect(i.destination), super(r, s), this.context = i, this.bufferSource = e, this.gain = s, this.analyser = r;
  }
  /**
   * Get the script processor node.
   * @readonly
   */
  get script() {
    return this._script || (this._script = this.context.audioContext.createScriptProcessor(ou.BUFFER_SIZE), this._script.connect(this.context.destination)), this._script;
  }
  /** Cleans up. */
  destroy() {
    super.destroy(), this.bufferSource.disconnect(), this._script && this._script.disconnect(), this.gain.disconnect(), this.analyser.disconnect(), this.bufferSource = null, this._script = null, this.gain = null, this.analyser = null, this.context = null;
  }
  /**
   * Clones the bufferSource. Used just before playing a sound.
   * @returns {SourceClone} The clone AudioBufferSourceNode.
   */
  cloneBufferSource() {
    const i = this.bufferSource, t = this.context.audioContext.createBufferSource();
    t.buffer = i.buffer, $n.setParamValue(t.playbackRate, i.playbackRate.value), t.loop = i.loop;
    const e = this.context.audioContext.createGain();
    return t.connect(e), e.connect(this.destination), { source: t, gain: e };
  }
  /**
   * Get buffer size of `ScriptProcessorNode`.
   * @readonly
   */
  get bufferSize() {
    return this.script.bufferSize;
  }
};
let au = ou;
au.BUFFER_SIZE = 0;
class ey {
  /**
   * Re-initialize without constructing.
   * @param parent - - Instance of parent Sound container
   */
  init(t) {
    this.parent = t, this._nodes = new au(this.context), this._source = this._nodes.bufferSource, this.source = t.options.source;
  }
  /** Destructor, safer to use `SoundLibrary.remove(alias)` to remove this sound. */
  destroy() {
    this.parent = null, this._nodes.destroy(), this._nodes = null;
    try {
      this._source.buffer = null;
    } catch (t) {
      console.warn("Failed to set AudioBufferSourceNode.buffer to null:", t);
    }
    this._source = null, this.source = null;
  }
  // Implement create
  create() {
    return new ty(this);
  }
  // Implement context
  get context() {
    return this.parent.context;
  }
  // Implement isPlayable
  get isPlayable() {
    return !!this._source && !!this._source.buffer;
  }
  // Implement filters
  get filters() {
    return this._nodes.filters;
  }
  set filters(t) {
    this._nodes.filters = t;
  }
  // Implements duration
  get duration() {
    return console.assert(this.isPlayable, "Sound not yet playable, no duration"), this._source.buffer.duration;
  }
  /** Gets and sets the buffer. */
  get buffer() {
    return this._source.buffer;
  }
  set buffer(t) {
    this._source.buffer = t;
  }
  /** Get the current chained nodes object */
  get nodes() {
    return this._nodes;
  }
  // Implements load
  load(t) {
    this.source ? this._decode(this.source, t) : this.parent.url ? this._loadUrl(t) : t ? t(new Error("sound.url or sound.source must be set")) : console.error("sound.url or sound.source must be set");
  }
  /** Loads a sound using XHMLHttpRequest object. */
  async _loadUrl(t) {
    const e = this.parent.url, s = await q.get().fetch(e);
    this._decode(await s.arrayBuffer(), t);
  }
  /**
   * Decodes the array buffer.
   * @param arrayBuffer - From load.
   * @param {Function} callback - Callback optional
   */
  _decode(t, e) {
    const s = (r, n) => {
      if (r)
        e && e(r);
      else {
        this.parent.isLoaded = !0, this.buffer = n;
        const o = this.parent.autoPlayStart();
        e && e(null, this.parent, o);
      }
    };
    t instanceof AudioBuffer ? s(null, t) : this.parent.context.decode(t, s);
  }
}
const fs = class {
  /**
   * Create a new sound instance from source.
   * @param source - Either the path or url to the source file.
   *        or the object of options to use.
   * @return Created sound instance.
   */
  static from(i) {
    let t = {};
    typeof i == "string" ? t.url = i : i instanceof ArrayBuffer || i instanceof AudioBuffer || i instanceof HTMLAudioElement ? t.source = i : Array.isArray(i) ? t.url = i : t = i, t = {
      autoPlay: !1,
      singleInstance: !1,
      url: null,
      source: null,
      preload: !1,
      volume: 1,
      speed: 1,
      complete: null,
      loaded: null,
      loop: !1,
      ...t
    }, Object.freeze(t);
    const e = bi().useLegacy ? new qg() : new ey();
    return new fs(e, t);
  }
  /**
   * Use `Sound.from`
   * @ignore
   */
  constructor(i, t) {
    this.media = i, this.options = t, this._instances = [], this._sprites = {}, this.media.init(this);
    const e = t.complete;
    this._autoPlayOptions = e ? { complete: e } : null, this.isLoaded = !1, this._preloadQueue = null, this.isPlaying = !1, this.autoPlay = t.autoPlay, this.singleInstance = t.singleInstance, this.preload = t.preload || this.autoPlay, this.url = Array.isArray(t.url) ? this.preferUrl(t.url) : t.url, this.speed = t.speed, this.volume = t.volume, this.loop = t.loop, t.sprites && this.addSprites(t.sprites), this.preload && this._preload(t.loaded);
  }
  /**
   * Internal help for resolving which file to use if there are multiple provide
   * this is especially helpful for working with bundlers (non Assets loading).
   */
  preferUrl(i) {
    const [t] = i.map((e) => ({ url: e, ext: vt.extname(e).slice(1) })).filter(({ ext: e }) => cr[e]).sort((e, s) => lr.indexOf(e.ext) - lr.indexOf(s.ext));
    if (!t)
      throw new Error("No supported file type found");
    return t.url;
  }
  /** Instance of the media context. */
  get context() {
    return bi().context;
  }
  /** Stops all the instances of this sound from playing. */
  pause() {
    return this.isPlaying = !1, this.paused = !0, this;
  }
  /** Resuming all the instances of this sound from playing */
  resume() {
    return this.isPlaying = this._instances.length > 0, this.paused = !1, this;
  }
  /** Stops all the instances of this sound from playing. */
  get paused() {
    return this._paused;
  }
  set paused(i) {
    this._paused = i, this.refreshPaused();
  }
  /** The playback rate. */
  get speed() {
    return this._speed;
  }
  set speed(i) {
    this._speed = i, this.refresh();
  }
  /** Set the filters. Only supported with WebAudio. */
  get filters() {
    return this.media.filters;
  }
  set filters(i) {
    this.media.filters = i;
  }
  /**
   * @ignore
   */
  addSprites(i, t) {
    if (typeof i == "object") {
      const s = {};
      for (const r in i)
        s[r] = this.addSprites(r, i[r]);
      return s;
    }
    console.assert(!this._sprites[i], `Alias ${i} is already taken`);
    const e = new Kg(this, t);
    return this._sprites[i] = e, e;
  }
  /** Destructor, safer to use `SoundLibrary.remove(alias)` to remove this sound. */
  destroy() {
    this._removeInstances(), this.removeSprites(), this.media.destroy(), this.media = null, this._sprites = null, this._instances = null;
  }
  /**
   * Remove a sound sprite.
   * @param alias - The unique name of the sound sprite, if alias is omitted, removes all sprites.
   */
  removeSprites(i) {
    if (i) {
      const t = this._sprites[i];
      t !== void 0 && (t.destroy(), delete this._sprites[i]);
    } else
      for (const t in this._sprites)
        this.removeSprites(t);
    return this;
  }
  /** If the current sound is playable (loaded). */
  get isPlayable() {
    return this.isLoaded && this.media && this.media.isPlayable;
  }
  /** Stops all the instances of this sound from playing. */
  stop() {
    if (!this.isPlayable)
      return this.autoPlay = !1, this._autoPlayOptions = null, this;
    this.isPlaying = !1;
    for (let i = this._instances.length - 1; i >= 0; i--)
      this._instances[i].stop();
    return this;
  }
  // Overloaded function
  play(i, t) {
    let e;
    if (typeof i == "string" ? e = { sprite: i, loop: this.loop, complete: t } : typeof i == "function" ? (e = {}, e.complete = i) : e = i, e = {
      complete: null,
      loaded: null,
      sprite: null,
      end: null,
      start: 0,
      volume: 1,
      speed: 1,
      muted: !1,
      loop: !1,
      ...e || {}
    }, e.sprite) {
      const r = e.sprite;
      console.assert(!!this._sprites[r], `Alias ${r} is not available`);
      const n = this._sprites[r];
      e.start = n.start + (e.start || 0), e.end = n.end, e.speed = n.speed || 1, e.loop = n.loop || e.loop, delete e.sprite;
    }
    if (e.offset && (e.start = e.offset), !this.isLoaded)
      return this._preloadQueue ? new Promise((r) => {
        this._preloadQueue.push(() => {
          r(this.play(e));
        });
      }) : (this._preloadQueue = [], this.autoPlay = !0, this._autoPlayOptions = e, new Promise((r, n) => {
        this._preload((o, a, h) => {
          this._preloadQueue.forEach((l) => l()), this._preloadQueue = null, o ? n(o) : (e.loaded && e.loaded(o, a, h), r(h));
        });
      }));
    (this.singleInstance || e.singleInstance) && this._removeInstances();
    const s = this._createInstance();
    return this._instances.push(s), this.isPlaying = !0, s.once("end", () => {
      e.complete && e.complete(this), this._onComplete(s);
    }), s.once("stop", () => {
      this._onComplete(s);
    }), s.play(e), s;
  }
  /** Internal only, speed, loop, volume change occured. */
  refresh() {
    const i = this._instances.length;
    for (let t = 0; t < i; t++)
      this._instances[t].refresh();
  }
  /** Handle changes in paused state. Internal only. */
  refreshPaused() {
    const i = this._instances.length;
    for (let t = 0; t < i; t++)
      this._instances[t].refreshPaused();
  }
  /** Gets and sets the volume. */
  get volume() {
    return this._volume;
  }
  set volume(i) {
    this._volume = i, this.refresh();
  }
  /** Gets and sets the muted flag. */
  get muted() {
    return this._muted;
  }
  set muted(i) {
    this._muted = i, this.refresh();
  }
  /** Gets and sets the looping. */
  get loop() {
    return this._loop;
  }
  set loop(i) {
    this._loop = i, this.refresh();
  }
  /** Starts the preloading of sound. */
  _preload(i) {
    this.media.load(i);
  }
  /** Gets the list of instances that are currently being played of this sound. */
  get instances() {
    return this._instances;
  }
  /** Get the map of sprites. */
  get sprites() {
    return this._sprites;
  }
  /** Get the duration of the audio in seconds. */
  get duration() {
    return this.media.duration;
  }
  /** Auto play the first instance. */
  autoPlayStart() {
    let i;
    return this.autoPlay && (i = this.play(this._autoPlayOptions)), i;
  }
  /** Removes all instances. */
  _removeInstances() {
    for (let i = this._instances.length - 1; i >= 0; i--)
      this._poolInstance(this._instances[i]);
    this._instances.length = 0;
  }
  /**
   * Sound instance completed.
   * @param instance
   */
  _onComplete(i) {
    if (this._instances) {
      const t = this._instances.indexOf(i);
      t > -1 && this._instances.splice(t, 1), this.isPlaying = this._instances.length > 0;
    }
    this._poolInstance(i);
  }
  /** Create a new instance. */
  _createInstance() {
    if (fs._pool.length > 0) {
      const i = fs._pool.pop();
      return i.init(this.media), i;
    }
    return this.media.create();
  }
  /**
   * Destroy/recycling the instance object.
   * @param instance - Instance to recycle
   */
  _poolInstance(i) {
    i.destroy(), fs._pool.indexOf(i) < 0 && fs._pool.push(i);
  }
};
let ur = fs;
ur._pool = [];
class wi extends nu {
  constructor() {
    const t = window, e = new wi.AudioContext(), s = e.createDynamicsCompressor(), r = e.createAnalyser();
    r.connect(s), s.connect(e.destination), super(r, s), this.autoPause = !0, this._ctx = e, this._offlineCtx = new wi.OfflineAudioContext(
      1,
      2,
      t.OfflineAudioContext ? Math.max(8e3, Math.min(96e3, e.sampleRate)) : 44100
    ), this.compressor = s, this.analyser = r, this.events = new Pt(), this.volume = 1, this.speed = 1, this.muted = !1, this.paused = !1, this._locked = e.state === "suspended" && ("ontouchstart" in globalThis || "onclick" in globalThis), this._locked && (this._unlock(), this._unlock = this._unlock.bind(this), document.addEventListener("mousedown", this._unlock, !0), document.addEventListener("touchstart", this._unlock, !0), document.addEventListener("touchend", this._unlock, !0)), this.onFocus = this.onFocus.bind(this), this.onBlur = this.onBlur.bind(this), globalThis.addEventListener("focus", this.onFocus), globalThis.addEventListener("blur", this.onBlur);
  }
  /** Handle mobile WebAudio context resume */
  onFocus() {
    if (!this.autoPause)
      return;
    const t = this._ctx.state;
    (t === "suspended" || t === "interrupted" || !this._locked) && (this.paused = this._pausedOnBlur, this.refreshPaused());
  }
  /** Handle mobile WebAudio context suspend */
  onBlur() {
    this.autoPause && (this._locked || (this._pausedOnBlur = this._paused, this.paused = !0, this.refreshPaused()));
  }
  /**
   * Try to unlock audio on iOS. This is triggered from either WebAudio plugin setup (which will work if inside of
   * a `mousedown` or `touchend` event stack), or the first document touchend/mousedown event. If it fails (touchend
   * will fail if the user presses for too long, indicating a scroll event instead of a click event.
   *
   * Note that earlier versions of iOS supported `touchstart` for this, but iOS9 removed this functionality. Adding
   * a `touchstart` event to support older platforms may preclude a `mousedown` even from getting fired on iOS9, so we
   * stick with `mousedown` and `touchend`.
   */
  _unlock() {
    this._locked && (this.playEmptySound(), this._ctx.state === "running" && (document.removeEventListener("mousedown", this._unlock, !0), document.removeEventListener("touchend", this._unlock, !0), document.removeEventListener("touchstart", this._unlock, !0), this._locked = !1));
  }
  /**
   * Plays an empty sound in the web audio context.  This is used to enable web audio on iOS devices, as they
   * require the first sound to be played inside of a user initiated event (touch/click).
   */
  playEmptySound() {
    const t = this._ctx.createBufferSource();
    t.buffer = this._ctx.createBuffer(1, 1, 22050), t.connect(this._ctx.destination), t.start(0, 0, 0), t.context.state === "suspended" && t.context.resume();
  }
  /**
   * Get AudioContext class, if not supported returns `null`
   * @type {AudioContext}
   * @readonly
   */
  static get AudioContext() {
    const t = window;
    return t.AudioContext || t.webkitAudioContext || null;
  }
  /**
   * Get OfflineAudioContext class, if not supported returns `null`
   * @type {OfflineAudioContext}
   * @readonly
   */
  static get OfflineAudioContext() {
    const t = window;
    return t.OfflineAudioContext || t.webkitOfflineAudioContext || null;
  }
  /** Destroy this context. */
  destroy() {
    super.destroy();
    const t = this._ctx;
    typeof t.close < "u" && t.close(), globalThis.removeEventListener("focus", this.onFocus), globalThis.removeEventListener("blur", this.onBlur), this.events.removeAllListeners(), this.analyser.disconnect(), this.compressor.disconnect(), this.analyser = null, this.compressor = null, this.events = null, this._offlineCtx = null, this._ctx = null;
  }
  /**
   * The WebAudio API AudioContext object.
   * @readonly
   * @type {AudioContext}
   */
  get audioContext() {
    return this._ctx;
  }
  /**
   * The WebAudio API OfflineAudioContext object.
   * @readonly
   * @type {OfflineAudioContext}
   */
  get offlineContext() {
    return this._offlineCtx;
  }
  /**
   * Pauses all sounds, even though we handle this at the instance
   * level, we'll also pause the audioContext so that the
   * time used to compute progress isn't messed up.
   * @default false
   */
  set paused(t) {
    t && this._ctx.state === "running" ? this._ctx.suspend() : !t && this._ctx.state === "suspended" && this._ctx.resume(), this._paused = t;
  }
  get paused() {
    return this._paused;
  }
  /** Emit event when muted, volume or speed changes */
  refresh() {
    this.events.emit("refresh");
  }
  /** Emit event when muted, volume or speed changes */
  refreshPaused() {
    this.events.emit("refreshPaused");
  }
  /**
   * Toggles the muted state.
   * @return The current muted state.
   */
  toggleMute() {
    return this.muted = !this.muted, this.refresh(), this.muted;
  }
  /**
   * Toggles the paused state.
   * @return The current muted state.
   */
  togglePause() {
    return this.paused = !this.paused, this.refreshPaused(), this._paused;
  }
  /**
   * Decode the audio data
   * @param arrayBuffer - Buffer from loader
   * @param callback - When completed, error and audioBuffer are parameters.
   */
  decode(t, e) {
    const s = (n) => {
      e(new Error(n?.message || "Unable to decode file"));
    }, r = this._offlineCtx.decodeAudioData(
      t,
      (n) => {
        e(null, n);
      },
      s
    );
    r && r.catch(s);
  }
}
class sy {
  constructor() {
    this.init();
  }
  /**
   * Re-initialize the sound library, this will
   * recreate the AudioContext. If there's a hardware-failure
   * call `close` and then `init`.
   * @return Sound instance
   */
  init() {
    return this.supported && (this._webAudioContext = new wi()), this._htmlAudioContext = new Xg(), this._sounds = {}, this.useLegacy = !this.supported, this;
  }
  /**
   * The global context to use.
   * @readonly
   */
  get context() {
    return this._context;
  }
  /**
   * Apply filters to all sounds. Can be useful
   * for setting global planning or global effects.
   * **Only supported with WebAudio.**
   * @example
   * import { sound, filters } from '@pixi/sound';
   * // Adds a filter to pan all output left
   * sound.filtersAll = [
   *     new filters.StereoFilter(-1)
   * ];
   */
  get filtersAll() {
    return this.useLegacy ? [] : this._context.filters;
  }
  set filtersAll(t) {
    this.useLegacy || (this._context.filters = t);
  }
  /**
   * `true` if WebAudio is supported on the current browser.
   */
  get supported() {
    return wi.AudioContext !== null;
  }
  /**
   * @ignore
   */
  add(t, e) {
    if (typeof t == "object") {
      const n = {};
      for (const o in t) {
        const a = this._getOptions(
          t[o],
          e
        );
        n[o] = this.add(o, a);
      }
      return n;
    }
    if (console.assert(!this._sounds[t], `Sound with alias ${t} already exists.`), e instanceof ur)
      return this._sounds[t] = e, e;
    const s = this._getOptions(e), r = ur.from(s);
    return this._sounds[t] = r, r;
  }
  /**
   * Internal methods for getting the options object
   * @private
   * @param source - The source options
   * @param overrides - Override default options
   * @return The construction options
   */
  _getOptions(t, e) {
    let s;
    return typeof t == "string" ? s = { url: t } : Array.isArray(t) ? s = { url: t } : t instanceof ArrayBuffer || t instanceof AudioBuffer || t instanceof HTMLAudioElement ? s = { source: t } : s = t, s = { ...s, ...e || {} }, s;
  }
  /**
   * Do not use WebAudio, force the use of legacy. This **must** be called before loading any files.
   */
  get useLegacy() {
    return this._useLegacy;
  }
  set useLegacy(t) {
    this._useLegacy = t, this._context = !t && this.supported ? this._webAudioContext : this._htmlAudioContext;
  }
  /**
   * This disables auto-pause all playback when the window blurs (WebAudio only).
   * This is helpful to keep from playing sounds when the user switches tabs.
   * However, if you're running content within an iframe, this may be undesirable
   * and you should disable (set to `true`) this behavior.
   * @default false
   */
  get disableAutoPause() {
    return !this._webAudioContext.autoPause;
  }
  set disableAutoPause(t) {
    this._webAudioContext.autoPause = !t;
  }
  /**
   * Removes a sound by alias.
   * @param alias - The sound alias reference.
   * @return Instance for chaining.
   */
  remove(t) {
    return this.exists(t, !0), this._sounds[t].destroy(), delete this._sounds[t], this;
  }
  /**
   * Set the global volume for all sounds. To set per-sound volume see {@link SoundLibrary#volume}.
   */
  get volumeAll() {
    return this._context.volume;
  }
  set volumeAll(t) {
    this._context.volume = t, this._context.refresh();
  }
  /**
   * Set the global speed for all sounds. To set per-sound speed see {@link SoundLibrary#speed}.
   */
  get speedAll() {
    return this._context.speed;
  }
  set speedAll(t) {
    this._context.speed = t, this._context.refresh();
  }
  /**
   * Toggle paused property for all sounds.
   * @return `true` if all sounds are paused.
   */
  togglePauseAll() {
    return this._context.togglePause();
  }
  /**
   * Pauses any playing sounds.
   * @return Instance for chaining.
   */
  pauseAll() {
    return this._context.paused = !0, this._context.refreshPaused(), this;
  }
  /**
   * Resumes any sounds.
   * @return Instance for chaining.
   */
  resumeAll() {
    return this._context.paused = !1, this._context.refreshPaused(), this;
  }
  /**
   * Toggle muted property for all sounds.
   * @return `true` if all sounds are muted.
   */
  toggleMuteAll() {
    return this._context.toggleMute();
  }
  /**
   * Mutes all playing sounds.
   * @return Instance for chaining.
   */
  muteAll() {
    return this._context.muted = !0, this._context.refresh(), this;
  }
  /**
   * Unmutes all playing sounds.
   * @return Instance for chaining.
   */
  unmuteAll() {
    return this._context.muted = !1, this._context.refresh(), this;
  }
  /**
   * Stops and removes all sounds. They cannot be used after this.
   * @return Instance for chaining.
   */
  removeAll() {
    for (const t in this._sounds)
      this._sounds[t].destroy(), delete this._sounds[t];
    return this;
  }
  /**
   * Stops all sounds.
   * @return Instance for chaining.
   */
  stopAll() {
    for (const t in this._sounds)
      this._sounds[t].stop();
    return this;
  }
  /**
   * Checks if a sound by alias exists.
   * @param alias - Check for alias.
   * @param assert - Whether enable console.assert.
   * @return true if the sound exists.
   */
  exists(t, e = !1) {
    const s = !!this._sounds[t];
    return e && console.assert(s, `No sound matching alias '${t}'.`), s;
  }
  /**
   * Convenience function to check to see if any sound is playing.
   * @returns `true` if any sound is currently playing.
   */
  isPlaying() {
    for (const t in this._sounds)
      if (this._sounds[t].isPlaying)
        return !0;
    return !1;
  }
  /**
   * Find a sound by alias.
   * @param alias - The sound alias reference.
   * @return Sound object.
   */
  find(t) {
    return this.exists(t, !0), this._sounds[t];
  }
  /**
   * Plays a sound.
   * @method play
   * @instance
   * @param {string} alias - The sound alias reference.
   * @param {string} sprite - The alias of the sprite to play.
   * @return {IMediaInstance|null} The sound instance, this cannot be reused
   *         after it is done playing. Returns `null` if the sound has not yet loaded.
   */
  /**
   * Plays a sound.
   * @param alias - The sound alias reference.
   * @param {PlayOptions|Function} options - The options or callback when done.
   * @return The sound instance,
   *        this cannot be reused after it is done playing. Returns a Promise if the sound
   *        has not yet loaded.
   */
  play(t, e) {
    return this.find(t).play(e);
  }
  /**
   * Stops a sound.
   * @param alias - The sound alias reference.
   * @return Sound object.
   */
  stop(t) {
    return this.find(t).stop();
  }
  /**
   * Pauses a sound.
   * @param alias - The sound alias reference.
   * @return Sound object.
   */
  pause(t) {
    return this.find(t).pause();
  }
  /**
   * Resumes a sound.
   * @param alias - The sound alias reference.
   * @return Instance for chaining.
   */
  resume(t) {
    return this.find(t).resume();
  }
  /**
   * Get or set the volume for a sound.
   * @param alias - The sound alias reference.
   * @param volume - Optional current volume to set.
   * @return The current volume.
   */
  volume(t, e) {
    const s = this.find(t);
    return e !== void 0 && (s.volume = e), s.volume;
  }
  /**
   * Get or set the speed for a sound.
   * @param alias - The sound alias reference.
   * @param speed - Optional current speed to set.
   * @return The current speed.
   */
  speed(t, e) {
    const s = this.find(t);
    return e !== void 0 && (s.speed = e), s.speed;
  }
  /**
   * Get the length of a sound in seconds.
   * @param alias - The sound alias reference.
   * @return The current duration in seconds.
   */
  duration(t) {
    return this.find(t).duration;
  }
  /**
   * Closes the sound library. This will release/destroy
   * the AudioContext(s). Can be used safely if you want to
   * initialize the sound library later. Use `init` method.
   */
  close() {
    return this.removeAll(), this._sounds = null, this._webAudioContext && (this._webAudioContext.destroy(), this._webAudioContext = null), this._htmlAudioContext && (this._htmlAudioContext.destroy(), this._htmlAudioContext = null), this._context = null, this;
  }
}
const ch = (i) => {
  const t = i.src;
  let e = i?.alias?.[0];
  return (!e || i.src === e) && (e = vt.basename(t, vt.extname(t))), e;
}, iy = {
  extension: F.Asset,
  detection: {
    test: async () => !0,
    add: async (i) => [...i, ...lr.filter((t) => cr[t])],
    remove: async (i) => i.filter((t) => i.includes(t))
  },
  loader: {
    name: "sound",
    extension: {
      type: [F.LoadParser],
      priority: Me.High
    },
    /** Should we attempt to load this file? */
    test(i) {
      const t = vt.extname(i).slice(1);
      return !!cr[t] || Zg.some((e) => i.startsWith(`data:${e}`));
    },
    /** Load the sound file, this is mostly handled by Sound.from() */
    async load(i, t) {
      const e = await new Promise((s, r) => ur.from({
        ...t.data,
        url: i,
        preload: !0,
        loaded(n, o) {
          n ? r(n) : s(o), t.data?.loaded?.(n, o);
        }
      }));
      return bi().add(ch(t), e), e;
    },
    /** Remove the sound from the library */
    async unload(i, t) {
      bi().remove(ch(t));
    }
  }
};
pt.add(iy);
const uh = Yg(new sy());
pt.add({
  extension: F.ResolveParser,
  test: (i) => as.RETINA_PREFIX.test(i) && i.endsWith(".json"),
  parse: lo.parse
});
let Wi, Vi;
async function dh(i, t = !1) {
  const e = new URL(i.endsWith("/") ? i : i + "/", document.baseURI).href;
  if (Wi && Wi !== e) throw new Error("¡Qué Bolas! already selected a different asset release.");
  Vi || (Wi = e, Vi = (async () => {
    const r = await fetch(new URL("assets-manifest.json", e));
    if (!r.ok) throw new Error("No se pudieron cargar los recursos de ¡Qué Bolas!.");
    const n = await r.json();
    if (!Array.isArray(n.bundles) || !n.bundles.some((o) => o.name === "preload"))
      throw new Error("Manifiesto de ¡Qué Bolas! inválido.");
    return await ms.init({ manifest: n, basePath: e }), n;
  })().catch((r) => {
    throw Wi = void 0, Vi = void 0, r;
  }));
  const s = await Vi;
  await ms.loadBundle(t ? ["preload"] : s.bundles.map((r) => r.name));
}
function ry() {
  let i = !1, t = !1, e = 0, s = 0;
  const r = /* @__PURE__ */ new Map(), n = () => {
    e++, s++;
    for (const a of r.keys()) a.stop();
    r.clear();
  }, o = async (a, h = !1) => {
    if (!i || t || !uh.exists(a)) return;
    const l = e, c = s;
    try {
      const u = await uh.find(a).play({ loop: h, volume: h ? 0.25 : 0.4 });
      if (t || !i || l !== e || !h && c !== s) {
        u.stop();
        return;
      }
      r.set(u, h), u.once("end", () => r.delete(u));
    } catch {
    }
  };
  return {
    enable(a) {
      t || (i = a, n(), i && o("audio/bubbo-bubbo-bg-music.wav", !0));
    },
    effect(a, h = !1) {
      for (const l of a) o(`audio/powerup-${l === "timer" ? "time" : l}.wav`);
      o(h ? "audio/bubbles-falling.wav" : "audio/bubble-land-sfx.wav");
    },
    cancelEffects() {
      s++;
      for (const [a, h] of r)
        h || (a.stop(), r.delete(a));
    },
    dispose() {
      t || (t = !0, n());
    }
  };
}
const ce = 428, Ns = 955, fh = -945, Hs = -70, ny = -145;
async function oy(i, t, e = {}) {
  const s = new xl(), r = ry(), n = e.reducedMotion ?? window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let o = !1, a = !1, h = 0, l, c, u;
  const f = [], d = /* @__PURE__ */ new Set(), _ = /* @__PURE__ */ new Map(), p = /* @__PURE__ */ new Set(), m = [];
  let g = null;
  const y = () => {
    g = null;
  }, x = () => {
    h++, r.cancelEffects();
    for (const w of [...p]) w();
    for (const w of d) w.cancel();
    c?.cancel(), f.forEach((w) => w.cancel()), u?.cancel(), y();
  }, b = () => {
    if (!o) {
      o = !0, x(), r.dispose(), e.signal?.removeEventListener("abort", b), m.forEach(([w, v, T]) => w.removeEventListener(v, T)), l?.destroy({ children: !0 }), l = void 0;
      for (const w of d) w.destroy();
      d.clear(), _.clear(), c?.destroy(), f.forEach((w) => w.destroy()), u?.destroy(), a && s.destroy({ removeView: !0, releaseGlobalResources: !1 }, { children: !0 });
    }
  }, A = () => {
    if (o || e.signal?.aborted) throw new DOMException("Práctica cancelada.", "AbortError");
  };
  e.signal?.addEventListener("abort", b, { once: !0 });
  try {
    A(), await s.init({
      width: ce,
      height: Ns,
      backgroundColor: 197408,
      preference: "webgl",
      sharedTicker: !1,
      autoDensity: !0,
      resolution: Math.min(window.devicePixelRatio || 1, 2)
    }), a = !0, (o || e.signal?.aborted) && (s.destroy({ removeView: !0, releaseGlobalResources: !1 }, { children: !0 }), A()), s.canvas.style.cssText = `display:block;width:100%;height:auto;max-width:min(${ce}px,calc((100svh - 2rem) * ${ce / Ns}));margin-inline:auto;touch-action:none`, s.canvas.setAttribute("aria-hidden", "true"), i.appendChild(s.canvas);
    const w = e.assetBase ?? new URL("assets/", document.baseURI).href;
    await dh(w, !0), A(), l = new Hg(n), l.resize(ce, Ns), s.stage.addChild(l);
    const v = () => l?.update(s.ticker);
    s.ticker.add(v), await dh(w), A(), s.ticker.remove(v), l.destroy({ children: !0 }), l = void 0, s.stage.label = "bolas-practice-stage";
    const T = new Kl({
      texture: O.from("background-tile"),
      width: ce,
      height: Ns,
      tileScale: { x: 2, y: 2 }
    });
    s.stage.addChild(T);
    const S = new _t({ label: "bolas-world" });
    S.position.set(ce / 2, -fh), s.stage.addChild(S);
    const C = new _t({ label: "bolas-field" }), P = new _t({ label: "bolas-effects" });
    S.addChild(C);
    const B = wt.from("bottom-tray");
    B.anchor.set(0.5, 1), B.width = ce, B.height = 115, S.addChild(B), u = new $g(), u.view.position.set(-ce / 2, ny), S.addChild(u.view);
    const I = wt.from("shot-visualiser");
    I.anchor.set(0.5, 1), I.position.set(0, Hs), I.alpha = 0.65, I.height = 160, S.addChild(I, P), c = new su(n), c.view.position.set(0, Hs), c.view.scale.set(0.45), S.addChild(c.view);
    for (let E = 0; E < 2; E++) {
      const V = new zg(n);
      V.view.scale.set(0.32), V.view.position.set(-170 + E * 60, Hs + 10), V.view.label = `bolas-preview-${E + 1}`, f.push(V), S.addChild(V.view);
    }
    const L = (E) => {
      const V = new ko(E, n);
      return d.add(V), V;
    }, H = (E) => {
      d.delete(E), E.destroy();
    }, M = () => {
      for (const E of [...d]) E.view.parent === P && H(E);
    };
    let k = -Math.PI / 2;
    const lt = (E) => {
      o || !Number.isFinite(E) || (k = E, c.rotation = k + Math.PI / 2, I.rotation = k + Math.PI / 2);
    }, D = (E) => {
      if (o) return;
      const V = new Set(E.balls.map((N) => N.id));
      for (const [N, Y] of _)
        V.has(N) || (H(Y), _.delete(N));
      for (const N of E.balls) {
        let Y = _.get(N.id);
        Y || (Y = L(N.key), _.set(N.id, Y), C.addChild(Y.view)), Y.type !== N.key && (Y.type = N.key), Y.view.label = `ball-${N.id}-${N.key}`, Y.view.position.set(N.x, N.y), Y.view.alpha = 1, Y.view.scale.set(1);
      }
      c.type = E.pendingShot ? "empty" : E.queue[0], f.forEach((N, Y) => {
        N.type = E.queue[Y + 1];
      }), lt(k);
    }, mt = (E, V) => {
      if (o) return Promise.resolve();
      if (n)
        return V(1), Promise.resolve();
      const N = performance.now();
      return V(0), new Promise((Y) => {
        const Ut = () => {
          s.ticker.remove(Wt), p.delete(Ut), Y();
        }, Wt = () => {
          if (o) {
            Ut();
            return;
          }
          const Zt = Math.min(1, (performance.now() - N) / E);
          V(Zt), Zt === 1 && Ut();
        };
        p.add(Ut), s.ticker.add(Wt);
      });
    }, Gt = async (E, V) => {
      if (o) return;
      x(), M();
      const N = h;
      D(V);
      const Y = L(E.key);
      P.addChild(Y.view);
      const Ut = E.path.length > 1 ? E.path : [{ x: 0, y: Hs }, E.attached];
      if (await mt(260, (gt) => {
        const kt = gt * (Ut.length - 1), Vt = Math.min(Ut.length - 2, Math.floor(kt)), Ue = Ut[Vt], Si = Ut[Vt + 1], wr = kt - Vt;
        Y.view.position.set(Ue.x + (Si.x - Ue.x) * wr, Ue.y + (Si.y - Ue.y) * wr);
      }), o || N !== h) return;
      Y.view.position.set(E.attached.x, E.attached.y), Y.shimmer(), r.effect(E.powers, E.detached.length > 0), n || u.pulse();
      const Wt = (gt) => gt.id === E.attached.id ? Y : _.get(gt.id), Zt = [...E.matched, ...E.destroyed];
      await mt(160, (gt) => {
        for (const kt of Zt) {
          const Vt = Wt(kt);
          Vt && (Vt.view.alpha = 1 - gt, Vt.view.scale.set(1 + gt * 0.3));
        }
      }), !(o || N !== h) && (await mt(220, (gt) => {
        for (const kt of E.detached) {
          const Vt = Wt(kt);
          Vt && (Vt.view.y = kt.y + gt * 100, Vt.view.alpha = 1 - gt);
        }
      }), !(o || N !== h) && M());
    }, Mt = (E) => {
      const V = s.canvas.getBoundingClientRect();
      return {
        x: (E.clientX - V.left) * ce / V.width - ce / 2,
        y: (E.clientY - V.top) * Ns / V.height + fh
      };
    }, Kt = (E) => {
      const V = Mt(E);
      t.aim(Math.atan2(V.y - Hs, V.x));
    }, Rt = (E) => {
      o || E.button !== 0 || g || (g = { id: E.pointerId, x: E.clientX, y: E.clientY }, Kt(E), i.focus({ preventScroll: !0 }));
    }, Bt = (E) => {
      if (!o) {
        if (g && Math.hypot(E.clientX - g.x, E.clientY - g.y) > 10) {
          y();
          return;
        }
        E.pointerType !== "touch" && Kt(E);
      }
    }, Ge = (E) => {
      if (o || !g || g.id !== E.pointerId) return;
      const V = g;
      y(), !(Math.hypot(E.clientX - V.x, E.clientY - V.y) > 10) && (Kt(E), t.fire());
    };
    return m.push(
      [s.canvas, "pointerdown", Rt],
      [s.canvas, "pointermove", Bt],
      [s.canvas, "pointerup", Ge],
      [s.canvas, "pointercancel", y],
      [s.canvas, "pointerleave", y],
      [window, "blur", y],
      [window, "scroll", y],
      [i, "blur", y]
    ), m.forEach(([E, V, N]) => E.addEventListener(V, N)), s.ticker.maxFPS = 60, s.ticker.add(() => {
      t.tick(), n || u?.update(s.ticker.deltaTime);
    }), {
      draw: D,
      aim: lt,
      animate: Gt,
      setAudioEnabled: r.enable,
      cancel: () => {
        x(), M();
      },
      destroy: b
    };
  } catch (w) {
    throw b(), w;
  }
}
const ay = /* @__PURE__ */ Object.freeze(/* @__PURE__ */ Object.defineProperty({
  __proto__: null,
  createBoardView: oy
}, Symbol.toStringTag, { value: "Module" })), ly = "0.2.0", an = /* @__PURE__ */ new WeakMap();
function cy(i, t = {}) {
  const e = an.get(i);
  if (e) return e;
  const s = document.createElement("section");
  s.className = "bolas-practice", s.setAttribute("aria-label", "¡Qué Bolas! · Práctica"), s.innerHTML = `<h1>¡Qué Bolas! <small>Práctica</small></h1>
      <p>Juega a solas durante tres minutos. Sin entradas, premios ni clasificación.</p>
      <dl class="bolas-meters"><div><dt>Puntos</dt><dd id="bolas-score">0</dd></div><div><dt>Tiempo</dt><dd id="bolas-time">3:00</dd></div></dl>
      <p id="bolas-phase">Etapa 1 de 3 · descenso 3 s</p>
      <p id="bolas-status" role="status" aria-live="polite">Cargando ¡Qué Bolas!…</p>
      <div id="bolas-board" role="group" aria-label="Tablero de ¡Qué Bolas!" aria-describedby="bolas-controls bolas-preview" tabindex="0"></div>
      <p id="bolas-preview"></p><p id="bolas-pressure"></p><p id="bolas-freeze"></p>
      <p id="bolas-controls">Apunta y toca para disparar y unir tres o más bolas iguales. Con teclado, usa las flechas izquierda y derecha para apuntar y Entrar o Espacio para disparar. No puedes disparar mientras se resuelve una jugada.</p>
      <div class="bolas-actions"><button id="bolas-left" disabled>Apuntar a la izquierda</button><button id="bolas-right" disabled>Apuntar a la derecha</button><button id="bolas-fire" disabled>Disparar</button></div>
      <p>El descenso cambia a 2,5 s tras el primer minuto y 2 s tras el segundo. Con menos de ocho filas, el relleno urgente usa 0,15 s. Los poderes conservan sus efectos; congelar el descenso no añade tiempo.</p>
      <p id="bolas-end" hidden>Tu práctica terminó. Puedes volver a practicar.</p>
      <details id="bolas-menu"><summary>Menú de práctica</summary><p>El reloj continúa mientras el menú está abierto.</p><button id="bolas-resume">Continuar práctica</button></details>
      <div class="bolas-actions"><button id="bolas-start" disabled>Empezar práctica</button><button id="bolas-restart" disabled>Volver a practicar</button><button id="bolas-audio" aria-pressed="false" disabled>Activar sonido</button><button id="bolas-exit">Salir de práctica</button></div>`, i.appendChild(s);
  let r = !1;
  const n = s.querySelector("#bolas-exit");
  function o() {
    r || (r = !0, s.bolasCleanup?.(), n.removeEventListener("click", a), window.removeEventListener("pagehide", o), s.remove(), an.delete(i));
  }
  function a() {
    o(), t.onExit?.();
  }
  const h = wh(s, void 0, t);
  n.addEventListener("click", a), window.addEventListener("pagehide", o);
  const l = { ready: h, dispose: o };
  return an.set(i, l), l;
}
export {
  od as $,
  _l as A,
  dt as B,
  _t as C,
  q as D,
  F as E,
  Uh as F,
  pr as G,
  Xo as H,
  wt as I,
  kd as J,
  zd as K,
  vi as L,
  z as M,
  ot as N,
  tt as O,
  Tt as P,
  sf as Q,
  bn as R,
  Jn as S,
  ve as T,
  mn as U,
  qo as V,
  Br as W,
  Ko as X,
  hd as Y,
  Ts as Z,
  ft as _,
  il as a,
  Lh as a0,
  ml as a1,
  W as a2,
  Z as a3,
  hf as a4,
  Cl as a5,
  Tf as a6,
  Kf as a7,
  Qf as a8,
  ip as a9,
  np as aa,
  op as ab,
  dr as ac,
  qe as ad,
  Rl as ae,
  ua as af,
  la as ag,
  cs as ah,
  om as ai,
  La as aj,
  pe as ak,
  h_ as al,
  K as am,
  ku as an,
  ui as ao,
  Ya as ap,
  Ol as aq,
  ly as ar,
  cy as as,
  oy as at,
  Pt as b,
  vf as c,
  Be as d,
  pt as e,
  ca as f,
  xf as g,
  Hi as h,
  Qn as i,
  dl as j,
  Xh as k,
  he as l,
  al as m,
  di as n,
  qf as o,
  Zf as p,
  ep as q,
  Nu as r,
  rp as s,
  O as t,
  Mu as u,
  hp as v,
  Q as w,
  ie as x,
  Bh as y,
  ae as z
};
