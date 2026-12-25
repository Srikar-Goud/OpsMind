// Temporary portfolio preview. Never forwards account cookies or provider credentials.
const staging = 'https://opsmind-v2-staging-cb51.onrender.com';
export default {
  async fetch(request, env) {
    const { pathname, origin } = new URL(request.url);
    const deny = () =>
      Response.json({ error: 'Synthetic preview only.' }, { status: 401 });
    const read = ['/readyz', '/healthz', '/api/demo/state'].includes(pathname);
    const write =
      /^\/api\/demo\/(reset|incident|change|service|runbook|complete|decision|investigate)$/.test(
        pathname,
      );

    if (
      request.headers.has('Origin') &&
      request.headers.get('Origin') !== origin
    )
      return new Response(null, { status: 403 });
    if (pathname === '/api/config')
      return Response.json({ registration: false, preview: true });
    if (!read && !write) return deny();
    if (read && request.method !== 'GET') return deny();
    if (
      write &&
      (request.method !== 'POST' ||
        request.headers.get('Origin') !== origin ||
        request.headers.get('X-Ops') !== '1' ||
        request.headers.get('content-type')?.split(';')[0] !==
          'application/json')
    )
      return new Response(null, { status: 403 });
    const headers = new Headers({
      'X-Ops': '1',
      'Content-Type': 'application/json',
    });
    if (write) headers.set('Origin', staging);
    const sim = request.headers
      .get('Cookie')
      ?.match(/(?:^|; *)sim=([a-f0-9]{64})(?:;|$)/);
    if (sim) headers.set('Cookie', 'sim=' + sim[1]);
    try {
      const res = await fetch(staging + pathname, {
        method: request.method,
        headers,
        body: request.body,
        redirect: 'manual',
        signal: AbortSignal.timeout(65000),
      });
      if (!res.headers.get('Content-Type')?.includes('application/json'))
        throw Error();
      const out = new Response(res.body, {
        status: res.status,
        headers: {
          'Content-Type': 'application/json',
          'Cache-Control': 'no-store',
          'X-Ops-Edge-Version': env.VERSION.id,
          'X-Ops-Mode': 'synthetic-preview',
        },
      });
      const cookie = res.headers
        .get('Set-Cookie')
        ?.match(/^sim=([a-f0-9]{64});/);
      if (cookie)
        out.headers.set(
          'Set-Cookie',
          'sim=' +
            cookie[1] +
            '; Path=/api/demo; Max-Age=1800; HttpOnly; Secure; SameSite=Lax',
        );
      return out;
    } catch {
      return Response.json(
        { error: 'Demo is waking up. Retry shortly.' },
        { status: 503, headers: { 'Retry-After': '5' } },
      );
    }
  },
};
