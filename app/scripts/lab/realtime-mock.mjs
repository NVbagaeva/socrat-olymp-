/* scripts/lab/realtime-mock.mjs — имитация Supabase Realtime для проверки совместной доски.

   Сервер совместной работы (infra/lite, Supabase Realtime за Caddy) проверяется
   отдельно, на собранном наборе (infra/lite/test/realtime.mjs). Здесь — только
   то, что нужно клиенту доски: канал, presence и broadcast по протоколу
   Phoenix vsn 2.0.0, как его шлёт @supabase/realtime-js. Веб-сокет страницы
   перехватывает Playwright (context.routeWebSocket), настоящей сети нет. */

const enc = new TextEncoder();
const dec = new TextDecoder();

export function realtimeMock() {
  /** topic → Map<socket, {key, meta, joinRef}> */
  const rooms = new Map();
  const log = { sent: [], sockets: new Set() };
  let n = 0;

  const text = (ws, joinRef, ref, topic, event, payload) => ws.send(JSON.stringify([joinRef, ref, topic, event, payload]));

  function leave(ws) {
    log.sockets.delete(ws);
    for (const [topic, members] of rooms) {
      const me = members.get(ws);
      if (!me) continue;
      members.delete(ws);
      if (me.meta) for (const [peer, p] of members) text(peer, p.joinRef, null, topic, 'presence_diff', { joins: {}, leaves: { [me.key]: { metas: [me.meta] } } });
    }
  }

  function onMessage(ws, raw) {
    if (typeof raw !== 'string') {
      // Пользовательский broadcast: [3, joinRefLen, refLen, topicLen, eventLen, metaLen, кодировка] + строки + тело
      const b = new Uint8Array(raw);
      if (b[0] !== 3) return;
      const [, jl, rl, tl, el, ml, encoding] = b;
      let o = 7 + jl + rl;
      const topic = dec.decode(b.subarray(o, o + tl));
      o += tl;
      const event = b.subarray(o, o + el);
      o += el;
      const meta = b.subarray(o, o + ml);
      o += ml;
      const body = b.subarray(o);
      log.sent.push({ topic, event: dec.decode(event), bytes: body.length });
      const t = enc.encode(topic);
      const out = new Uint8Array(5 + t.length + event.length + meta.length + body.length);
      out.set([4, t.length, event.length, meta.length, encoding], 0);
      out.set(t, 5);
      out.set(event, 5 + t.length);
      out.set(meta, 5 + t.length + event.length);
      out.set(body, 5 + t.length + event.length + meta.length);
      for (const peer of rooms.get(topic)?.keys() ?? []) if (peer !== ws) peer.send(Buffer.from(out));
      return;
    }
    const [joinRef, ref, topic, event, payload] = JSON.parse(raw);
    const ok = (response = {}) => text(ws, joinRef, ref, topic, 'phx_reply', { status: 'ok', response });
    if (event === 'heartbeat') return ok();
    if (event === 'phx_join') {
      if (!rooms.has(topic)) rooms.set(topic, new Map());
      const members = rooms.get(topic);
      members.set(ws, { key: payload?.config?.presence?.key ?? 'k' + ++n, meta: null, joinRef });
      ok({ postgres_changes: [] });
      const state = {};
      for (const m of members.values()) if (m.meta) state[m.key] = { metas: [m.meta] };
      return text(ws, joinRef, null, topic, 'presence_state', state);
    }
    if (event === 'phx_leave') {
      ok();
      return leave(ws);
    }
    if (event === 'presence' && payload?.event === 'track') {
      const members = rooms.get(topic);
      const me = members?.get(ws);
      if (!me) return;
      me.meta = { phx_ref: 'r' + ++n, ...payload.payload };
      ok();
      for (const [peer, p] of members) text(peer, p.joinRef, null, topic, 'presence_diff', { joins: { [me.key]: { metas: [me.meta] } }, leaves: {} });
      return;
    }
    if (ref) ok();
  }

  return {
    log,
    /** Подключить к имитации все веб-сокеты совместной доски в этом контексте браузера. */
    async attach(context) {
      await context.routeWebSocket(/\/realtime\/v1\/websocket/, (ws) => {
        log.sockets.add(ws);
        ws.onMessage((m) => onMessage(ws, m));
        ws.onClose(() => leave(ws));
      });
    },
    /** Оборвать связь у всех (как пропавшая сеть): клиент должен переподключиться сам. */
    dropAll() {
      for (const ws of [...log.sockets]) {
        leave(ws);
        ws.close({ code: 1006, reason: 'drop' });
      }
    },
  };
}
