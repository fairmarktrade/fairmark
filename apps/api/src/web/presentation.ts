import type { Snapshot } from "./state.js";
import { renderChart } from "./chart.js";
import {
  comparisonRows,
  marketHeader,
  receipt,
  sizeRows,
  venueRows,
  escape,
  short,
} from "./views.js";

// The terminal is a public display. Keep numerical provider responses on the server.
export function renderOrder(s: Snapshot) {
  const b = s.book;
  const units = b.mark
    ? (s.order.sizeUsd / b.mark).toLocaleString("en-US", { maximumSignificantDigits: 6 }) + " units"
    : "";
  return `<article data-selected="${escape(s.selected?.mint)}" data-market="${escape(b.id)}" data-name="${escape(b.name)}" data-symbol="${escape(b.symbol)}" data-type="${escape(b.type)}">
  <template id="instrument">${marketHeader(s, false)}</template>
  <template id="receipt">${receipt(s)}</template>
  <template id="issuers">${comparisonRows(s)}</template>
  <template id="venues">${venueRows(s)}</template>
  <template id="sizes">${sizeRows(s)}</template>
  ${[1, 3, 7].map((d) => `<template id="days-${d}">${renderChart(b.sparkline, d, b.mark)}</template>`).join("")}
  <span id="session">${escape(b.session.label)} · ${escape(b.session.etTimeLabel)}</span>
  <span id="mintCount">${b.totalMints}</span>
  <span id="venueCount">${b.venues}</span>
  <span id="units">${units}</span>
  <select>${[...b.listings, ...b.otherMints].map((m) => `<option value="${escape(m.mint)}">${escape(m.symbol)} · ${escape(m.issuer)} · ${short(m.mint)}</option>`).join("")}</select>
  <footer>Data by Coingecko API · GeckoTerminal · FairMark estimates</footer>
  </article>`;
}
