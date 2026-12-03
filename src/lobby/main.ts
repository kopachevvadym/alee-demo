import { applyTheme, formatCredits, listBrands, loadBrand, withBrand } from "../brand/load";
import { loadBalance, resetBalance } from "../brand/wallet";
import { multiplierTable, DIFFICULTIES, DIFFICULTY_ORDER } from "../core/difficulty";
import { bonusSvg, brandKitSvg, motifSvg, robotSvg } from "./art";
import { CATEGORIES, GAMES, type Category, type GameEntry } from "./games";
import { coin, icon, type IconName } from "./icons";

const $ = <T extends Element = HTMLElement>(sel: string) => document.querySelector<T>(sel)!;
const $$ = <T extends Element = HTMLElement>(sel: string) => [...document.querySelectorAll<T>(sel)];

const brand = loadBrand();
applyTheme(brand);
document.title = `${brand.name} — demo lobby`;

const studio = (s: string) => s.replace("{brand}", brand.name);
const topMultiplier = Math.max(...DIFFICULTY_ORDER.map((id) => multiplierTable(DIFFICULTIES[id], brand.game.rtp).at(-1)!));

/* ───────── branding & icons ───────── */
$$("[data-brand-name]").forEach((el) => (el.textContent = brand.logo.text));
$$("[data-brand-mark]").forEach((el) => (el.textContent = brand.logo.mark ?? ""));
$$("[data-currency]").forEach((el) => (el.textContent = brand.currencyLabel));
$$("[data-demo-notice]").forEach((el) => (el.textContent = brand.demoNotice));
$$<HTMLAnchorElement>("[data-brand-link]").forEach((a) => (a.href = withBrand("/")));
$$("[data-icon]").forEach((el) => (el.outerHTML = icon(el.dataset.icon as IconName)));
$$("[data-coin]").forEach((el) => (el.outerHTML = coin()));
$("[data-brand-links]").innerHTML = listBrands()
  .map((b) => `<a class="link" href="/?brand=${b.id}">${b.name}</a>`)
  .join(" · ");

/* ───────── wallet ───────── */
const showBalance = () => {
  const text = formatCredits(loadBalance(brand));
  $("[data-balance]").textContent = text;
  $("[data-balance-mirror]").textContent = `${text} ${brand.currencyLabel}`;
};
showBalance();
window.addEventListener("pageshow", showBalance); // back from the game via bfcache
$("[data-refill]").addEventListener("click", () => {
  resetBalance(brand);
  showBalance();
  snack(`Demo credits reset to ${formatCredits(brand.game.startingBalance)} ${brand.currencyLabel}`);
});

/* ───────── hero carousel ───────── */
interface Slide {
  kicker: string;
  title: string;
  text: string;
  primary: { label: string; href?: string; open?: string };
  secondary?: { label: string; href?: string; open?: string };
  stats?: [string, string][];
  art: string;
  glow: string;
}
const gameHref = withBrand("/game.html");
const slides: Slide[] = [
  {
    kicker: `${brand.name} Original`,
    title: brand.gameTitle,
    text: `Cross the street lane by lane. Multipliers up to ${Math.floor(topMultiplier)}×.`,
    primary: { label: "Play demo", href: gameHref },
    art: robotSvg(360, brand.colors),
    glow: "var(--c-primary)",
  },
  {
    kicker: "Simulated bonus",
    title: `+${formatCredits(brand.game.bonusAmount).replace(/\.00$/, "")} demo credits`,
    text: `Play ${brand.game.bonusAfterRounds} rounds to unlock it. Virtual credits only.`,
    primary: { label: "Try it", href: gameHref },
    art: bonusSvg(360, brand.colors),
    glow: "var(--c-accent)",
  },
  {
    kicker: "White-label",
    title: "One codebase, any brand",
    text: "Every colour, font and game setting comes from one JSON file.",
    primary: { label: "See brands", open: "about" },
    art: brandKitSvg(brand.colors),
    glow: "#8B7CFF",
  },
];

const action = (a: Slide["primary"], cls: string) =>
  a.href
    ? `<a class="${cls}" href="${a.href}">${cls.includes("gold") ? icon("play", 16) : ""}${a.label}</a>`
    : `<button class="${cls}" type="button" data-open="${a.open}">${a.label}</button>`;

const track = $("[data-hero-track]");
track.innerHTML = slides
  .map(
    (s, i) => `
  <article class="slide" style="--glow:${s.glow}" aria-roledescription="slide" aria-label="${i + 1} of ${slides.length}">
    <div class="slide-copy">
      <span class="kicker">${s.kicker}</span>
      <h1>${s.title}</h1>
      <p>${s.text}</p>
      <div class="slide-actions">${action(s.primary, "btn-gold")}${s.secondary ? action(s.secondary, "btn-ghost") : ""}</div>
      ${
        s.stats
          ? `<dl class="slide-stats">${s.stats.map(([v, l]) => `<div><dt>${l}</dt><dd>${v}</dd></div>`).join("")}</dl>`
          : ""
      }
    </div>
    <div class="slide-art">${s.art}</div>
  </article>`,
  )
  .join("");
const progress = $("[data-hero-dots]");
progress.innerHTML = slides.map((_, i) => `<button type="button" aria-label="Slide ${i + 1}" data-dot="${i}"><span></span></button>`).join("");

const SLIDE_MS = 7000;
let current = 0;
let auto = 0;
const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
function goTo(i: number) {
  current = (i + slides.length) % slides.length;
  track.style.transform = `translateX(-${current * 100}%)`;
  $("[data-hero-count]").textContent = `${current + 1}/${slides.length}`;
  $$("[data-dot]").forEach((d, j) => {
    d.classList.toggle("on", j === current);
    d.classList.toggle("done", j < current);
  });
  $$<HTMLElement>(".slide").forEach((s, j) => (s.inert = j !== current));
  progress.style.setProperty("--slide-ms", `${SLIDE_MS}ms`);
  clearInterval(auto);
  if (!reduceMotion) auto = window.setInterval(() => goTo(current + 1), SLIDE_MS);
}
$("[data-hero-prev]").addEventListener("click", () => goTo(current - 1));
$("[data-hero-next]").addEventListener("click", () => goTo(current + 1));
progress.addEventListener("click", (e) => {
  const d = (e.target as HTMLElement).closest<HTMLElement>("[data-dot]");
  if (d) goTo(Number(d.dataset.dot));
});
let startX: number | null = null;
track.addEventListener("pointerdown", (e) => (startX = e.clientX));
track.addEventListener("pointerup", (e) => {
  if (startX === null) return;
  const dx = e.clientX - startX;
  if (Math.abs(dx) > 50) goTo(current + (dx < 0 ? 1 : -1));
  startX = null;
});
goTo(0);

/* ───────── sidebar & tabs ───────── */
let category: Category | "all" = "all";
let query = "";

$("[data-side-nav]").innerHTML = CATEGORIES.map(
  (c) => `<li><button type="button" data-cat="${c.id}">${icon(c.icon)}${c.label}<span class="nav-count">${c.id === "all" ? GAMES.length : GAMES.filter((g) => g.category === c.id).length}</span></button></li>`,
).join("");
$("[data-tabs]").innerHTML = CATEGORIES.map(
  (c) => `<button type="button" role="tab" data-cat="${c.id}">${icon(c.icon, 18)}${c.label}</button>`,
).join("");

document.addEventListener("click", (e) => {
  const b = (e.target as HTMLElement).closest<HTMLElement>("[data-cat]");
  if (!b) return;
  category = b.dataset.cat as Category | "all";
  closeMenu();
  renderGames();
  if (b.closest("[data-side]")) $("[data-tabs]").scrollIntoView({ behavior: "smooth", block: "start" });
});
const searchInput = $<HTMLInputElement>("[data-search]");
searchInput.addEventListener("input", () => {
  query = searchInput.value.trim().toLowerCase();
  renderGames();
});
document.addEventListener("keydown", (e) => {
  if (e.key === "/" && document.activeElement !== searchInput && !document.querySelector("dialog[open]")) {
    e.preventDefault();
    searchInput.focus();
  }
});

const menuBtn = $("[data-menu]");
const scrim = $("[data-scrim]");
function closeMenu() {
  document.body.classList.remove("menu-open");
  menuBtn.setAttribute("aria-expanded", "false");
  scrim.hidden = true;
}
menuBtn.addEventListener("click", () => {
  const open = !document.body.classList.contains("menu-open");
  document.body.classList.toggle("menu-open", open);
  menuBtn.setAttribute("aria-expanded", String(open));
  scrim.hidden = !open;
});
scrim.addEventListener("click", closeMenu);

/* ───────── game cards ───────── */
function art(g: GameEntry) {
  return g.motif === "robot" ? robotSvg(320, brand.colors) : motifSvg(g.motif, brand.colors);
}

function card(entry: GameEntry): string {
  const g = { ...entry, studio: studio(entry.studio) };
  const playable = Boolean(g.href);
  const tag = playable ? "a" : "button";
  const attrs = playable ? `href="${withBrand(g.href!)}"` : `type="button" data-soon="${g.title}"`;
  return `
  <${tag} class="card${playable ? " playable" : ""}" ${attrs} aria-label="${g.title} by ${g.studio}${playable ? "" : ", coming soon"}">
    <span class="card-media" style="--g1:${g.colors[0]};--g2:${g.colors[1]}">
      ${g.badge ? `<span class="badge badge-${g.badge}">${g.badge}</span>` : ""}
      <span class="card-art">${art(g)}</span>
      <span class="card-hover"><span class="play-pill">${playable ? `${icon("play", 14)} Play demo` : "Coming soon"}</span></span>
    </span>
    <span class="card-body">
      <span class="card-title">${g.title}</span>
      <span class="card-meta"><span class="card-studio">${g.studio}</span><span class="card-status${playable ? " live" : ""}">${playable ? "Playable" : "Preview"}</span></span>
    </span>
  </${tag}>`;
}

const top = $("[data-top]");
top.innerHTML = [...GAMES].sort((a, b) => Number(Boolean(b.badge)) - Number(Boolean(a.badge))).map(card).join("");

function renderGames() {
  const list = GAMES.filter(
    (g) => (category === "all" || g.category === category) && (!query || `${g.title} ${studio(g.studio)}`.toLowerCase().includes(query)),
  );
  $("[data-grid]").innerHTML = list.map(card).join("");
  $("[data-empty]").hidden = list.length > 0;
  $("[data-count]").textContent = `${list.length} game${list.length === 1 ? "" : "s"}`;
  $("[data-all-title]").textContent = category === "all" ? "All games" : CATEGORIES.find((c) => c.id === category)!.label;
  $$("[data-cat]").forEach((b) => {
    const on = b.dataset.cat === category;
    b.classList.toggle("on", on);
    if (b.getAttribute("role") === "tab") b.setAttribute("aria-selected", String(on));
  });
}
renderGames();

$$<HTMLButtonElement>("[data-scroll]").forEach((b) =>
  b.addEventListener("click", () => top.scrollBy({ left: Number(b.dataset.scroll) * top.clientWidth * 0.8, behavior: "smooth" })),
);

$("[data-view-all]").addEventListener("click", () => {
  category = "all";
  query = "";
  searchInput.value = "";
  renderGames();
  $("[data-grid]").scrollIntoView({ behavior: "smooth", block: "start" });
});

document.addEventListener("click", (e) => {
  const soon = (e.target as HTMLElement).closest<HTMLElement>("[data-soon]");
  if (soon) snack(`${soon.dataset.soon} is a placeholder in this demo. Try ${brand.gameTitle}!`);
});

/* ───────── modals & snack ───────── */
document.addEventListener("click", (e) => {
  const o = (e.target as HTMLElement).closest<HTMLElement>("[data-open]");
  if (o) $<HTMLDialogElement>(`[data-modal="${o.dataset.open}"]`).showModal();
});
$$<HTMLDialogElement>("dialog").forEach((d) => {
  d.querySelector("[data-close]")?.addEventListener("click", () => d.close());
  d.addEventListener("click", (e) => e.target === d && d.close());
});

let snackTimer = 0;
function snack(text: string) {
  const s = $("[data-snack]");
  s.textContent = text;
  s.hidden = false;
  clearTimeout(snackTimer);
  snackTimer = window.setTimeout(() => (s.hidden = true), 2800);
}
