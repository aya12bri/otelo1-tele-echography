// Runs only for /assets/*. A missing hashed file must be a real 404 that is never cached;
// otherwise the SPA fallback would answer with index.html and the "immutable" cache rule
// would keep that wrong answer in browsers for a year (blank page after a deploy).
export default {
    async fetch(request, env) {
        const res = await env.ASSETS.fetch(request);
        const type = res.headers.get('content-type') || '';
        if (res.status !== 200 || type.includes('text/html')) {
            return new Response('Not found', { status: 404, headers: { 'cache-control': 'no-store', 'content-type': 'text/plain' } });
        }
        return res;
    }
};
