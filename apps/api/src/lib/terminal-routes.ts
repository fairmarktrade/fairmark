import { readFileSync } from "node:fs";
import type { Hono } from "hono";
import { renderTerminal } from "../web/shell.js";

export function registerTerminal(app: Hono) {
  app.get("/font-licenses.txt", (c) => c.text(readFileSync("public/font-licenses.txt", "utf8")));
  const js = readFileSync("dist/terminal.js", "utf8");
  const css = readFileSync("dist/terminal.css", "utf8");
  for (const path of ["/", "/developers"] as const) {
    const html = renderTerminal(path);
    app.get(path, (c) => {
      c.header(
        "Content-Security-Policy",
        "default-src 'self'; script-src 'self'; style-src 'self'; font-src 'self' data:; img-src 'self' https://coin-images.coingecko.com; object-src 'none'; frame-ancestors 'none'; base-uri 'none'",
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
