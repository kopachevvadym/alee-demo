import { Application, Container, Graphics, Text, type TextStyleOptions } from "pixi.js";
import { Robot, type RobotPalette } from "./robot";
import { ease, lerp, tween, wait } from "./tween";
import { drawVehicle, randomVehicleKind, type VehicleShape } from "./vehicles";

/* World units: the scene is designed at 720 high and scaled to the canvas height. */
const WORLD_H = 720;
const START_W = 320; // sidewalk + depot before the first lane
const LANE_W = 176;
const FINISH_W = 380;
const GROUND_Y = 500; // robot's wheel line
const PAD_Y = GROUND_Y - 52;

export interface ScenePalette extends RobotPalette {
  bg: string;
  road: string;
  roadLine: string;
  sidewalk: string;
  sidewalkLine: string;
  pad: string;
  padText: string;
  passed: string;
  passedText: string;
  danger: string;
  text: string;
}

interface Vehicle {
  shape: VehicleShape;
  lane: number;
  dir: 1 | -1;
  speed: number; // world px per ms
}

type PadState = "future" | "next" | "passed" | "hit";

interface Pad {
  root: Container;
  g: Graphics;
  label: Text;
  state: PadState;
  pulse: number;
}

export class Scene {
  readonly app = new Application();
  private world = new Container();
  private roadLayer = new Container();
  private padLayer = new Container();
  private barrierLayer = new Container();
  private actorLayer = new Container();
  private trafficLayer = new Container();
  private fxLayer = new Container();
  private robot: Robot;
  private pads: Pad[] = [];
  private vehicles: Vehicle[] = [];
  private spawnIn: number[] = [];
  private lanes = 0;
  private robotLane = 0;
  private cameraX = 0;
  private shake = 0;
  private particles: { g: Graphics; vx: number; vy: number; vr: number; life: number }[] = [];
  private rand = Math.random;
  /** Optional sound callback, set by the controller. */
  onSound: ((name: "step" | "hit" | "win") => void) | null = null;
  private emitSound(name: "step" | "hit" | "win") {
    this.onSound?.(name);
  }

  constructor(
    private host: HTMLElement,
    private palette: ScenePalette,
    private fontFamily: string,
    private hubLabel = "hub",
  ) {
    this.robot = new Robot(palette);
  }

  async init(): Promise<void> {
    await this.app.init({
      resizeTo: this.host,
      background: this.palette.bg,
      antialias: true,
      autoDensity: true,
      resolution: Math.min(window.devicePixelRatio || 1, 2),
    });
    this.app.canvas.setAttribute("aria-label", "Robo Delivery game board");
    this.host.appendChild(this.app.canvas);
    this.world.addChild(this.roadLayer, this.padLayer, this.barrierLayer, this.actorLayer, this.trafficLayer, this.fxLayer);
    this.app.stage.addChild(this.world);
    this.actorLayer.addChild(this.robot);
    this.app.ticker.add((t) => this.update(t.deltaMS));
  }

  /* ───────────── board ───────────── */

  /** Rebuild the street for a difficulty. multipliers[i] is shown on lane i+1. */
  setBoard(multipliers: number[]): void {
    this.lanes = multipliers.length;
    this.roadLayer.removeChildren().forEach((c) => c.destroy());
    this.padLayer.removeChildren().forEach((c) => c.destroy());
    this.clearTraffic();
    this.pads = [];
    this.spawnIn = Array.from({ length: this.lanes + 1 }, () => this.rand() * 1500);

    this.drawStreet();
    multipliers.forEach((m, i) => this.addPad(i + 1, m));
    this.resetRound(true);
  }

  /** Put the robot back on the sidewalk and clear lane states. */
  resetRound(instant = false): void {
    this.robotLane = 0;
    this.barrierLayer.removeChildren().forEach((c) => c.destroy());
    this.pads.forEach((p) => this.setPad(p, "future"));
    this.robot.resetPose();
    this.robot.position.set(this.laneX(0), GROUND_Y);
    this.vehicles.filter((v) => v.lane <= 2).forEach((v) => this.removeVehicle(v));
    this.markNext();
    if (instant) this.cameraX = this.cameraTarget();
  }

  /* ───────────── round animations ───────────── */

  async stepTo(lane: number): Promise<void> {
    await this.moveRobot(lane);
    this.emitSound("step");
    this.setPad(this.pads[lane - 1]!, "passed");
    this.addBarrier(lane);
    this.markNext();
  }

  async hitAt(lane: number): Promise<void> {
    // The robot commits to the lane; a vehicle comes in from the lane's direction.
    const dir = this.laneDir(lane);
    const shape = drawVehicle(randomVehicleKind(this.rand()), Math.floor(this.rand() * 7));
    const startY = dir === 1 ? -shape.length : WORLD_H + shape.length;
    // centre of the car when its front bumper reaches the robot
    const impactY = dir === 1 ? GROUND_Y - 110 - shape.length / 2 : GROUND_Y + 10 + shape.length / 2;
    shape.g.position.set(this.laneX(lane), startY);
    shape.g.rotation = dir === 1 ? 0 : Math.PI;
    this.trafficLayer.addChild(shape.g);

    const move = this.moveRobot(lane);
    const drive = tween(this.app.ticker, 620, (t) => (shape.g.y = lerp(startY, impactY, t)), ease.inQuad);
    await Promise.all([move, drive]);

    // impact
    this.setPad(this.pads[lane - 1]!, "hit");
    this.robot.setMood("hit");
    this.shake = 16;
    this.burst(this.laneX(lane), GROUND_Y - 70, this.palette.danger, 26);
    this.emitSound("hit");
    const pushed = impactY + dir * 46;
    await Promise.all([
      tween(this.app.ticker, 420, (t) => this.robot.setKnocked(t), ease.outBack),
      tween(this.app.ticker, 420, (t) => (shape.g.y = lerp(impactY, pushed, t)), ease.outCubic),
    ]);
    await wait(this.app.ticker, 500);
    // the car drives off slowly afterwards
    this.vehicles.push({ shape, lane, dir, speed: 0.35 });
  }

  async celebrate(): Promise<void> {
    this.robot.setMood("happy");
    this.emitSound("win");
    this.confetti(this.robot.x, GROUND_Y - 120);
    await tween(this.app.ticker, 500, (t) => (this.robot.y = GROUND_Y - Math.sin(t * Math.PI) * 40), ease.linear);
    await wait(this.app.ticker, 400);
  }

  private async moveRobot(lane: number): Promise<void> {
    const fromX = this.robot.x;
    const toX = this.laneX(lane);
    this.robotLane = lane;
    this.robot.moving = true;
    await tween(
      this.app.ticker,
      360,
      (t) => {
        this.robot.x = lerp(fromX, toX, t);
        this.robot.y = GROUND_Y - Math.sin(t * Math.PI) * 14;
      },
      ease.inOutCubic,
    );
    this.robot.moving = false;
  }

  /* ───────────── frame update ───────────── */

  private update(dt: number) {
    this.robot.update(dt);
    this.updateTraffic(dt);
    this.updateParticles(dt);
    this.pads.forEach((p) => {
      if (p.state !== "next") return;
      p.pulse += dt;
      const s = 1 + Math.sin(p.pulse * 0.006) * 0.05;
      p.root.scale.set(s);
    });

    const scale = this.app.screen.height / WORLD_H;
    this.world.scale.set(scale);
    this.cameraX = lerp(this.cameraX, this.cameraTarget(), Math.min(1, dt * 0.006));
    this.shake = Math.max(0, this.shake - dt * 0.04);
    const sx = (this.rand() - 0.5) * this.shake;
    const sy = (this.rand() - 0.5) * this.shake;
    this.world.position.set(-this.cameraX * scale + sx, sy);
  }

  private cameraTarget(): number {
    const scale = this.app.screen.height / WORLD_H || 1;
    const viewW = this.app.screen.width / scale;
    const worldW = START_W + this.lanes * LANE_W + FINISH_W;
    const target = this.robot.x - viewW * 0.3;
    return Math.max(0, Math.min(target, worldW - viewW));
  }

  private updateTraffic(dt: number) {
    const scale = this.app.screen.height / WORLD_H || 1;
    const viewL = this.cameraX - LANE_W;
    const viewR = this.cameraX + this.app.screen.width / scale + LANE_W;
    // ambient traffic: never in crossed lanes or the lane right in front of the robot
    for (let lane = this.robotLane + 2; lane <= this.lanes; lane++) {
      const x = this.laneX(lane);
      if (x < viewL || x > viewR) continue;
      this.spawnIn[lane] = (this.spawnIn[lane] ?? 0) - dt;
      if ((this.spawnIn[lane] ?? 0) <= 0) {
        this.spawnAmbient(lane);
        this.spawnIn[lane] = 1400 + this.rand() * 2600;
      }
    }
    for (const v of [...this.vehicles]) {
      v.shape.g.y += v.dir * v.speed * dt;
      const out = v.dir === 1 ? v.shape.g.y > WORLD_H + v.shape.length : v.shape.g.y < -v.shape.length;
      if (out) this.removeVehicle(v);
    }
  }

  private spawnAmbient(lane: number) {
    const dir = this.laneDir(lane);
    const shape = drawVehicle(randomVehicleKind(this.rand()), Math.floor(this.rand() * 7));
    shape.g.position.set(this.laneX(lane), dir === 1 ? -shape.length : WORLD_H + shape.length);
    shape.g.rotation = dir === 1 ? 0 : Math.PI;
    this.trafficLayer.addChild(shape.g);
    this.vehicles.push({ shape, lane, dir, speed: 0.45 + this.rand() * 0.4 });
  }

  private removeVehicle(v: Vehicle) {
    this.vehicles = this.vehicles.filter((x) => x !== v);
    v.shape.g.destroy();
  }

  private clearTraffic() {
    [...this.vehicles].forEach((v) => this.removeVehicle(v));
  }

  /* ───────────── drawing ───────────── */

  private laneX(lane: number): number {
    if (lane === 0) return START_W - 120;
    return START_W + (lane - 0.5) * LANE_W;
  }

  private laneDir(lane: number): 1 | -1 {
    return lane % 2 === 1 ? 1 : -1;
  }

  private drawStreet() {
    const p = this.palette;
    const roadW = this.lanes * LANE_W;
    const g = new Graphics();

    // start sidewalk
    g.rect(0, 0, START_W, WORLD_H).fill(p.sidewalk);
    for (let y = 0; y < WORLD_H; y += 60) g.rect(0, y, START_W - 24, 2).fill(p.sidewalkLine);
    for (let x = 0; x < START_W - 24; x += 80) g.rect(x, 0, 2, WORLD_H).fill(p.sidewalkLine);
    g.rect(START_W - 24, 0, 24, WORLD_H).fill(p.sidewalkLine); // curb

    // road
    g.rect(START_W, 0, roadW, WORLD_H).fill(p.road);
    for (let i = 0; i < 260; i++) {
      g.circle(START_W + this.rand() * roadW, this.rand() * WORLD_H, 1 + this.rand() * 2).fill({ color: 0xffffff, alpha: 0.03 });
    }
    for (let lane = 1; lane < this.lanes; lane++) {
      const x = START_W + lane * LANE_W;
      for (let y = 10; y < WORLD_H; y += 90) g.roundRect(x - 3, y, 6, 50, 3).fill(p.roadLine);
    }

    // finish sidewalk
    const fx = START_W + roadW;
    g.rect(fx, 0, 24, WORLD_H).fill(p.sidewalkLine);
    g.rect(fx + 24, 0, FINISH_W, WORLD_H).fill(p.sidewalk);
    for (let y = 0; y < WORLD_H; y += 60) g.rect(fx + 24, y, FINISH_W, 2).fill(p.sidewalkLine);
    this.roadLayer.addChild(g);

    this.drawDepot();
    this.drawHouse(fx + 24);
  }

  private drawDepot() {
    const p = this.palette;
    const g = new Graphics();
    // depot building at the top of the start sidewalk
    g.roundRect(16, 110, 250, 210, 16).fill(p.bodyDark);
    g.roundRect(16, 110, 250, 46, 16).fill(p.body);
    g.roundRect(56, 180, 170, 140, 8).fill("#0f1417");
    for (let i = 0; i < 6; i++) g.rect(60, 190 + i * 20, 162, 10).fill({ color: 0xffffff, alpha: 0.06 });
    // charging dock where the robot starts
    g.roundRect(START_W - 200, GROUND_Y - 6, 160, 18, 9).fill({ color: p.accent, alpha: 0.35 });
    // plant pots
    for (const [x, y] of [[40, 620], [250, 640]] as const) {
      g.circle(x, y, 30).fill("#2d6a4f");
      g.circle(x - 10, y - 8, 18).fill("#40916c");
    }
    this.roadLayer.addChild(g);
    const sign = this.text(this.hubLabel, 26, p.passedText, "800");
    sign.position.set(141, 133);
    this.roadLayer.addChild(sign);
  }

  private drawHouse(x: number) {
    const p = this.palette;
    const g = new Graphics();
    g.roundRect(x + 60, 60, 270, 300, 18).fill("#f4ede4");
    g.poly([x + 40, 80, x + 195, -10, x + 350, 80]).fill(p.accent);
    g.roundRect(x + 160, 220, 70, 140, 8).fill(p.body);
    g.circle(x + 216, 292, 5).fill("#f4ede4");
    g.roundRect(x + 90, 130, 56, 56, 6).fill("#8fd0dc");
    g.roundRect(x + 244, 130, 56, 56, 6).fill("#8fd0dc");
    g.roundRect(x + 140, GROUND_Y - 40, 110, 70, 10).fill({ color: p.passed, alpha: 0.35 });
    this.roadLayer.addChild(g);
    const mat = this.text("DELIVER", 20, p.text, "800");
    mat.position.set(x + 195, GROUND_Y - 5);
    this.roadLayer.addChild(mat);
  }

  private addPad(lane: number, multiplier: number) {
    const root = new Container();
    root.position.set(this.laneX(lane), PAD_Y);
    const g = new Graphics();
    const label = this.text(`${multiplier.toFixed(2)}×`, 30, this.palette.padText, "800");
    root.addChild(g, label);
    this.padLayer.addChild(root);
    const pad: Pad = { root, g, label, state: "future", pulse: 0 };
    this.pads.push(pad);
    this.setPad(pad, "future");
  }

  private setPad(pad: Pad, state: PadState) {
    const p = this.palette;
    pad.state = state;
    pad.root.scale.set(1);
    const g = pad.g;
    g.clear();
    const fill = state === "passed" ? p.passed : state === "hit" ? p.danger : p.pad;
    const alpha = state === "future" ? 0.55 : 1;
    g.circle(0, 0, 64).fill({ color: 0x000000, alpha: 0.25 });
    g.circle(0, 0, 58).fill({ color: fill, alpha });
    g.circle(0, 0, 58).stroke({ width: 5, color: state === "next" ? p.accent : 0xffffff, alpha: state === "next" ? 1 : 0.15 });
    // parcel-locker hatch lines
    for (const dy of [-30, 30]) g.roundRect(-28, dy - 3, 56, 6, 3).fill({ color: 0x000000, alpha: 0.15 });
    pad.label.alpha = state === "future" ? 0.7 : 1;
    pad.label.style.fill = state === "passed" ? p.passedText : state === "hit" ? "#ffffff" : p.padText;
  }

  private markNext() {
    const next = this.pads[this.robotLane];
    if (next && next.state === "future") this.setPad(next, "next");
  }

  private addBarrier(lane: number) {
    const p = this.palette;
    const x = this.laneX(lane);
    const g = new Graphics();
    for (const y of [GROUND_Y - 190, GROUND_Y + 90]) {
      g.roundRect(x - LANE_W / 2 + 14, y - 5, LANE_W - 28, 10, 5).fill({ color: p.accent, alpha: 0.9 });
      for (let i = 0; i < 5; i++) g.rect(x - LANE_W / 2 + 22 + i * 30, y - 5, 14, 10).fill({ color: 0xffffff, alpha: 0.7 });
      g.circle(x - LANE_W / 2 + 14, y, 10).fill("#e9ecef");
      g.circle(x + LANE_W / 2 - 14, y, 10).fill("#e9ecef");
    }
    g.alpha = 0;
    this.barrierLayer.addChild(g);
    void tween(this.app.ticker, 250, (t) => (g.alpha = t));
  }

  private text(value: string, size: number, color: string, weight: TextStyleOptions["fontWeight"]) {
    const t = new Text({ text: value, style: { fontFamily: this.fontFamily, fontSize: size, fill: color, fontWeight: weight } });
    t.anchor.set(0.5);
    t.resolution = 2;
    return t;
  }

  /* ───────────── particles ───────────── */

  private burst(x: number, y: number, color: string, n: number) {
    for (let i = 0; i < n; i++) {
      const g = new Graphics().star(0, 0, 4, 10, 4).fill(i % 3 === 0 ? "#ffffff" : color);
      g.position.set(x, y);
      const a = (i / n) * Math.PI * 2;
      const s = 0.3 + this.rand() * 0.4;
      this.fxLayer.addChild(g);
      this.particles.push({ g, vx: Math.cos(a) * s, vy: Math.sin(a) * s, vr: (this.rand() - 0.5) * 0.02, life: 600 });
    }
  }

  private confetti(x: number, y: number) {
    const colors = [this.palette.accent, this.palette.passed, this.palette.body, "#ffffff"];
    for (let i = 0; i < 60; i++) {
      const g = new Graphics().rect(-5, -3, 10, 6).fill(colors[i % colors.length]!);
      g.position.set(x, y);
      this.fxLayer.addChild(g);
      this.particles.push({
        g,
        vx: (this.rand() - 0.5) * 0.9,
        vy: -0.5 - this.rand() * 0.6,
        vr: (this.rand() - 0.5) * 0.03,
        life: 1400,
      });
    }
  }

  private updateParticles(dt: number) {
    for (const p of [...this.particles]) {
      p.life -= dt;
      p.vy += 0.0012 * dt;
      p.g.x += p.vx * dt;
      p.g.y += p.vy * dt;
      p.g.rotation += p.vr * dt;
      p.g.alpha = Math.min(1, p.life / 300);
      if (p.life <= 0) {
        p.g.destroy();
        this.particles = this.particles.filter((q) => q !== p);
      }
    }
  }
}
