import { Container, Graphics } from "pixi.js";

export interface RobotPalette {
  body: string;
  bodyDark: string;
  accent: string;
  screen: string;
  eye: string;
}

/**
 * Delivery robot, drawn from primitives so it recolours with the brand.
 * Origin is at the centre of its wheels' contact line.
 */
export class Robot extends Container {
  private shadow = new Graphics();
  private rig = new Container(); // everything that bobs/tilts
  private wheels = new Graphics();
  private body = new Graphics();
  private face = new Graphics();
  private flag = new Graphics();
  private time = 0;
  private blink = 0;
  private mood: "idle" | "happy" | "hit" = "idle";
  moving = false;

  constructor(private palette: RobotPalette) {
    super();
    this.addChild(this.shadow, this.rig);
    this.rig.addChild(this.flag, this.wheels, this.body, this.face);
    this.drawStatic();
    this.drawFace();
  }

  setMood(mood: "idle" | "happy" | "hit") {
    this.mood = mood;
    this.drawFace();
  }

  /** Per-frame animation: idle bob, blinking, wheel wobble while moving. */
  update(dtMs: number) {
    this.time += dtMs;
    if (this.mood !== "hit") {
      const bobSpeed = this.moving ? 0.03 : 0.006;
      const bobAmp = this.moving ? 3 : 1.6;
      this.rig.y = Math.sin(this.time * bobSpeed) * bobAmp;
      this.flag.rotation = Math.sin(this.time * 0.008) * 0.12;
    }
    this.blink -= dtMs;
    if (this.blink < -3200) this.blink = 140; // blink every ~3s
    if (this.mood === "idle") this.drawFace();
  }

  private drawStatic() {
    const p = this.palette;
    this.shadow.ellipse(0, 4, 58, 13).fill({ color: 0x000000, alpha: 0.28 });

    // wheels (6-wheel rover, 3 visible from the side)
    this.wheels.clear();
    for (const x of [-38, 0, 38]) {
      this.wheels.circle(x, -10, 14).fill("#1a1f24");
      this.wheels.circle(x, -10, 6).fill("#59636b");
    }

    // cargo body
    this.body.roundRect(-56, -104, 112, 84, 18).fill(p.body);
    this.body.roundRect(-56, -46, 112, 26, 16).fill(p.bodyDark);
    // lid
    this.body.roundRect(-60, -122, 120, 26, 12).fill(p.bodyDark);
    this.body.roundRect(-60, -122, 120, 10, 8).fill({ color: 0xffffff, alpha: 0.12 });
    // accent stripe + parcel tag
    this.body.rect(-56, -50, 112, 7).fill(p.accent);
    this.body.roundRect(30, -88, 18, 14, 3).fill(p.accent);
    // headlight
    this.body.roundRect(-50, -32, 16, 7, 3).fill("#fff6c8");
    this.body.roundRect(34, -32, 16, 7, 3).fill("#ff8a80");

    // antenna + flag
    this.flag.rect(26, -170, 3, 52).fill("#c9d6d4");
    this.flag.poly([29, -170, 58, -162, 29, -152]).fill(p.accent);
    this.flag.pivot.set(27, -122);
    this.flag.position.set(27, -122);
  }

  private drawFace() {
    const p = this.palette;
    const g = this.face;
    g.clear();
    g.roundRect(-42, -96, 72, 38, 10).fill(p.screen);
    if (this.mood === "hit") {
      for (const cx of [-22, 10]) {
        g.moveTo(cx - 7, -84).lineTo(cx + 7, -70).stroke({ width: 4, color: "#ff5a5f", cap: "round" });
        g.moveTo(cx + 7, -84).lineTo(cx - 7, -70).stroke({ width: 4, color: "#ff5a5f", cap: "round" });
      }
      return;
    }
    if (this.mood === "happy") {
      for (const cx of [-22, 10]) {
        g.arc(cx, -72, 8, Math.PI, 0).stroke({ width: 4, color: p.eye, cap: "round" });
      }
      return;
    }
    const closed = this.blink > 0;
    for (const cx of [-22, 10]) {
      if (closed) g.roundRect(cx - 8, -78, 16, 4, 2).fill(p.eye);
      else g.roundRect(cx - 6, -87, 12, 18, 6).fill(p.eye);
    }
  }

  /** Knock-over pose used after a hit. */
  setKnocked(t: number) {
    this.rig.rotation = -1.25 * t;
    this.rig.x = -18 * t;
    this.rig.y = -8 * Math.sin(t * Math.PI);
  }

  resetPose() {
    this.rig.rotation = 0;
    this.rig.x = 0;
    this.rig.y = 0;
    this.alpha = 1;
    this.setMood("idle");
  }
}
