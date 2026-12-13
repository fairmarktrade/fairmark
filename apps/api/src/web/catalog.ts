import { type Market, favorites, request, store } from "./state.js";
import { errorView, marketRows, pending } from "./views.js";

export function catalog(
  select: (id: string) => void,
  current: () => string,
  notice: (msg: string) => void,
) {
  const panel = document.querySelector<HTMLElement>("#catalog")!;
  const search = document.querySelector<HTMLInputElement>("#search")!;
  const list = document.querySelector<HTMLElement>("#markets")!;
  const watch = document.querySelector<HTMLButtonElement>("#watch")!;
  let all: Market[] = [],
    extra: Market[] = [],
    stars = favorites();
  let type = "all",
    onlyStars = false,
    loading = true,
    failed = false,
    searching = false;
  let timer = 0,
    controller: AbortController | undefined;
  let fetchedAt = 0;
  let active: Market | undefined;
  const watched = (id: string) => stars.some((s) => s.id === id);
  const items = () => [
    ...new Map(
      [...stars, ...extra, ...all, ...(active ? [active] : [])].map((m) => [m.id, m]),
    ).values(),
  ];
  function render() {
    const filter = search.value.trim().toLowerCase().replace(/^\$/, "");
    const rows = [
      ...all,
      ...[...extra, ...stars, ...(active ? [active] : [])].filter(
        (m) => !all.some((a) => a.id === m.id),
      ),
    ];
    const visible = [...new Map(rows.map((m) => [m.id, m])).values()].filter(
      (m) =>
        (!onlyStars || watched(m.id)) &&
        (type === "all" || type === m.assetType) &&
        (!filter || [m.name, m.id, m.symbol].some((v) => v.toLowerCase().includes(filter))),
    );
    list.innerHTML = loading
      ? pending("Loading markets")
      : failed && !visible.length
        ? errorView("Market list unavailable.") + '<button id="retry-list">Retry markets</button>'
        : searching && !visible.length
          ? pending("Searching catalog")
          : marketRows(visible, stars, current());
    document.querySelector("#catalog-status")!.textContent = searching
      ? "Searching all markets…"
      : onlyStars
        ? "Saved on this device"
        : filter
          ? visible.length + " results"
          : "Top " + all.length + " · Search full catalog";
    watch.setAttribute("aria-pressed", String(onlyStars));
    document
      .querySelectorAll<HTMLElement>("[data-filter]")
      .forEach((b) => b.setAttribute("aria-pressed", String(type === b.dataset.filter)));
  }
  async function load() {
    loading = true;
    render();
    try {
      all = (await request<{ markets: Market[] }>("/api/markets")).markets;
      fetchedAt = Date.now();
      failed = false;
    } catch {
      failed = true;
    }
    loading = false;
    render();
  }
  search.oninput = () => {
    clearTimeout(timer);
    controller?.abort();
    extra = [];
    const query = search.value.trim();
    searching = query.length >= 2;
    list.scrollTop = 0;
    render();
    if (!searching) return;
    const signal = (controller = new AbortController()).signal;
    timer = window.setTimeout(async () => {
      try {
        const data = await request<{ candidates: (Market & { asset_type: string })[] }>(
          "/api/resolve?text=" + encodeURIComponent(query),
          undefined,
          signal,
        );
        if (!signal.aborted)
          extra = data.candidates.map((m) => ({
            ...m,
            symbol: m.symbol.toUpperCase(),
            assetType: m.asset_type,
          }));
      } catch {
        if (!signal.aborted) notice("Full search unavailable. Showing cached matches.");
      }
      if (!signal.aborted) {
        searching = false;
        render();
      }
    }, 280);
  };
  function close() {
    panel.classList.remove("open");
    document.body.classList.remove("browsing");
  }
  function open() {
    if (window.innerWidth > 1090) {
      search.focus();
      return;
    }
    panel.classList.add("open");
    document.body.classList.add("browsing");
    search.focus();
  }
  document.querySelector<HTMLButtonElement>("#browse")!.onclick = open;
  document.querySelector<HTMLButtonElement>("#dismiss")!.onclick = close;
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") close();
    if (
      event.key === "/" &&
      !document.querySelector("dialog[open]") &&
      !(event.target as Element).matches("input,textarea,select")
    ) {
      event.preventDefault();
      open();
    }
  });
  document.addEventListener("click", (event) => {
    const button = (event.target as Element).closest("button");
    if (!button) return;
    const { market, favorite, filter } = button.dataset;
    if (button.id === "retry-list") void load();
    if (button === watch) {
      onlyStars = !onlyStars;
      list.scrollTop = 0;
      render();
    }
    if (filter) {
      type = filter;
      list.scrollTop = 0;
      render();
    }
    if (market) {
      close();
      select(market);
      render();
    }
    if (favorite) {
      const m = items().find((row) => row.id === favorite);
      if (watched(favorite)) stars = stars.filter((row) => row.id !== favorite);
      else if (m)
        stars = [
          { id: m.id, name: m.name, symbol: m.symbol, assetType: m.assetType },
          ...stars,
        ].slice(0, 100);
      if (!store("stars", stars)) notice("Watchlist available for this session only.");
      render();
      const target = document.querySelector("#instrument .star");
      target?.setAttribute("aria-pressed", String(watched(current())));
      if (target && m && favorite === current())
        target.setAttribute("aria-label", (watched(favorite) ? "Unwatch " : "Watch ") + m.symbol);
    }
  });
  void load();
  return {
    render,
    watched,
    register(m: Market) {
      active = m;
      if (fetchedAt && !loading && Date.now() - fetchedAt >= 90000) void load();
      render();
    },
  };
}
