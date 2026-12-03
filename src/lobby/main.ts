import { applyTheme, formatCredits, listBrands, loadBrand, withBrand } from "../brand/load";
import { loadBalance, resetBalance } from "../brand/wallet";
import { motifSvg, robotSvg } from "./art";
import { CATEGORIES, GAMES, type Category, type GameEntry } from "./games";

const $ = <T extends Element = HTMLElement>(sel: string) => document.querySelector<T>(sel)!;
const $$ = <T extends Element = HTMLElement>(sel: string) => [...document.querySelectorAll<T>(sel)];

const brand = loadBrand();
applyTheme(brand);
document.title = `${brand.name} — demo lobby`;

/* ───────── branding ───────── */
$$("[data-brand-name]").forEach((el) => (el.textContent = brand.logo.text));
$$("[data-brand-mark]").forEach((el) => (el.textContent = brand.logo.mark ?? ""));
$$("[data-currency]").forEach((el) => (el.textContent = brand.currencyLabel));
$$("[data-demo-notice]").forEach((el) => (el.textContent = brand.demoNotice));
$$<HTMLAnchorElement>("[data-brand-link]").forEach((a) => (a.href = withBrand("/")));
$("[data-brand-links]").innerHTML = listBrands()
  .map((b) => `<a class="link" href="/?brand=${b.id}">${b.name}</a>`)
  .join(" · ");

/* ───────── wallet ───────── */
const balanceEl = $("[data-balance]");
const showBalance = () => (balanceEl.textContent = formatCredits(loadBalance(brand)));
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
  cta: string;
  href?: string;
  open?: string;
  art: string;
  tone: [string, string];
}
const slides: Slide[] = [
  {
    kicker: `${brand.name} Original`,
    title: brand.gameTitle,
    text: "Roll the robot across the street, lane by lane. Cash out before the traffic catches up.",
    cta: "Play demo",
    href: withBrand("/game.html"),
    art: robotSvg(220),
    tone: ["var(--c-primary)", "var(--c-surface)"],
  },
  {
    kicker: "Simulated bonus",
    title: `+${formatCredits(brand.game.bonusAmount).replace(/\.00$/, "")} demo credits`,
    text: `Finish ${brand.game.bonusAfterRounds} rounds of ${brand.gameTitle} to unlock a simulated bonus. Virtual credits, just for fun.`,
    cta: "Try it",
    href: withBrand("/game.html"),
    art: `<div class="hero-emoji" aria-hidden="true">🎁</div>`,
    tone: ["var(--c-accent)", "var(--c-surface)"],
  },
  {
    kicker: "White-label",
    title: "One codebase, any brand",
    text: "Colours, names and game settings come from a single JSON file per brand.",
    cta: "How it works",
    open: "about",
    art: `<div class="hero-swatches" aria-hidden="true">${listBrands()
      .map((b) => `<span style="background:${b.colors.primary}"></span><span style="background:${b.colors.accent}"></span>`)
      .join("")}</div>`,
    tone: ["#6b5cff", "var(--c-surface)"],
  },
];

const track = $("[data-hero-track]");
track.innerHTML = slides
  .map(
    (s, i) => `
  <article class="slide" style="--t1:${s.tone[0]};--t2:${s.tone[1]}" aria-roledescription="slide" aria-label="${i + 1} of ${slides.length}">
    <div class="slide-copy">
      <span class="kicker">${s.kicker}</span>
      <h1>${s.title}</h1>
      <p>${s.text}</p>
      ${
        s.href
          ? `<a class="btn-cta" href="${s.href}">${s.cta}</a>`
          : `<button class="btn-cta" type="button" data-open="${s.open}">${s.cta}</button>`
      }
    </div>
    <div class="slide-art">${s.art}</div>
  </article>`,
  )
  .join("");
const dots = $("[data-hero-dots]");
dots.innerHTML = slides.map((_, i) => `<button type="button" aria-label="Slide ${i + 1}" data-dot="${i}"></button>`).join("");

let current = 0;
let auto = 0;
function goTo(i: number) {
  current = (i + slides.length) % slides.length;
  track.style.transform = `translateX(-${current * 100}%)`;
  $("[data-hero-count]").textContent = `${current + 1}/${slides.length}`;
  $$("[data-dot]").forEach((d, j) => d.classList.toggle("on", j === current));
  $$<HTMLElement>(".slide").forEach((s, j) => (s.inert = j !== current));
  clearInterval(auto);
  if (!matchMedia("(prefers-reduced-motion: reduce)").matches) auto = window.setInterval(() => goTo(current + 1), 6000);
}
$("[data-hero-prev]").addEventListener("click", () => goTo(current - 1));
$("[data-hero-next]").addEventListener("click", () => goTo(current + 1));
dots.addEventListener("click", (e) => {
  const d = (e.target as HTMLElement).closest<HTMLElement>("[data-dot]");
  if (d) goTo(Number(d.dataset.dot));
});
// swipe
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

const sideNav = $("[data-side-nav]");
sideNav.innerHTML = CATEGORIES.map(
  (c) => `<li><button type="button" data-cat="${c.id}"><span class="ico">${c.icon}</span>${c.label}</button></li>`,
).join("");
const tabs = $("[data-tabs]");
tabs.innerHTML = CATEGORIES.map(
  (c) => `<button type="button" role="tab" data-cat="${c.id}"><span class="ico">${c.icon}</span>${c.label}</button>`,
).join("");

document.addEventListener("click", (e) => {
  const b = (e.target as HTMLElement).closest<HTMLElement>("[data-cat]");
  if (!b) return;
  category = b.dataset.cat as Category | "all";
  closeMenu();
  renderGames();
  if (b.closest("[data-side]")) $("[data-tabs]").scrollIntoView({ behavior: "smooth", block: "start" });
});
$<HTMLInputElement>("[data-search]").addEventListener("input", (e) => {
  query = (e.target as HTMLInputElement).value.trim().toLowerCase();
  renderGames();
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
function card(entry: GameEntry): string {
  const g = { ...entry, studio: entry.studio.replace("{brand}", brand.name) };
  const art = g.motif === "robot" ? robotSvg(140) : motifSvg(g.motif);
  const playable = Boolean(g.href);
  const tag = playable ? "a" : "button";
  const attrs = playable ? `href="${withBrand(g.href!)}"` : `type="button" data-soon="${g.title}"`;
  return `
  <${tag} class="card${playable ? " playable" : ""}" ${attrs} style="--g1:${g.colors[0]};--g2:${g.colors[1]}" aria-label="${g.title} by ${g.studio}${playable ? "" : ", coming soon"}">
    ${g.badge ? `<span class="badge badge-${g.badge}">${g.badge}</span>` : ""}
    <span class="card-art">${art}</span>
    <span class="card-title">${g.title}</span>
    <span class="card-studio">${g.studio}</span>
    <span class="card-hover"><span class="play-pill">${playable ? "▶ Play demo" : "Coming soon"}</span></span>
  </${tag}>`;
}

const top = $("[data-top]");
top.innerHTML = [...GAMES].sort((a, b) => Number(Boolean(b.badge)) - Number(Boolean(a.badge))).map(card).join("");

function renderGames() {
  const list = GAMES.filter(
    (g) => (category === "all" || g.category === category) && (!query || `${g.title} ${g.studio}`.toLowerCase().includes(query)),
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
