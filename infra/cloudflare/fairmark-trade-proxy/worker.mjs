// Cloudflare Worker bound to the route `fairmark.trade/*`.
//
// The FairMark API runs behind the locally managed `fairmark-maikers` Cloudflare Tunnel,
// whose ingress only matches `fairmark.chainsona.dev` and `fairmark.maikers.com`.
// Host header override is not available on this Cloudflare plan, so this Worker forwards
// every fairmark.trade request to the existing tunnel hostname and rewrites redirects back.
// Remove it once the tunnel ingress lists `fairmark.trade` directly.

const DEFAULT_UPSTREAM = 'https://fairmark.chainsona.dev'

export function upstreamUrl(requestUrl, upstream = DEFAULT_UPSTREAM) {
  const source = new URL(requestUrl)
  return new URL(`${source.pathname}${source.search}`, upstream).toString()
}

function rewriteLocation(response, upstream, publicOrigin) {
  const location = response.headers.get('location')
  if (!location || !location.startsWith(upstream)) return response
  const headers = new Headers(response.headers)
  headers.set('location', `${publicOrigin}${location.slice(upstream.length)}`)
  return new Response(response.body, { status: response.status, statusText: response.statusText, headers })
}

export default {
  async fetch(request, env = {}) {
    const upstream = (env.UPSTREAM || DEFAULT_UPSTREAM).replace(/\/$/, '')
    const publicUrl = new URL(request.url)

    const headers = new Headers(request.headers)
    headers.set('x-forwarded-host', publicUrl.host)
    headers.set('x-forwarded-proto', publicUrl.protocol.replace(':', ''))

    const hasBody = request.method !== 'GET' && request.method !== 'HEAD'
    const forwarded = new Request(upstreamUrl(request.url, upstream), {
      method: request.method,
      headers,
      body: hasBody ? await request.arrayBuffer() : undefined,
      redirect: 'manual',
    })

    try {
      const response = await fetch(forwarded)
      return rewriteLocation(response, upstream, publicUrl.origin)
    } catch {
      return new Response('FairMark API is temporarily unreachable.', {
        status: 502,
        headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store' },
      })
    }
  },
}
