import type { IconName } from "./icons";

/**
 * Lobby catalogue. Only Robo Delivery is playable; the rest are placeholders that
 * show how the lobby scales. All titles are invented for this demo.
 * "{brand}" in a studio name is replaced with the current brand name.
 */
export type Category = "originals" | "slots" | "instant" | "table";

export interface GameEntry {
  id: string;
  title: string;
  studio: string;
  category: Category;
  /** Two-stop gradient for the card background. */
  colors: [string, string];
  motif: string;
  href?: string;
  badge?: "new" | "hot";
}

export const CATEGORIES: { id: Category | "all"; label: string; icon: IconName }[] = [
  { id: "all", label: "Lobby", icon: "lobby" },
  { id: "originals", label: "Originals", icon: "spark" },
  { id: "slots", label: "Slots", icon: "slots" },
  { id: "instant", label: "Instant win", icon: "bolt" },
  { id: "table", label: "Table games", icon: "spade" },
];

export const GAMES: GameEntry[] = [
  { id: "robo-delivery", title: "Robo Delivery", studio: "{brand} Originals", category: "originals", colors: ["color-mix(in srgb, var(--c-primary) 65%, black)", "color-mix(in srgb, var(--c-primary) 18%, black)"], motif: "robot", href: "/game.html", badge: "hot" },
  { id: "lantern-mines", title: "Lantern Mines", studio: "{brand} Originals", category: "originals", colors: ["#7b5cff", "#2a1f66"], motif: "mines", badge: "new" },
  { id: "pebble-drop", title: "Pebble Drop", studio: "{brand} Originals", category: "instant", colors: ["#ff7a59", "#7a2412"], motif: "plinko" },
  { id: "orbit-rush", title: "Orbit Rush", studio: "Northwind Demo", category: "instant", colors: ["#3a86ff", "#0d2a66"], motif: "rocket", badge: "new" },
  { id: "citrus-ten", title: "Citrus Ten", studio: "Northwind Demo", category: "slots", colors: ["#ffbe0b", "#8a5300"], motif: "fruit" },
  { id: "crystal-vault", title: "Crystal Vault", studio: "Paperkite", category: "slots", colors: ["#06d6a0", "#03543e"], motif: "gem" },
  { id: "lucky-spokes", title: "Lucky Spokes", studio: "Paperkite", category: "table", colors: ["#ef476f", "#5e0f24"], motif: "wheel" },
  { id: "twin-deck", title: "Twin Deck 21", studio: "{brand} Originals", category: "table", colors: ["#118ab2", "#05364a"], motif: "cards" },
  { id: "dice-garden", title: "Dice Garden", studio: "Paperkite", category: "instant", colors: ["#8ac926", "#2f4d0a"], motif: "dice" },
  { id: "starfall", title: "Starfall 243", studio: "Northwind Demo", category: "slots", colors: ["#c77dff", "#3c0f66"], motif: "star", badge: "hot" },
  { id: "night-shift", title: "Night Shift Hold", studio: "Paperkite", category: "slots", colors: ["#4361ee", "#14215c"], motif: "vault" },
  { id: "table-pro", title: "Table Pro Roulette", studio: "Northwind Demo", category: "table", colors: ["#2b9348", "#0b3b1c"], motif: "roulette" },
];

