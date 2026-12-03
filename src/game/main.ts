import {
  createSeededRng,
  DIFFICULTIES,
  DIFFICULTY_ORDER,
  GameSession,
  multiplierTable,
  randomOutcomes,
  randomSeed,
  scriptedOutcomes,
  type DifficultyId,
} from "../core";
import { applyTheme, formatCredits, loadBrand, withBrand } from "../brand/load";
import { loadBalance, resetBalance, saveBalance } from "../brand/wallet";
import { scenePalette } from "./palette";
import { Scene } from "./scene/Scene";
import { Sound } from "./sound";
import { bonusSvg } from "../art/illustrations";

const $ = <T extends Element = HTMLElement>(sel: string) => document.querySelector<T>(sel)!;
const $$ = <T extends Element = HTMLElement>(sel: string) => [...document.querySelectorAll<T>(sel)];

const brand = loadBrand();
applyTheme(brand);
document.title = `${brand.gameTitle} — ${brand.name} demo`;

/* ───────── engine ───────── */
const rng = createSeededRng(randomSeed());
const random = randomOutcomes(rng);
const outcomes = brand.game.demoScript ? scriptedOutcomes(brand.game.demoScript, random) : random;
const session = new GameSession({
  outcomes,
  startingBalance: loadBalance(brand),
  rtp: brand.game.rtp,
  minStake: brand.game.minStake,
  maxStake: brand.game.maxStake,
  bonusAfterRounds: brand.game.bonusAfterRounds,
  bonusAmount: brand.game.bonusAmount,
});

let difficulty: DifficultyId = brand.game.defaultDifficulty;
let stake = brand.game.quickStakes[1] ?? brand.game.minStake;
let busy = false; // an animation is playing
let bonusPending = false;

/* ───────── static branding ───────── */
$$("[data-brand-name]").forEach((el) => (el.textContent = brand.logo.text));
$$("[data-brand-mark]").forEach((el) => (el.textContent = brand.logo.mark ?? ""));
$$("[data-game-title]").forEach((el) => (el.textContent = brand.gameTitle));
$$("[data-currency]").forEach((el) => (el.textContent = brand.currencyLabel));
$$("[data-demo-notice]").forEach((el) => (el.textContent = brand.demoNotice));
$$<HTMLAnchorElement>("[data-brand-link]").forEach((a) => (a.href = withBrand("/")));
$("[data-bonus-art]").innerHTML = bonusSvg(240, brand.colors);
$("[data-bonus-amount]").textContent = `+${formatCredits(brand.game.bonusAmount)}`;

/* ───────── controls ───────── */
const stakeInput = $<HTMLInputElement>("[data-stake]");
const playBtn = $<HTMLButtonElement>("[data-play]");
const goBtn = $<HTMLButtonElement>("[data-go]");
const cashBtn = $<HTMLButtonElement>("[data-cashout]");
const running = $("[data-running]");

const chips = $("[data-chips]");
for (const v of brand.game.quickStakes) {
  const b = document.createElement("button");
  b.type = "button";
  b.className = "chip";
  b.textContent = formatCredits(v).replace(/\.00$/, "");
  b.addEventListener("click", () => setStake(v));
  chips.appendChild(b);
}
$("[data-stake-half]").addEventListener("click", () => setStake(stake / 2));
$("[data-stake-double]").addEventListener("click", () => setStake(stake * 2));
stakeInput.addEventListener("change", () => setStake(parseFloat(stakeInput.value.replace(",", "."))));

const seg = $("[data-difficulty]");
for (const id of DIFFICULTY_ORDER) {
  const b = document.createElement("button");
  b.type = "button";
  b.role = "radio";
  b.dataset.id = id;
  b.textContent = DIFFICULTIES[id].label;
  b.addEventListener("click", () => setDifficulty(id));
  seg.appendChild(b);
}

const levels = $("[data-levels]");
levels.innerHTML =
  "<tr><th>Level</th><th>Lanes</th><th>Hit chance / lane</th><th>Top multiplier</th></tr>" +
  DIFFICULTY_ORDER.map((id) => {
    const d = DIFFICULTIES[id];
    const top = multiplierTable(d, brand.game.rtp).at(-1)!;
    return `<tr><td>${d.label}</td><td>${d.lanes}</td><td>${Math.round(d.risk * 100)}%</td><td>${formatMult(top)}</td></tr>`;
  }).join("");

function setStake(v: number) {
  if (session.isRunning) return;
  stake = session.clampStake(v);
  session.configure(difficulty, stake);
  render();
}

function setDifficulty(id: DifficultyId) {
  if (session.isRunning || busy) return;
  difficulty = id;
  session.configure(difficulty, stake);
  scene.setBoard(multiplierTable(DIFFICULTIES[id], brand.game.rtp));
  render();
}

/* ───────── scene ───────── */
const scene = new Scene($("[data-board]"), scenePalette(brand), brand.font.family, `${brand.logo.text} hub`);

/* ───────── sound ───────── */
const sound = new Sound();
scene.onSound = (n) => sound.play(n);
const soundBtn = $<HTMLButtonElement>("[data-sound]");
function renderSound() {
  soundBtn.textContent = sound.muted ? "🔇" : "🔊";
  soundBtn.setAttribute("aria-pressed", String(sound.muted));
  soundBtn.setAttribute("aria-label", sound.muted ? "Unmute sound" : "Mute sound");
}
soundBtn.addEventListener("click", () => {
  sound.setMuted(!sound.muted);
  renderSound();
  sound.play("click");
});
renderSound();

/* ───────── round flow ───────── */
async function play() {
  if (busy || session.isRunning) return;
  try {
    session.start();
  } catch {
    if (session.snapshot().balance < session.minStake) {
      session.resetBalance(resetBalance(brand));
      render();
      showToast("Demo credits refilled", `${formatCredits(brand.game.startingBalance)} ${brand.currencyLabel}`, "win");
    } else {
      showToast("Not enough demo credits", "Lower the stake", "lose");
    }
    return;
  }
  hideToast();
  sound.play("click");
  scene.resetRound();
  await go();
}

async function go() {
  if (busy || !session.isRunning) return;
  busy = true;
  render();
  const lane = session.snapshot().round.lane + 1;
  const survived = session.step();
  if (survived) {
    await scene.stepTo(lane);
    const r = session.snapshot().round;
    if (r.status === "cashed") {
      await scene.celebrate();
      showToast("Delivered!", `+${formatCredits(r.payout)} ${brand.currencyLabel}`, "win");
    }
  } else {
    await scene.hitAt(lane);
    showToast("Crash!", `−${formatCredits(session.snapshot().round.stake)} ${brand.currencyLabel}`, "lose");
  }
  busy = false;
  render();
  afterRound();
}

async function cashOut() {
  if (busy || !session.isRunning || session.snapshot().round.lane === 0) return;
  busy = true;
  const payout = session.cashOut();
  render();
  await scene.celebrate();
  showToast("Cashed out", `+${formatCredits(payout)} ${brand.currencyLabel}`, "win");
  busy = false;
  render();
  afterRound();
}

function afterRound() {
  if (session.isRunning || !bonusPending) return;
  bonusPending = false;
  setTimeout(() => {
    openModal("bonus");
    sound.play("bonus");
  }, 700);
}

session.on("bonus", () => (bonusPending = true));
session.on("change", (s) => saveBalance(brand, s.balance));

playBtn.addEventListener("click", play);
goBtn.addEventListener("click", go);
cashBtn.addEventListener("click", cashOut);

document.addEventListener("keydown", (e) => {
  if (document.querySelector("dialog[open]")) return;
  if (e.target instanceof HTMLInputElement) return;
  if (e.code === "Space") {
    e.preventDefault();
    if (session.isRunning) void go();
    else void play();
  } else if (e.code === "Enter" && session.isRunning) {
    e.preventDefault();
    void cashOut();
  }
});

/* ───────── modals ───────── */
function openModal(name: string) {
  $<HTMLDialogElement>(`[data-modal="${name}"]`).showModal();
}
$$("[data-open]").forEach((b) => b.addEventListener("click", () => openModal(b.dataset.open!)));
$$<HTMLDialogElement>("dialog").forEach((d) => {
  d.querySelector("[data-close]")?.addEventListener("click", () => d.close());
  d.addEventListener("click", (e) => {
    if (e.target === d && d.dataset.modal !== "bonus") d.close();
  });
});
$("[data-claim]").addEventListener("click", () => {
  session.claimBonus();
  $<HTMLDialogElement>('[data-modal="bonus"]').close();
  bumpBalance();
  render();
});

/* ───────── toasts & HUD ───────── */
let toastTimer = 0;
function showToast(title: string, amount: string, kind: "win" | "lose") {
  const t = $("[data-toast]");
  t.dataset.kind = kind;
  $("[data-toast-title]").textContent = title;
  $("[data-toast-amount]").textContent = amount;
  t.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = window.setTimeout(hideToast, 2600);
}
function hideToast() {
  $("[data-toast]").hidden = true;
}

let shownBalance = session.snapshot().balance;
function bumpBalance() {
  const el = $("[data-balance]").parentElement!;
  el.classList.remove("bump");
  void el.offsetWidth;
  el.classList.add("bump");
}

function animateBalance(target: number) {
  const from = shownBalance;
  if (from === target) return;
  const start = performance.now();
  const step = (now: number) => {
    const p = Math.min(1, (now - start) / 500);
    shownBalance = from + (target - from) * (1 - Math.pow(1 - p, 3));
    $("[data-balance]").textContent = formatCredits(shownBalance);
    if (p < 1) requestAnimationFrame(step);
    else shownBalance = target;
  };
  requestAnimationFrame(step);
}

function render() {
  const s = session.snapshot();
  const r = s.round;
  const d = DIFFICULTIES[difficulty];
  const isRunning = r.status === "running";

  animateBalance(s.balance);
  stakeInput.value = formatCredits(stake);
  stakeInput.disabled = isRunning;
  $$<HTMLButtonElement>(".stake button, .chip").forEach((b) => (b.disabled = isRunning));
  $$<HTMLButtonElement>("[data-difficulty] button").forEach((b) => {
    const on = b.dataset.id === difficulty;
    b.setAttribute("aria-checked", String(on));
    b.classList.toggle("on", on);
    b.disabled = isRunning || busy;
  });
  const top = multiplierTable(d, brand.game.rtp).at(-1)!;
  $("[data-risk]").textContent = `${d.lanes} lanes · ${Math.round(d.risk * 100)}% hit chance per lane · up to ${formatMult(top)}`;

  playBtn.hidden = isRunning;
  playBtn.disabled = busy;
  running.hidden = !isRunning;
  const next = session.nextMultiplier();
  $("[data-go-mult]").textContent = next ? formatMult(next) : "";
  goBtn.disabled = busy;
  cashBtn.disabled = busy || r.lane === 0;
  $("[data-cashout-amount]").textContent = formatCredits(r.stake * r.multiplier);

  $("[data-hud-lane]").textContent = `${r.lane} / ${d.lanes}`;
  $("[data-hud-mult]").textContent = r.status === "lost" ? "0.00×" : formatMult(r.multiplier);
  $("[data-hud-win]").textContent = isRunning ? formatCredits(r.stake * r.multiplier) : formatCredits(r.payout);
}

function formatMult(m: number) {
  return `${m >= 1000 ? Math.round(m).toLocaleString("en-US") : m.toFixed(2)}×`;
}

/* ───────── boot ───────── */
(async () => {
  // wait for the brand font so canvas text renders with it (give up after 1.5s)
  await Promise.race([document.fonts.load(`800 30px ${brand.font.family}`).catch(() => {}), new Promise((r) => setTimeout(r, 1500))]);
  await scene.init();
  session.configure(difficulty, stake);
  scene.setBoard(multiplierTable(DIFFICULTIES[difficulty], brand.game.rtp));
  $("[data-balance]").textContent = formatCredits(shownBalance);
  render();
  document.body.classList.add("ready");
})();
