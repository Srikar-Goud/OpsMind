// Static assets are served by the ASSETS binding before this code except for API and health paths.
export default {
  async fetch(request, env) {
    const { pathname, search, origin } = new URL(request.url);
    if (!/^\/(api(?:\/|$)|healthz$|readyz$)/.test(pathname))
      return env.ASSETS.fetch(request);
    const unavailable = () =>
      Response.json(
        { error: 'Service waking up. Retry shortly.' },
        {
          status: 503,
          headers: { 'Retry-After': '5', 'Cache-Control': 'no-store' },
        },
      );
    if (!env.API_ORIGIN || !env.EDGE_SECRET) return unavailable();
    const target = new URL(env.API_ORIGIN);
    if (target.protocol !== 'https:' && target.hostname !== '127.0.0.1')
      return unavailable();
    target.pathname = pathname;
    target.search = search;
    const headers = new Headers();
    for (const name of [
      'content-type',
      'accept',
      'cookie',
      'authorization',
      'idempotency-key',
      'x-ops',
      'origin',
    ])
      if (request.headers.has(name))
        headers.set(name, request.headers.get(name));
    if (headers.has('origin') && headers.get('origin') !== origin)
      return new Response(null, { status: 403 });
    headers.set('X-Ops-Edge', env.EDGE_SECRET);
    headers.set(
      'X-Ops-Client-IP',
      request.headers.get('cf-connecting-ip') || '127.0.0.1',
    );
    try {
      const upstream = await fetch(target, {
        method: request.method,
        headers,
        body: request.body,
        redirect: 'manual',
        signal: AbortSignal.timeout(55000),
      });
      if (
        upstream.status >= 500 &&
        !upstream.headers.get('Content-Type')?.includes('application/json')
      )
        return unavailable();
      if (upstream.status >= 300 && upstream.status < 400) {
        const oauthReturn =
          pathname === '/api/auth/google/callback' &&
          upstream.status === 303 &&
          ['/app', '/login?google=failed', '/login?google=unlinked'].includes(
            upstream.headers.get('location'),
          );
        if (!oauthReturn) return unavailable();
      }
      const out = new Response(upstream.body, upstream);
      out.headers.set('Cache-Control', 'no-store');
      out.headers.set('X-Ops-Edge-Version', env.VERSION?.id || 'local');
      return out;
    } catch {
      return unavailable();
    }
  },
};
