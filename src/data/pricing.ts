import { GROVE_COLLECTIONS } from './groveCollections';

/**
 * Pricing data — single source of truth for the /pricing page.
 *
 * One Lumecon platform, four public plans — Seed, the free tier,
 * then Sprout, Sapling and Tree — plus Cedar Grove, which is sold on
 * its own. Tier ids ('free' | 'sprout' | 'sapling' | 'tree') match the
 * product's tier vocabulary (server/lib/tierCapabilities.js in the Team
 * App), so the signup handoff (/signup?tier=sprout) and the product
 * agree on plan identity end to end. Seed's display name is marketing;
 * its id stays 'free' everywhere machines read it.
 *
 * Seed shows the direct-effects preview on the results page (indirect,
 * induced and total unlock on any paid plan, exports too) — the gating
 * itself lives server-side in the product; see
 * docs/seed-tier-spec.md for the contract.
 *
 * What each thing is, because the three Cedar AI names are easy to blur:
 *
 *   Cedar AI          the AI economic analyst. In every plan, including the
 *                  free account. It reads what you already have, tells
 *                  you what the data will support and where the gaps
 *                  are, learns how you work and offers interpretation,
 *                  so the analysis is not done alone.
 *   Cedar Commons  the shared project workspace. Sapling and up.
 *   Cedar Grove    the living evidence base for an organization's economy:
 *                  Lumecon's proprietary datasets. Sold on its own for
 *                  $2,500 with unlimited users, and included in Tree.
 *
 * The page is deliberately pricing and an FAQ. Everything the page used
 * to argue in prose sections (why it costs less, why complexity is
 * free, why the prices are public, how consultants license it) is an
 * FAQ answer now: one sentence to click, the reasoning behind it. The
 * rest of the site is where the product gets explained.
 */

export interface Plan {
  id: 'free' | 'sprout' | 'sapling' | 'tree';
  name: 'Seed' | 'Sprout' | 'Sapling' | 'Tree';
  priceAnnual: number;
  price: string;
  period: string;
  /** The one-sentence identity: "I / we / our organization ..." */
  audience: string;
  tagline: string;
  users: string;
  featured?: boolean;
  /**
   * Licensed for work delivered to someone else's organization. The
   * plan cards carry this as a small marker rather than the page
   * carrying a consultant band: a consultancy or a partner org reading
   * the cards can see which plans cover client work without reading a
   * paragraph about it.
   */
  clientWork?: boolean;
  ctaLabel: string;
  ctaHref: string;
}

/**
 * Seed, the free account, is a real plan with a card and a table
 * column on /pricing — but it is deliberately NOT in PLANS: choose-plan
 * and checkout iterate PLANS as the purchasable tiers, and Seed never
 * passes through checkout (signup?tier=free is its whole flow).
 */
export const SEED: Plan = {
  id: 'free',
  name: 'Seed',
  priceAnnual: 0,
  price: '$0',
  period: '/ year',
  audience: 'Evaluate Lumecon before paying.',
  tagline:
    'Request free Seed access during the private beta. Once admitted, bring your documents, work with Cedar AI, build an analysis and see direct effects. Full results unlock on a paid plan.',
  users: '1 user',
  ctaLabel: 'Request Seed access',
  ctaHref: '/signup?tier=free',
};

export const PLANS: Plan[] = [
  {
    id: 'sprout',
    name: 'Sprout',
    priceAnnual: 1000,
    price: '$1,000',
    period: '/ year',
    audience: 'For an individual analyst.',
    tagline:
      'Cedar Impact in full, with Cedar AI, unlimited analyses and every supported U.S. geography.',
    users: '1 user',
    ctaLabel: 'Request Sprout access',
    ctaHref: '/signup?tier=sprout',
  },
  {
    id: 'sapling',
    name: 'Sapling',
    priceAnnual: 2500,
    price: '$2,500',
    period: '/ year',
    audience: 'For a team, or a consultancy serving clients.',
    tagline:
      'Everything in Sprout, plus Cedar Commons, the shared project workspace: project notes, data collection and outside collaborators.',
    users: 'Up to 10 users',
    featured: true,
    clientWork: true,
    ctaLabel: 'Request Sapling access',
    ctaHref: '/signup?tier=sapling',
  },
  {
    id: 'tree',
    name: 'Tree',
    priceAnnual: 7500,
    price: '$7,500',
    period: '/ year',
    audience: 'For a whole organization.',
    tagline:
      'Everything in Sapling, plus Cedar Grove, the evidence base for your organization’s economy, organizational context and Cedar AI calibration across the organization.',
    users: 'Unlimited users in one organization',
    clientWork: true,
    ctaLabel: 'Request Tree access',
    ctaHref: '/signup?tier=tree',
  },
];

/**
 * The marker the cards show, and the lines that explain it.
 *
 * Two levels, not one entry point. A consultancy that fits inside ten
 * seats is a Sapling; one past ten is a Tree. Naming both on the page
 * matters because the old single sentence ("start at Sapling") read as
 * a floor with nothing above it, and a forty-person firm had to infer
 * the rest from the users row.
 *
 * Institutions are the same size argument reached from the other side.
 * A university, a bank, a CDFI or an agency is over ten people before
 * it starts, so the seat-counting is theoretical and the license is
 * Tree. They are named rather than covered by "organization-wide use",
 * because a customer should be able to find themselves on the page
 * instead of working out which abstraction they fall under.
 */
export const CLIENT_WORK = {
  chip: 'Client work',
  /**
   * Price-neutral, and it has to stay that way.
   *
   * Codex, on this pull request: `/why-lumecon` renders this note and then
   * appends `at {SAPLING.price} a year`. When the note was one sentence about
   * Sapling that read correctly. Once it grew a second sentence ending on
   * **Tree**, the page rendered "...is Tree, where seats are unlimited across
   * the organization, at $2,500 a year" — Sapling's price attached to Tree's
   * sentence, and Tree is $7,500. A materially wrong price on a live page,
   * from a copy edit two files away.
   *
   * So no price belongs in this string. A consumer that wants prices reads
   * them off the plans, per tier, which is what `/why-lumecon` now does.
   */
  note: 'Client work is licensed at two levels: Sapling for a consultancy working within ten seats, reassigned as engagements change, and Tree for one past ten. An organization-wide license — a university, bank, CDFI or agency — is Tree, where seats are unlimited across the organization.',
};

/**
 * Cedar Grove, sold on its own. It is the data, not the model: no
 * economic engine, no Cedar Commons, unlimited people inside your
 * organization. Included at no extra cost in Tree.
 */
export const CEDAR_GROVE = {
  name: 'Cedar Grove',
  kicker: 'Standalone subscription',
  price: '$2,500',
  period: '/ year',
  users: 'Unlimited users in one organization',
  headline: 'The living evidence base for your organization’s economy.',
  body: 'Cedar Grove connects maintained public data, the fifteen Lumecon collections and the records your organization governs. Every finding stays connected to its source, geography, method, vintage and limits, and every figure can be checked, cited and reproduced. License it on its own with unlimited users, or receive the same Grove with Tree, which adds Cedar Impact and Cedar Commons; that is the whole difference between the two prices.',
  bullets: [
    'Evidence coverage: direct, proxy, organization data, missing',
    'Evidence records, evidence sheets and reproducibility bundles',
    'Unlimited teammates in one organization',
  ],
  ctaLabel: 'Request Grove',
  ctaHref: '/signup?product=cedar-grove',
  pageHref: '/cedar-grove',
  /**
   * The Lumecon collections a Grove carries: the fifteen Lumecon
   * collections, read from the registry in `groveCollections.ts`, which
   * names them as the Lumecon catalog does. A collection is added
   * there when the Cedar AI workspace rules it ready; the note covers what
   * arrives during a term.
   */
  proprietaryNote:
    'Your subscription includes every Lumecon collection available in Cedar Grove during your term, and each new collection as it is released.',
  proprietaryDatasets: GROVE_COLLECTIONS.map((c) => ({ name: c.name, blurb: c.contributes })),
};

/** The readable detail table. `values` align with [SEED, ...PLANS] order. */
export interface PlanRow {
  label: string;
  values: [string, string, string, string];
}

export const PLAN_TABLE_ROWS: PlanRow[] = [
  { label: 'Annual price', values: ['$0 / year', '$1,000', '$2,500', '$7,500'] },
  { label: 'Users', values: ['1', '1', 'Up to 10', 'Unlimited users in one organization'] },
  {
    label: 'Cedar Impact',
    values: ['Unlimited projects and analyses on the full economic model', 'Same', 'Same', 'Same'],
  },
  {
    label: 'Results',
    values: [
      'Direct effects, on the real results page. Indirect, induced and total unlock on any paid plan.',
      'Complete: direct, indirect, induced and total impact, with tax impacts',
      'Same',
      'Same',
    ],
  },
  {
    label: 'Exports',
    values: ['Not included', 'Workbook (XLSX), CSV tables and printable summary', 'Same', 'Same'],
  },
  {
    label: 'U.S. geographies',
    values: ['Every supported geography, with no add-ons', 'Same', 'Same', 'Same'],
  },
  {
    label: 'Historical analysis',
    values: ['2009 to 2025, where the underlying data support it', 'Same', 'Same', 'Same'],
  },
  {
    label: 'Cedar AI',
    values: [
      'Included',
      'Included',
      'Included for every collaborator',
      'Included, with organizational context and calibration',
    ],
  },
  {
    label: 'Cedar Commons',
    values: [
      'Not included',
      'Not included',
      'Included. Shared projects, project notes, data collection and outside collaborators.',
      'Included across the organization.',
    ],
  },
  {
    label: 'Cedar Grove',
    values: [
      'Sold separately, $2,500',
      'Sold separately, $2,500',
      'Sold separately, $2,500',
      'Included. Harmonized public data and Lumecon’s proprietary datasets.',
    ],
  },
  {
    label: 'Client work',
    values: [
      'Evaluation only',
      'Your own organization',
      'Included, up to 10 seats',
      'Included, unlimited seats',
    ],
  },
];

/**
 * The FAQ carries the page. Each question is one sentence you can read
 * without opening it, and the answer behind it is the argument the page
 * used to make in a full-width section.
 */
export interface PricingFaq {
  q: string;
  a: string[];
}

export const PRICING_FAQ: PricingFaq[] = [
  {
    q: 'How is Lumecon priced?',
    a: [
      'Lumecon uses flat annual plans rather than charging separately for each analysis or supported geography. The surrounding work still matters: integrating data, regionalizing the model, documenting assumptions and maintaining the workflow.',
      'The same underlying model and data foundation run on every paid plan. Our public methodology explains how analyses are built.',
    ],
  },
  {
    q: 'Does every paid plan use the same economic model?',
    a: [
      'Yes. Every paid plan runs the same Lumecon economic model on the same data foundation. Higher plans add collaboration, organizational data capabilities and scale.',
    ],
  },
  {
    q: 'Why don’t complicated analyses cost more?',
    a: [
      'Lumecon prices access by plan rather than by analysis complexity. Supported geographies, years, projects and scenarios do not create separate fees.',
    ],
  },
  {
    q: 'Why are your prices public?',
    a: [
      'Because you should be able to tell whether software fits your budget without sitting through a sales process. We also spend less selling the platform and more improving it, which is why the price sits on this page instead of behind a call.',
    ],
  },
  {
    q: 'Can I actually try Lumecon before paying?',
    a: [
      'Yes. Request Seed access during the private beta. When your place is ready, you can bring your documents, work with Cedar AI, build an analysis end to end and see direct effects on the real results page. Indirect, induced and total impact, and exports, unlock on a paid plan.',
      'Access opens in waves. There is no credit card or obligation.',
    ],
  },
  {
    q: 'Can I use Lumecon for client work?',
    a: [
      'Yes, at two levels, and the only question is how many of you there are.',
      'Sapling is the consultancy that fits inside ten seats. Cedar Commons doubles as a client intake and project workspace: invite clients and collaborators to supply what an analysis needs, keep the project data together and manage the work in one place, and reassign the ten seats as engagements change.',
      'Tree is the consultancy past ten. Seats are unlimited across the firm, and it adds Cedar AI calibration and Cedar Grove — the same license an institution takes.',
    ],
  },
  {
    q: 'What is Cedar Grove, and why is it sold separately?',
    a: [
      'Cedar Grove is the living evidence base for your organization’s economy: maintained public data, Lumecon collections and the records you govern, with every finding connected to its source, geography, method, vintage and limits. It is useful without Cedar Impact, so you can license it on its own for $2,500 a year per organization with unlimited teammates, and it comes with Tree.',
    ],
  },
  {
    q: 'Couldn’t an economist just buy multipliers and do this themselves?',
    a: [
      'Yes. Experienced economists can perform many of these calculations themselves, and the arithmetic is rarely the hardest part.',
      'Lumecon handles the surrounding data engineering, regionalization, validation, documentation, maintenance and workflow, so economists spend more time exercising economic judgment.',
    ],
  },
  {
    q: 'Do you license Lumecon to universities, banks and CDFIs?',
    a: [
      'Yes, and it is Tree — the same organization-wide license every other Tree customer takes, not a separate license type. A university, a bank, a CDFI or a public agency is past ten people before it begins, so counting seats is theoretical — Tree makes them unlimited across the organization and adds Cedar Grove and Cedar AI calibration.',
      'One group inside an organization is a different purchase from the organization itself. A single faculty member or analyst is a Sprout; a department, research group or lending team that needs shared projects is a Sapling. Tree is for when the license belongs to the organization rather than to the people currently using it.',
    ],
  },
  {
    q: 'Can an individual researcher or faculty member buy Lumecon?',
    a: [
      'Yes. Sprout is priced so an individual analyst, faculty member or researcher can subscribe without an institutional procurement process. When a department or research group needs shared projects, Sapling adds Cedar Commons.',
    ],
  },
  {
    q: 'What happens when Lumecon improves?',
    a: [
      'When we improve a feature included in your plan, that improvement remains part of the plan. New capabilities may be associated with particular plans.',
      'The pricing page will identify which capabilities are included in each plan.',
    ],
  },
  {
    q: 'Do multi-year or prepaid commitments cost less?',
    a: [
      'Contact us to discuss multi-year or prepaid terms. Any approved discount and the price that applies will be stated before purchase.',
      'Renewal, cancellation and notice terms will be stated in your order form or subscription agreement.',
    ],
  },
];
