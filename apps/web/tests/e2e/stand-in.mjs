// A stand-in for the database's REST API, so the browser tests have published records to look at.
// Made-up rows, in the shape lib/content/queries.ts expects; a view that is not listed is empty.
// Run by playwright.config.ts, or by hand: node tests/e2e/stand-in.mjs [port]
import { readFileSync } from "node:fs";
import { createServer } from "node:http";

const hi = JSON.parse(readFileSync(new URL("../../messages/hi.json", import.meta.url), "utf8"));
const DAY = "2026-12-01T06:00:00Z";
const pillar = { id: "pillar", slug: "test-pillar", status: "active", position: 1, spine: null, body: null, measures: [{ en: "Test measure", hi: hi.PillarPage.measure }] };
const project = {
  pillar_slug: "test-pillar", locale: "en", published_at: DAY, progress_percent: 25, location: { text: "Test district" }, summary: "Test project summary", body: { text: "Test problem" },
  plan: { text: "Test plan" }, unknowns: { text: "Test unknowns" }, community: null, participants: 12, start_date: "2026-12-01", measures: [{ en: "Test measure" }], outcomes: null, utilisation: null, shortfall_note: null, raised_paise: 100000,
};
const scheme = { state: "central", category: "Test category", fields: {}, summary: "Test scheme summary", source_name: "Test source", source_url: "https://example.org/", licence: "Test licence", fetched_at: DAY, verified_at: DAY, women_relevance: "women_only", is_stale: false, closes_on: null };
const tier = { project_id: "project", units: 1, unit_label: null, is_adjusted: false, adjustment_reason: null, adjusted_at: null };
const credential = { is_granted: false, public_note: null, value: null, granted_at: null, certificate_path: null };

const VIEWS = {
  pillars_public: [
    { ...pillar, locale: "en", title: "Test pillar", summary: "Test pillar summary" },
    { ...pillar, locale: "hi", title: hi.Shell.footer.womensIndependence, summary: hi.WorkPage.step1Text },
  ],
  // English only, so the Hindi pages show their fallback.
  projects_public: [
    { ...project, id: "project", slug: "test-project", status: "active", is_featured: true, title: "Test project" },
    { ...project, id: "project-2", slug: "test-project-2", status: "completed", is_featured: false, title: "Test completed project" },
  ],
  project_objectives_public: [{ id: "objective", project_id: "project", position: 1, body: { en: "Test objective" }, locked_at: DAY }],
  project_cost_lines_public: [{ id: "cost", project_id: "project", position: 1, label: { en: "Test cost" }, unit_label: null, unit_cost_paise: 250000, quantity: 4, note: null }],
  giving_tiers_public: [
    { ...tier, id: "tier-1", position: 1, label: { en: "Test material" }, amount_paise: 250000 },
    { ...tier, id: "tier-2", position: 2, label: { en: "Test batch" }, amount_paise: 1000000 },
  ],
  articles_public: [
    { id: "article", slug: "test-article", locale: "en", kind: "guide", read_minutes: 3, related_article_ids: [], published_at: DAY, updated_at: DAY, title: "Test article", summary: "Test article summary", toc: null,
      body: { text: "Test paragraph.\n\n## Test heading\n\nTest paragraph." }, sources: [{ title: "Test source", url: "https://example.org/" }], topic: "Test topic", side_note: null },
  ],
  schemes_public: [
    { ...scheme, id: "scheme", slug: "test-scheme", title: "Test open scheme", status: "open" },
    { ...scheme, id: "scheme-2", slug: "test-scheme-2", title: "Test closed scheme", status: "shut" },
  ],
  organisation_record_public: [{ legal_name: null, legal_form: null, registered_address: { en: "Test address" }, contacts: [{ role: "Test role", name: "Test person", email: "test@example.org", phone: "", designation: "" }], track_record: null, states_of_operation: ["Test state"] }],
  credentials_public: [
    { ...credential, key: "cin", is_granted: true, value: "TEST-CIN", granted_at: "2026-12-01" },
    { ...credential, key: "80g", public_note: { en: "Test note" } },
    { ...credential, key: "pan" },
  ],
  metrics_public: [{ key: "districts", label: null, value: 2, unit: null, source_name: "Test source", source_url: null, verified_at: "2026-12-01" }],
  team_members_public: [{ id: "person", name: "Test person", role: { en: "Test role" }, credential_line: null, declared_interests: null, is_grievance_officer: false, position: 1, photo_path: null }],
  values_public: [{ id: "value", title: { en: "Test value" }, description: { en: "Test description" }, position: 1 }],
  documents_public: [{ id: "document", kind: "policy", title: { en: "Test policy" }, period: null, file_path: "test.pdf" }],
  unproven_claims_public: [{ id: "claim", claim: { en: "Test claim" }, why: null, position: 1, expected_by: null }],
  curated_questions_public: [{ id: "question", question: { en: "Test question" }, answer: { en: "Test answer" }, position: 1, scheme_count: 1, article_count: 0, updated_at: DAY }],
};

/** The two filters that decide which record is found: column=eq.value and column=in.(a,b). */
const matches = (row, [column, filter]) => {
  const [, op, value] = /^(eq|in)\.(.*)$/.exec(filter) ?? [];
  if (!op || !(column in row)) return true;
  return (op === "eq" ? [value] : value.slice(1, -1).split(",")).includes(String(row[column]));
};

const port = Number(process.argv[2] ?? 3172);
createServer((req, res) => {
  const { pathname, searchParams } = new URL(req.url, "http://localhost");
  const view = req.method === "GET" && /^\/rest\/v1\/(\w+)$/.exec(pathname)?.[1];
  res.writeHead(view || pathname === "/" ? 200 : 404, { "content-type": "application/json" });
  res.end(JSON.stringify(view ? (VIEWS[view] ?? []).filter((row) => [...searchParams].every((f) => matches(row, f))) : {}));
}).listen(port);
