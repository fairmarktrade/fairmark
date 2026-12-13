import { escape } from "../web/views.js";

export const TERMS_URL = "https://fairmark.trade/terms";
export const TERMS_VERSION = "2026-12-13.4";
const date = "December 13, 2026";
const identity = "Published by Soona · com.fairmark.seeker";
const effective = `Version ${TERMS_VERSION} · Effective from ${date} on acceptance`;
const summary =
  "Trading can cost you your entire investment. FairMark checks are estimates. Verify the issuer, mint, units, fees and final wallet instructions independently. FairMark cannot undo a confirmed transfer.";
const resources: Record<string, Array<[string, string]>> = {
  agreement: [["Privacy Policy", "https://fairmark.trade/privacy"]],
  api: [["Order API documentation", "https://fairmark.trade/developers"]],
  data: [
    ["CoinGecko API Terms", "https://www.coingecko.com/en/api_terms"],
    ["Attribution guide", "https://brand.coingecko.com/resources/attribution-guide"],
  ],
  license: [
    ["Source license", "https://github.com/fairmarktrade/fairmark/blob/main/LICENSE"],
    ["Font licenses", "https://fairmark.trade/font-licenses.txt"],
  ],
  privacy: [["Privacy Policy", "https://fairmark.trade/privacy"]],
  contact: [
    ["Email Soona", "mailto:code@chainsona.dev"],
    ["Terms history", "https://github.com/fairmarktrade/fairmark/commits/main/TERMS.md"],
  ],
};

const clauses: Array<[id: string, title: string, ...paragraphs: string[]]> = [
  [
    "agreement",
    "Agreement and scope",
    "Soona publishes FairMark. In these terms, “we”, “our” and “us” mean Soona. The services include fairmark.trade, the trading terminal, developer tools, hosted APIs, the FairMark Seeker app (com.fairmark.seeker), widgets, alerts, share features and pilot tools that refer to these terms.",
    "Review these terms before using the services. You accept them when you select a button explicitly linked to agreement, submit an API request after notice that the request signifies agreement, or otherwise expressly agree. If you do not agree, do not use the services. Loading a preview does not authorize a transaction. You can review and correct your inputs before submitting a manual check and save a copy of these terms.",
    "If you act for an organization, you confirm that you have authority to bind it and use its wallets and information. The organization is responsible for use it authorizes. References to business users mean those acting for a trade, business or profession. We respect any broader consumer status the law gives you.",
  ],
  [
    "eligibility",
    "Eligibility and local restrictions",
    "You must be at least 18, of legal age where you live and able to enter a binding agreement. Use only services and assets that you may lawfully access. This includes restrictions based on residence, physical location, nationality, investor status, sanctions, export controls and the rules of issuers and venues.",
    "Do not act for a prohibited person or bypass eligibility, identity or geographic controls. Availability of a website, price, token, quote or wallet connection gives no permission to trade, hold or redeem an asset. Check applicable offering documents, required approvals and reporting obligations. You are responsible for calculating, reporting and paying your own taxes.",
  ],
  [
    "analysis",
    "Market information · Not Financial Advice",
    "FairMark provides software for comparing market data, testing scenarios, viewing public wallet activity and preparing swaps you choose. We do not assess your financial position, objectives, risk tolerance or suitability. A ranking, alert, output, example, support reply or link is neither a personalized recommendation nor an offer, solicitation, promise of return or instruction to buy, sell or hold.",
    "We do not manage portfolios, exercise trading discretion, take custody, act as your agent or fiduciary, or undertake a duty to find the best execution. We do not offer brokerage, exchange, investment advisory, legal, accounting or tax services. Make your own decisions and consult appropriately qualified independent advisers when needed.",
  ],
  [
    "estimates",
    "Order checks and data limits",
    "The Check order button and /api/v1/check endpoint run simulations. They neither place nor reserve orders. ALLOW means only that the model found no applicable threshold breach with the inputs it evaluated. WARN calls attention to detected risks. BLOCK can mean a limit failed or evidence was insufficient. A result is not a guarantee of safety, liquidity, suitability or execution. A successful HTTP response can include a blocked check.",
    "The reference uses selected perpetual markets. Charts can represent an aggregate across tokens. Either can diverge from an exchange price, issuer value or actual fill. A check may examine only some issuers, venues, pools or authority records. Symbols may collide. An excluded venue or risk flag reflects a rule and does not establish fraud or misconduct.",
    "The web model assumes balanced reserves and uses the fee you enter, which defaults to zero. Actual costs can differ because of concentrated liquidity, route selection, fees, network conditions, token conversions and price movement. A price gap or estimated saving is hypothetical. It may disappear or reverse. Past results do not predict future outcomes.",
    "Data can be cached, missing, delayed, manipulated or wrong. The checkedAt field gives the calculation time. Underlying observations may be older. Session labels can miss holidays, early closes, halts or issuer pauses. Watch, alerts and widgets can stop, miss a change or update late, especially when hidden, offline or suspended. A healthy API does not establish that inputs are current. Recheck independently before acting.",
  ],
  [
    "assets",
    "Tokenized assets and loss of value",
    "You can lose your entire investment. A token can confer different rights from the stock, fund, commodity or other asset it references. It may be a contractual or synthetic claim and may give no direct ownership, voting, dividend, redemption or insolvency protection. Two tokens with the same ticker or quantity may represent different exposure.",
    "Check the network, exact mint address, issuer, custodian, backing, decimals, multipliers, corporate actions, taxes, fees, transfer rules and redemption windows. Splits, reinvested distributions and rebasing may change the relationship between displayed and transferable units. Tokens may trade when underlying markets are closed. Prices may diverge sharply.",
    "Risks include issuer or custodian failure, suspension, dilution, freezing, counterfeit tokens, manipulation, loss of a stablecoin peg, thin liquidity, contract defects, network disruption and regulatory changes. Do not assume deposit insurance, investor compensation or any right of recovery applies.",
  ],
  [
    "wallets",
    "Wallets, swaps and public records",
    "You control your wallet. Keep devices, access permissions and recovery credentials secure. Never give us a private key, seed phrase or Seed Vault credential. Verify the source and signature of software you install. A custom proxy, unofficial build or compromised device can change what you see or sign.",
    "The web portfolio and history require a connected wallet. Blockchain data remains public and can be queried through the API. A connection or on-chain label does not verify identity, ownership or eligibility. CoinGecko balances and profit or loss estimates can omit assets or use incomplete cost data. Recent activity covers selected Jupiter swaps involving USDC and may include trades made outside FairMark. Browser receipts record quotes and signatures. They do not prove settlement or the amount received.",
    "The separate web swap tool lets you buy with USDC or sell for USDC on Solana mainnet. You choose the exact input amount. FairMark uses Jupiter Swap v2 instructions to build an unsigned transaction and simulates it before requesting wallet approval. Connecting, requesting a quote or simulating does not authorize a trade. Only approve signing and sending in your wallet if you intend to move real funds.",
    "Seeker may request quotes and unsigned swap instructions through Jupiter or other providers. Review each message and transaction in your wallet before approval, including the network, programs, recipient, assets, raw amounts, permissions, minimum received, slippage and priority fees. A higher slippage tolerance can allow you to receive less. Reject any request you do not understand. A successful simulation cannot guarantee execution or safety.",
    "Routes can change, expire, fail or execute at a worse price. Transaction ordering and other traders can affect execution. Network fees can apply even on failure. Check the transaction status on the correct network before retrying to avoid duplicate transfers. Devnet tests do not establish mainnet outcomes.",
    "Confirmed blockchain transactions generally cannot be undone. We cannot reverse a swap, recover keys, freeze funds or erase public records. A signed memo, shared proof or wallet label may expose information publicly and permanently. It does not certify value, identity, asset ownership, a completed trade or realized savings. Disconnecting or uninstalling does not revoke on-chain approvals.",
  ],
  [
    "fees",
    "Charges, third parties and the Desk pilot",
    "FairMark currently charges no fee for individual order checks. You are responsible for third-party costs you incur, including exchange, issuer, wallet, network, priority and routing fees, spreads and applicable taxes. Review actual charges before approval. A modeled fee of zero does not mean a transaction is free.",
    "Each completed web swap pays a platform fee of 10 basis points (0.10%) to the protocol treasury in USDC. The fee applies to the USDC input on a buy and the USDC output on a sell. The transaction includes a public revenue memo with an opaque reference. Network fees and any SOL required for account rent are separate.",
    "The Desk pilot is an invitation to discuss possible features and pricing. Sending an inquiry creates no subscription, payment obligation or commitment to deliver a feature. Any paid Desk service will require separate terms and affirmative agreement to its price, billing, cancellation and applicable refund conditions before charging.",
    "Wallets, issuers, exchanges, networks, aggregators, data providers, stores and other external services operate independently. Their terms, fees, eligibility checks and privacy practices may also apply. A link, logo, ranking or integration does not mean approval, partnership or endorsement. We cannot control their performance or resolve transactions on their behalf.",
  ],
  [
    "api",
    "API and developer responsibilities",
    "You may use documented endpoints for individual checks, including automation within published limits and internal analysis. The current order limit is 30 checks per minute per IP, shared with the web terminal. Respect published limits, Retry-After instructions and access controls. Public accessibility or the absence of an API key confers no additional rights.",
    "Validate inputs, returned units, timestamps, decision codes and errors. Treat missing data as unavailable. Provide appropriate oversight, failure handling and independent controls. Never use a FairMark result as the sole trigger for an irreversible action or represent a simulation as an executable quote, regulated benchmark or guaranteed price.",
    "If you build an integration, you are responsible for its security, lawful operation, notices, attribution and permissions. Preserve visible risk warnings and require equivalent protections from anyone using your integration. Obtain written authorization and all necessary provider rights before offering third parties a data service, republishing results at scale or reselling access. We do not promise a fixed schema, quota, latency or service level unless separately agreed.",
  ],
  [
    "data",
    "CoinGecko and market data rights",
    "Data by Coingecko API. The CoinGecko API is the property of CoinGecko. CoinGecko and its licensors retain their rights in the API and underlying data. FairMark calculates its own marks, estimates and labels. Soona assumes full responsibility and liability for offering the CoinGecko API as part of FairMark and for our disclosures and disclaimers about its use.",
    "To the fullest extent permitted by law, CoinGecko disclaims and is excluded from all liability for use of its API or any part of it through FairMark, including financial decisions, losses and outcomes. Soona alone is responsible for warnings to FairMark users about the nature, accuracy and limits of this data. CoinGecko does not advise you or guarantee FairMark’s calculations. Prices in volatile markets may change before you can act.",
    "Keep the displayed source credits and links with permitted displays. Respect the CoinGecko API Terms and attribution rules linked below. You may not extract, reconstruct, archive as a dataset, redistribute, syndicate, sublicense, sell or provide onward access to the underlying data or API, use it for advertising or model training, or remove attribution without applicable permissions. No rights beyond those we can lawfully grant pass to you.",
  ],
  [
    "conduct",
    "Acceptable use and security",
    "Do not use the services for fraud, money laundering, market manipulation, misleading promotions, impersonation, harassment, unlawful identification of wallet holders or violations of law or third-party rights. Do not misstate a result, conceal its limitations or imply that FairMark endorses an asset or integration.",
    "Do not interfere with operations, overload systems, evade limits, bypass access controls, obtain unauthorized access, distribute malicious code or scrape the service to recreate a feed. Protect credentials you control and notify us promptly of suspected misuse. Report suspected security flaws privately without accessing other users’ information. These restrictions preserve lawful interoperability, protected research and other rights that cannot be restricted.",
  ],
  [
    "license",
    "Software, content and feedback",
    "While you comply with these terms, we grant a limited, non-exclusive, non-transferable permission to use our hosted services and install official app releases on devices you control for your own or authorized internal use. Use built-in sharing features lawfully and retain context and attribution. Others may copy what you choose to share.",
    "FairMark software, designs, trademarks and original content remain with Soona or their respective rights holders. All Rights Reserved. Public source access permits inspection under the repository license. It does not by itself permit rehosting, commercial deployment, redistribution, modification or use of our branding. Separate licenses for third-party components and rights granted by law remain effective.",
    "You retain your rights in material you provide. Submit only information you have the right to supply. You authorize us to process it as necessary to provide the requested service. If you voluntarily send non-confidential suggestions, you permit us to use them worldwide, without payment, to improve FairMark. This permission does not override privacy rights.",
  ],
  [
    "privacy",
    "Privacy and record keeping",
    "Read the Privacy Policy linked below for details of local storage, API requests, wallet queries, caching and third-party processing. Searches and check inputs reach the service. Saved web settings are stored on your device. Replaying a saved setup makes a new request. Data may be lost if storage is cleared, limited or unavailable.",
    "Keep independent records needed for compliance, taxes or dispute resolution. FairMark is not a permanent archive. Avoid including personal, secret or confidential information in memos, shared proofs, support requests or other public material.",
  ],
  [
    "availability",
    "Service changes and suspension",
    "We may maintain, change, limit or discontinue features for security, compliance, data licensing, capacity, reliability or operational reasons. We may restrict or suspend access for a material breach, unlawful use, credible risk to others or a legal requirement. We aim to limit restrictions to what is reasonably necessary. Urgent action may precede notice. Where lawful and practicable, we will explain the restriction and offer a way to ask for review.",
    "You may stop using the services at any time. To end your use, stop integrations, disconnect wallets, revoke any separate permissions through the relevant provider and remove the app or local data as appropriate. On termination, permissions under these terms end. Rights already accrued and provisions concerning ownership, restricted data use, liability, existing claims and disputes continue to the extent relevant.",
  ],
  [
    "warranty",
    "Warranties and responsibility",
    "Subject to the protections below, FairMark is supplied as is and as available. To the extent lawful, we disclaim implied warranties of merchantability, fitness for a particular purpose, title and non-infringement. We do not warrant uninterrupted access, error-free software, complete coverage, accurate or timely results, compatibility, third-party acceptance, protection from every risk or any particular financial result.",
    "You decide whether to rely on information, authorize a transaction or use a third party. To the extent permitted by law, we are not responsible for losses caused independently of a breach or fault on our part, including market movements, your instructions, third-party failures and events beyond our reasonable control. We remain responsible where applicable law requires it.",
  ],
  [
    "liability",
    "Limits on liability and protected rights",
    "Nothing in these terms excludes or limits liability for fraud, deliberate misconduct, gross negligence, death or personal injury caused by negligence, or any other liability that cannot lawfully be restricted. These protections apply throughout these terms, including to third-party disclaimers. No provision removes mandatory consumer rights or remedies, including any rights to conformity, repair, withdrawal, termination, price reduction, reimbursement or compensation.",
    "If you are a consumer, we remain responsible as required by law for loss caused by our breach or failure to exercise legally required care. Where permitted, we exclude losses that were not reasonably foreseeable when the agreement was made. The additional business limits and indemnity below do not apply to consumers.",
    "Business users only. Subject to the exceptions above and to the extent lawful, Soona and its personnel and contributors are liable only for direct, reasonably foreseeable loss caused by our breach. We exclude indirect, incidental, special, consequential, exemplary or punitive damages and loss of profits, trading opportunities, expected savings, revenue, business, goodwill or data, whether claimed in contract, tort or otherwise. These limits do not remove an essential obligation or override a separately agreed remedy.",
  ],
  [
    "indemnity",
    "Business indemnity",
    "Business users only. To the extent permitted by law, you will reimburse Soona for reasonable, documented costs of defense, final damages and approved settlements on third-party claims to the extent caused by your unlawful use, material breach of the data or security restrictions, or infringement of third-party rights through your integration. This excludes the part caused by our own conduct.",
    "We will give prompt notice of a claim, reasonable cooperation and a meaningful opportunity to participate in the defense. Delay reduces the obligation to the extent it prejudices the defense. Neither party may impose an admission, payment or other obligation on the other by settlement without its written agreement.",
  ],
  [
    "updates",
    "Updates and other agreements",
    "We may revise these terms prospectively to reflect service changes, risks, legal requirements or provider obligations. We will publish a dated version, give reasonable advance notice of material changes where practicable, and provide any additional notice, opportunity to terminate or request for renewed agreement required by law. Changes will not retroactively alter accrued claims. If you disagree with new terms, stop using the affected service.",
    "These terms and any applicable written service agreement form the agreement on this subject. A separately agreed written term controls a conflict for the service it covers. Descriptive examples do not create performance guarantees. If a provision cannot be enforced, the rest continues where it can operate lawfully. Delay in enforcing a right does not waive it.",
  ],
  [
    "contact",
    "Complaints, law and disputes",
    "Contact Soona at code@chainsona.dev for questions, complaints, access reviews, rights requests or reports of misuse. Identify the feature, date, relevant version and requested resolution. Do not send private keys, seed phrases, access codes or sensitive identity documents. Contact your wallet or venue directly for urgent issues under its control.",
    "Applicable rules on governing law and jurisdiction determine which law and courts apply. You retain the consumer protections and choice of courts available to you under mandatory law, including in your home jurisdiction where applicable. You may contact a competent authority, use available consumer dispute resolution or go to a competent court. Contacting us first is optional and does not suspend legal deadlines.",
  ],
];
export function renderTermsMarkdown() {
  const blocks = [
    "# FairMark Terms of Use",
    identity,
    effective,
    `[Current terms](${TERMS_URL})`,
    summary,
  ];
  clauses.forEach(([id, title, ...paragraphs], i) => {
    blocks.push(`## ${i + 1}. ${title}`, ...paragraphs);
    for (const [label, href] of resources[id] ?? []) blocks.push(`[${label}](${href})`);
  });
  return blocks.join("\n\n") + "\n";
}

export function renderTermsBody() {
  const contents = clauses
    .map(([id, title]) => `<li><a href="#${id}">${escape(title)}</a></li>`)
    .join("");
  const sections = clauses
    .map(([id, title, ...paragraphs], i) => {
      const links = (resources[id] ?? [])
        .map(([label, href]) => `<a href="${escape(href)}">${escape(label)}</a>`)
        .join(" · ");
      return `<section id="${id}" aria-labelledby="heading-${id}">
      <h2 id="heading-${id}">${i + 1}. ${escape(title)}</h2>
      ${paragraphs.map((p) => `<p>${escape(p)}</p>`).join("")}
      ${links ? `<p class="terms-links">${links}</p>` : ""}
    </section>`;
    })
    .join("");
  return `<main class="wrap-narrow legal-wrap terms">
    <div class="eyebrow">LEGAL · FAIRMARK.TRADE</div>
    <h1>Terms of Use</h1>
    <p class="terms-meta">${escape(identity)}<br>${escape(effective)}</p>
    <p class="terms-risk">${escape(summary)}</p>
    <p class="terms-tools"><a href="/terms.md" download>Download terms (.md)</a> · <a href="/privacy">Privacy Policy</a> · <a href="#contact">Contact</a></p>
    <nav id="contents" aria-label="Terms of Use sections"><h2>Contents</h2><ol>${contents}</ol></nav>
    ${sections}
    <a class="terms-top" href="#contents">Back to contents ↑</a>
  </main>`;
}
