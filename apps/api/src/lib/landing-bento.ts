export function renderBentoShowcase(): string {
  return `
    <section class="section">
      <div class="wrap">
        <div class="sec-head reveal">
          <div class="eyebrow">3 QUESTIONS BEFORE YOUR NEXT SWAP</div>
          <h2 class="sec-h2">Why smart Solana traders still overpay off-hours.</h2>
        </div>
        <div class="yes-grid">
          <div class="bezel reveal" style="--d:0ms">
            <div class="bezel-core yes-core">
              <p class="yes-q">Buy tokenized stocks like NVDA, TSLA, or Gold on Solana?</p>
              <span class="yes-a">01 · YES</span>
            </div>
          </div>
          <div class="bezel reveal" style="--d:90ms">
            <div class="bezel-core yes-core">
              <p class="yes-q">Ever wonder if you picked the wrong mint when Wall Street is closed?</p>
              <span class="yes-a">02 · YES</span>
            </div>
          </div>
          <div class="bezel reveal" style="--d:180ms">
            <div class="bezel-core yes-core">
              <p class="yes-q">Want the real global price—and the cheapest liquid mint—in 3 seconds?</p>
              <span class="yes-a">03 · MEET FAIRMARK</span>
            </div>
          </div>
        </div>
      </div>
    </section>

    <section id="live-bento" class="section">
      <div class="wrap">
        <div class="sec-head reveal">
          <div class="eyebrow">LIVE PROOF · DATA BY COINGECKO API</div>
          <h2 class="sec-h2">Every mint ranked. Every trap cut.</h2>
          <p class="sec-sub">Live telemetry from our Analyst Pro proxy—the exact engine powering the Solana Seeker app.</p>
        </div>

        <div class="bento">
          <!-- Tile 1 (7 cols): Live Spread Ruler + Ranked Mints -->
          <div class="bezel b-7 reveal" style="--d:0ms">
            <div class="bezel-core b-core">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap">
                <span class="b-kicker">01 · LIVE SPREAD RULER</span>
                <div class="rwa-tabs" role="tablist" aria-label="Live RWA selector">
                  <button type="button" class="rwa-tab active" data-rwa="nvidia">NVDA</button>
                  <button type="button" class="rwa-tab" data-rwa="gold">GOLD</button>
                  <button type="button" class="rwa-tab" data-rwa="tesla">TSLA</button>
                  <button type="button" class="rwa-tab" data-rwa="circle-internet-group">CRCL</button>
                  <button type="button" class="rwa-tab" data-rwa="spacex">SPACEX</button>
                </div>
              </div>
              <h3 class="b-title">Keep up to <span id="bento-save-headline" style="color:var(--lime)">$27 per $100</span> you swap.</h3>
              <div class="mark-row">
                <div>
                  <div id="term-mark" class="mark-big">$—</div>
                  <div id="term-sub" class="mint-meta">Loading live consensus from CoinGecko API…</div>
                </div>
                <span id="term-save-pill" class="save-badge">LIVE</span>
              </div>
              <div class="ruler-box">
                <div class="ruler-labels">
                  <span id="ruler-min">Min —</span>
                  <span style="color:var(--ink)">GLOBAL CONSENSUS</span>
                  <span id="ruler-max">Max —</span>
                </div>
                <div class="ruler-track">
                  <div class="ruler-cons"></div>
                  <div id="pin-best" class="ruler-pin best" style="left:46%"></div>
                  <div id="pin-worst" class="ruler-pin worst" style="left:86%"></div>
                </div>
                <div class="ruler-labels">
                  <span id="ruler-best-lbl" style="color:var(--lime)">#1 Best mint</span>
                  <span id="ruler-worst-lbl" style="color:var(--crimson)">Overpriced mint</span>
                </div>
              </div>
              <div id="term-mints" class="mint-list"></div>
            </div>
          </div>

          <!-- Tile 2 (5 cols): Interactive Overpay Guardrail -->
          <div class="bezel b-5 reveal" style="--d:90ms">
            <div class="bezel-core b-core" style="justify-content:space-between">
              <div style="display:flex;flex-direction:column;gap:12px">
                <span class="b-kicker">02 · OVERPAY GUARDRAIL</span>
                <h3 class="b-title">Never sign a bad mint again.</h3>
                <p class="b-copy">Tap a thin or colliding ticker above +100 bps and FairMark intercepts before Seed Vault opens—with a 1-tap rescue switch.</p>
              </div>
              <div id="guard-demo" class="guard-card">
                <div class="guard-top">
                  <span id="guard-status">⚠ OVERPAY DETECTED · CRCLON</span>
                  <span id="guard-bps">+3,287 bps</span>
                </div>
                <div id="guard-amt" class="guard-amt">-$32.74 / $100</div>
                <div id="guard-desc" class="mint-meta" style="color:var(--ink);opacity:0.8">Thin pool dislocation vs global consensus. Switch to #1 liquid mint?</div>
                <button type="button" id="guard-toggle" class="guard-btn">Switch to #1 Mint (CRCLX) ↗</button>
              </div>
            </div>
          </div>

          <!-- Tile 3 (4 cols): Fake-OI Trap Filter -->
          <div class="bezel b-4 reveal" style="--d:40ms">
            <div class="bezel-core b-core">
              <span class="b-kicker">03 · FAKE-OI FILTER</span>
              <h3 class="b-title">Real depth. Zero wash noise.</h3>
              <p class="b-copy">Excludes perpetual venues printing millions in 24h volume atop tiny open interest before computing your mark.</p>
              <div id="trap-list" style="display:flex;flex-direction:column;gap:8px">
                <div class="trap-item"><span>Hotcoin Futures</span><span class="trap-tag">EXCLUDED</span></div>
                <div class="trap-item"><span>Bitrue Perps</span><span class="trap-tag">EXCLUDED</span></div>
                <div class="trap-item"><span>GMX V2 Solana</span><span class="trap-tag">EXCLUDED</span></div>
              </div>
            </div>
          </div>

          <!-- Tile 4 (4 cols): Native Seeker Hardware OS -->
          <div class="bezel b-4 reveal" style="--d:110ms">
            <div class="bezel-core b-core">
              <span class="b-kicker">04 · SOLANA SEEKER NATIVE</span>
              <h3 class="b-title">Built for your thumbprint.</h3>
              <p class="b-copy">1-tap Seed Vault Jupiter V0 swaps, Android Home Widget, Share Sheet resolver, SGT Pass, and live liquid + staked SKR.</p>
              <div class="pass-mini">
                <div class="pass-line"><span style="color:var(--lime)">● SGT VERIFIED SEEKER</span><span style="color:var(--sec)">MAINNET</span></div>
                <div class="pass-line" style="padding-top:6px;border-top:1px solid var(--line)"><span>SKR · STAKED</span><span style="color:var(--lime)">AUTO-DETECTED</span></div>
                <div class="pass-line"><span>SEED VAULT</span><span style="color:var(--ink)">1-TAP V0 SWAP</span></div>
              </div>
            </div>
          </div>

          <!-- Tile 5 (4 cols): Isolated CoinGecko API Pro Engine -->
          <div class="bezel b-4 reveal" style="--d:180ms">
            <div class="bezel-core b-core">
              <span class="b-kicker">05 · ZERO KEYS IN APK</span>
              <h3 class="b-title">Live 24/7 CoinGecko proxy.</h3>
              <p class="b-copy">Non-root Node 22 proxy behind Cloudflare Edge TLS. Inspect every live JSON feed directly:</p>
              <div class="ep-grid">
                <a class="ep-chip" href="/health">/health</a>
                <a class="ep-chip" href="/api/markets">/api/markets</a>
                <a class="ep-chip" href="/api/widget/summary">/api/widget/summary</a>
                <a class="ep-chip" href="/api/rwa/nvidia">/api/rwa/nvidia</a>
                <a class="ep-chip" href="/api/resolve?text=NVDAx">/api/resolve</a>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>`;
}
