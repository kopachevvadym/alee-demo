import { Graphics } from "pixi.js";

/** Top-down vehicles, front pointing down (+y). Rotate by π for upward traffic. */
export type VehicleKind = "van" | "hatch" | "bus" | "scooter";

const BODY_COLORS = ["#F2F4F3", "#4F7CAC", "#E4572E", "#F3A712", "#6B4E71", "#3BB273", "#C5D86D"];

export interface VehicleShape {
  g: Graphics;
  length: number;
  width: number;
}

export function drawVehicle(kind: VehicleKind, colorIndex: number): VehicleShape {
  const color = BODY_COLORS[colorIndex % BODY_COLORS.length]!;
  const g = new Graphics();
  const dims: Record<VehicleKind, [number, number]> = {
    van: [92, 176],
    hatch: [84, 140],
    bus: [104, 250],
    scooter: [40, 84],
  };
  const [w, l] = dims[kind];
  const x = -w / 2;
  const y = -l / 2;

  // shadow
  g.roundRect(x + 6, y + 10, w, l, 16).fill({ color: 0x000000, alpha: 0.25 });

  if (kind === "scooter") {
    g.roundRect(-6, y, 12, l, 6).fill("#1d2226");
    g.roundRect(x, y + 18, w, 44, 14).fill(color);
    g.circle(0, y + 40, 13).fill("#2a2f34"); // rider helmet
    g.circle(0, y + 40, 6).fill({ color: 0xffffff, alpha: 0.3 });
    g.roundRect(-22, y + l - 14, 44, 6, 3).fill("#1d2226"); // handlebar
    g.roundRect(-5, y + l - 6, 10, 6, 2).fill("#fff6c8");
    return { g, length: l, width: w };
  }

  // body
  g.roundRect(x, y, w, l, 18).fill(color);
  g.roundRect(x + 4, y + 4, w - 8, l * 0.18, 12).fill({ color: 0x000000, alpha: 0.12 }); // rear bumper shade

  // roof
  const roofTop = kind === "bus" ? y + 16 : y + l * 0.22;
  const roofLen = kind === "bus" ? l - 70 : l * 0.42;
  g.roundRect(x + 10, roofTop, w - 20, roofLen, 12).fill({ color: 0xffffff, alpha: kind === "bus" ? 0.12 : 0.18 });
  if (kind === "van") {
    for (let i = 0; i < 3; i++) g.rect(x + 16, roofTop + 14 + i * 20, w - 32, 4).fill({ color: 0x000000, alpha: 0.15 });
  }
  if (kind === "bus") {
    for (let i = 0; i < 6; i++) g.roundRect(x + 4, y + 26 + i * 30, 8, 20, 3).fill("#9fd3e0");
    for (let i = 0; i < 6; i++) g.roundRect(x + w - 12, y + 26 + i * 30, 8, 20, 3).fill("#9fd3e0");
  }

  // windshield (front = bottom)
  g.roundRect(x + 10, y + l - 56, w - 20, 28, 8).fill("#8fd0dc");
  g.roundRect(x + 14, y + l - 52, (w - 28) / 2, 8, 4).fill({ color: 0xffffff, alpha: 0.5 });
  // headlights
  g.roundRect(x + 8, y + l - 12, 18, 8, 4).fill("#fff6c8");
  g.roundRect(x + w - 26, y + l - 12, 18, 8, 4).fill("#fff6c8");
  // tail lights
  g.roundRect(x + 8, y + 4, 14, 6, 3).fill("#ff5a5f");
  g.roundRect(x + w - 22, y + 4, 14, 6, 3).fill("#ff5a5f");
  // mirrors
  g.roundRect(x - 6, y + l - 70, 8, 14, 3).fill(color);
  g.roundRect(x + w - 2, y + l - 70, 8, 14, 3).fill(color);

  return { g, length: l, width: w };
}

export function randomVehicleKind(r: number): VehicleKind {
  if (r < 0.35) return "hatch";
  if (r < 0.7) return "van";
  if (r < 0.85) return "scooter";
  return "bus";
}
