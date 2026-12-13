import { createHash } from "node:crypto";
import { readFileSync, readdirSync } from "node:fs";
import type { Hono } from "hono";
import { renderTerminal } from "../web/shell.js";

export function registerTerminal(app: Hono) {
  app.get("/font-licenses.txt", (c) => c.text(readFileSync("public/font-licenses.txt", "utf8")));
  const js = readFileSync("dist/terminal.js", "utf8");
  const css = readFileSync("dist/terminal.css", "utf8");
  const revision = createHash("sha256").update(js).update(css).digest("hex").slice(0, 16);
  const wc = process.env.WALLETCONNECT_PROJECT_ID ?? "";
  const mobile = /^[a-f0-9]{32}$/i.test(wc);
  for (const name of readdirSync("dist").filter((n) => /^wallet-[A-Z0-9]+\.js$/.test(n))) {
    app.get("/" + name, (c) =>
      c.body(readFileSync("dist/" + name), 200, {
        "content-type": "text/javascript",
        "cache-control": "public,max-age=31536000,immutable",
      }),
    );
  }
  for (const path of ["/", "/developers"] as const) {
    const html = renderTerminal(path, revision, process.env.FAIRMARK_INSTALL_WALLET).replace(
      "<body ",
      mobile ? '<body data-project="' + wc + '" ' : "<body ",
    );
    app.get(path, (c) => {
      c.header(
        "Content-Security-Policy",
        "default-src 'self'; script-src 'self'; connect-src 'self' https://api.mainnet-beta.solana.com " +
          (mobile
            ? "https://*.walletconnect.com wss://*.walletconnect.com https://*.walletconnect.org wss://*.walletconnect.org https://*.reown.com"
            : "") +
          "; style-src 'self' " +
          (mobile ? "'unsafe-inline'" : "") +
          "; font-src 'self' data:; img-src 'self' data: https://coin-images.coingecko.com; object-src 'none'; frame-ancestors 'none'; base-uri 'none'",
      );
      c.header("Referrer-Policy", "no-referrer");
      c.header("Cache-Control", "no-cache");
      return c.html(html);
    });
  }
  app.get("/terminal.js", (c) =>
    c.body(js, 200, {
      "content-type": "text/javascript; charset=utf-8",
      "cache-control": "no-cache",
    }),
  );
  app.get("/terminal.css", (c) =>
    c.body(css, 200, { "content-type": "text/css; charset=utf-8", "cache-control": "no-cache" }),
  );
}
