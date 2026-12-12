// Shared copy for both looks of the Vela landing page; only the components differ
export type Billing = "monthly" | "yearly";

export interface Plan {
  name: string;
  blurb: string;
  price: Record<Billing, number>;
  features: string[];
  cta: string;
  featured?: boolean;
}

export interface Feature {
  title: string;
  body: string;
  stat: { value: string; label: string };
}

export const BRAND = "Vela";

export const NAV = ["Product", "Pricing", "Security", "Company"];

export const HERO = {
  eyebrow: "Instant USDC payouts are live",
  title: "Money moves the moment you do",
  body: "Vela is the business account for teams that pay people everywhere. Bank transfers and stablecoin payouts from one balance, with fees you can read in a single line.",
  email: "Work email",
  primary: "Open an account",
  secondary: "Talk to sales",
  done: "Check your inbox",
  note: "No setup fee. Takes about four minutes.",
};

export const BALANCES = [
  { code: "USD", amount: "48,210.55", change: "+2.4%" },
  { code: "EUR", amount: "12,904.10", change: "+0.8%" },
  { code: "USDC", amount: "9,300.00", change: "+11.2%" },
];

export const TRANSFER = {
  to: "Maya Chen",
  initials: "MC",
  amount: "$1,250.00",
  rows: (sent: boolean): [string, string][] => [
    ["From", "Everyday ·· 4821"],
    [sent ? "Arrived" : "Arrives", sent ? "9:41 AM" : "In seconds"],
    ["Fee", "Free"],
    ["Note", "Studio rent"],
  ],
};

export const CRYPTO = { amount: "11.054 USDC", to: "To HTjz...sUjs" };

export const FEATURES: Feature[] = [
  {
    title: "Transfers that land in seconds",
    body: "Domestic and SEPA transfers settle while your recipient is still on the call. Every payment shows when it will arrive before you confirm.",
    stat: { value: "8.2s", label: "median arrival" },
  },
  {
    title: "One balance, three rails",
    body: "Hold USD, EUR and USDC side by side. Pay by bank or onchain from the same screen and convert at the mid-market rate.",
    stat: { value: "0.1%", label: "conversion fee" },
  },
  {
    title: "Approvals without the chase",
    body: "Set a limit once. Payments above it wait for a second person, who approves from a notification in one tap.",
    stat: { value: "2 taps", label: "to approve" },
  },
];

export const RULE = { title: "Require approval", detail: "For payments over $5,000" };

export const PRICING = {
  title: "Pricing that fits on a receipt",
  body: "Every plan includes free domestic transfers and USDC payouts.",
  yearlyNote: "2 months free",
};

export const PLANS: Plan[] = [
  {
    name: "Starter",
    blurb: "For freelancers and new companies",
    price: { monthly: 0, yearly: 0 },
    features: ["2 team members", "Free domestic transfers", "USDC payouts up to $10k a month"],
    cta: "Start free",
  },
  {
    name: "Growth",
    blurb: "For teams paying people every week",
    price: { monthly: 29, yearly: 24 },
    features: ["10 team members", "Approval rules", "Batch payouts from CSV", "Accounting sync"],
    cta: "Choose Growth",
    featured: true,
  },
  {
    name: "Scale",
    blurb: "For finance teams with real volume",
    price: { monthly: 99, yearly: 82 },
    features: ["Unlimited members", "Custom roles and limits", "Dedicated account manager", "99.99% uptime SLA"],
    cta: "Talk to sales",
  },
];

export const QUOTE = {
  text: "We pay 140 contractors in 19 countries. Payroll day used to take an afternoon, now it is a CSV and a coffee.",
  name: "Priya Raman",
  role: "Head of Finance, Northwind Studio",
  initials: "PR",
};

export const FAQ: { q: string; a: string }[] = [
  { q: "How fast do transfers arrive?", a: "Domestic and SEPA Instant transfers arrive in seconds. Other bank transfers arrive the same business day, and the app tells you which one applies before you send." },
  { q: "Where is my money held?", a: "Cash balances sit with our partner banks in segregated accounts. USDC is held one to one in custody accounts that are audited monthly." },
  { q: "Can I pay people who do not use Vela?", a: "Yes. Send to any bank account or wallet address. Recipients get an email with the arrival time and do not need an account." },
  { q: "What does it cost to leave?", a: "Nothing. Export your statements and close the account from settings at any time." },
];

export const FOOTER = {
  columns: [
    { title: "Product", links: ["Transfers", "Payouts", "Cards", "API"] },
    { title: "Company", links: ["About", "Careers", "Press"] },
    { title: "Legal", links: ["Privacy", "Terms", "Licenses"] },
  ],
  legal: "© 2026 Vela Payments, Inc. Banking services provided by partner banks, Member FDIC.",
};

export const price = (p: Plan, b: Billing) => (p.price[b] === 0 ? "$0" : `$${p.price[b]}`);
