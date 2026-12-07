import assert from 'node:assert/strict'
import { afterEach, describe, it } from 'node:test'

import worker, { upstreamUrl } from './worker.mjs'

const realFetch = globalThis.fetch
afterEach(() => {
  globalThis.fetch = realFetch
})

function stubUpstream(response) {
  const calls = []
  globalThis.fetch = async (request) => {
    calls.push(request)
    return response
  }
  return calls
}

describe('upstreamUrl', () => {
  it('keeps path and query and swaps the host', () => {
    assert.equal(
      upstreamUrl('https://fairmark.trade/api/rwa/nvidia?mint=abc', 'https://fairmark.chainsona.dev'),
      'https://fairmark.chainsona.dev/api/rwa/nvidia?mint=abc',
    )
  })
})

describe('fairmark.trade proxy worker', () => {
  it('forwards method, headers and body to the tunnel origin host', async () => {
    const calls = stubUpstream(
      new Response('{"ok":true}', { status: 200, headers: { 'content-type': 'application/json' } }),
    )
    const res = await worker.fetch(
      new Request('https://fairmark.trade/api/alerts', {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-client': 'seeker' },
        body: '{"symbol":"NVDA"}',
      }),
      {},
    )

    assert.equal(calls.length, 1)
    const sent = calls[0]
    assert.equal(sent.url, 'https://fairmark.chainsona.dev/api/alerts')
    assert.equal(sent.method, 'POST')
    assert.equal(sent.headers.get('x-client'), 'seeker')
    assert.equal(sent.headers.get('x-forwarded-host'), 'fairmark.trade')
    assert.equal(sent.redirect, 'manual')
    assert.equal(await sent.text(), '{"symbol":"NVDA"}')
    assert.equal(res.status, 200)
    assert.deepEqual(await res.json(), { ok: true })
  })

  it('honours an UPSTREAM override from the Worker environment', async () => {
    const calls = stubUpstream(new Response('ok'))
    await worker.fetch(new Request('https://fairmark.trade/health'), { UPSTREAM: 'https://fairmark.maikers.com' })
    assert.equal(calls[0].url, 'https://fairmark.maikers.com/health')
  })

  it('rewrites upstream redirects back onto fairmark.trade', async () => {
    stubUpstream(new Response(null, { status: 302, headers: { location: 'https://fairmark.chainsona.dev/privacy' } }))
    const res = await worker.fetch(new Request('https://fairmark.trade/legal'), {})
    assert.equal(res.status, 302)
    assert.equal(res.headers.get('location'), 'https://fairmark.trade/privacy')
  })

  it('returns 502 when the origin cannot be reached', async () => {
    globalThis.fetch = async () => {
      throw new TypeError('network down')
    }
    const res = await worker.fetch(new Request('https://fairmark.trade/health'), {})
    assert.equal(res.status, 502)
  })
})
