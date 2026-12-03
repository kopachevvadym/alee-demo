import { Container, Graphics } from "pixi.js";
import { mixColor } from "./colors";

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
  private lastClosed = false;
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
    if (this.mood === "idle" && this.lastClosed !== (this.blink > 0)) this.drawFace();
  }

  private drawStatic() {
    const p = this.palette;
    const g = this.body;
    const edge = "#101d30";
    const light = mixColor(p.body, "#ffffff", .65);
    // Soft multi-layer contact shadow.
    for (let i = 0; i < 4; i++) this.shadow.ellipse(3, 5, 70 - i * 6, 17 - i * 2).fill({ color: 0x070911, alpha: .10 });

    // Three chunky rubber wheels with brushed-metal hubs and treads.
    for (const x of [-44, 0, 44]) {
      this.wheels.circle(x, -11, 18).fill(edge).stroke({ color: "#0a101a", width: 3 });
      this.wheels.circle(x, -11, 14).fill("#354052");
      for (let i = 0; i < 10; i++) {
        const a = i * Math.PI / 5;
        this.wheels.circle(x + Math.cos(a) * 14, -11 + Math.sin(a) * 14, 2.2).fill("#151d2a");
      }
      this.wheels.circle(x, -11, 8).fill("#a6c2d4").stroke({ color: "#52687b", width: 2 });
      this.wheels.circle(x, -11, 3.5).fill("#394d67");
    }

    // Rounded chassis: dark side extrusion, heavy rim, illuminated shell and accent trim.
    g.roundRect(-64, -119, 136, 101, 23).fill(edge).stroke({ color: "#0c1322", width: 3 });
    g.roundRect(-57, -112, 124, 91, 20).fill(p.bodyDark);
    g.roundRect(-67, -120, 125, 94, 22).fill(p.body).stroke({ color: edge, width: 3 });
    g.roundRect(-62, -114, 115, 24, 12).fill(light);
    g.roundRect(-63, -106, 117, 39, 15).fill(p.body);
    g.roundRect(-67, -48, 125, 24, 11).fill("#2b3e54").stroke({ color: edge, width: 2 });
    g.roundRect(-64, -54, 122, 9, 4).fill(p.accent).stroke({ color: edge, width: 1.5 });
    g.roundRect(-59, -53, 112, 3, 1.5).fill(mixColor(p.accent, "#fff7cb", .57));
    g.roundRect(50, -100, 15, 44, 5).fill(p.bodyDark).stroke({ color: edge, width: 1.5 });
    for (let i = 0; i < 4; i++) g.roundRect(55, -94 + i * 8, 5, 4, 1.5).fill("#1a3340");
    // Front headlights, bumper and two screw caps.
    for (const x of [-49, 36]) {
      g.roundRect(x-4, -42, 18, 9, 4).fill("#f9d27e").stroke({ color: edge, width: 1.5 });
      g.roundRect(x-2, -41, 11, 3, 1.4).fill("#fffcec");
    }
    g.roundRect(-27, -36, 54, 5, 2.5).fill("#91a9bd");
    g.roundRect(-23, -33, 46, 3, 1.5).fill("#141e2d");
    g.roundRect(-67, -120, 125, 7, 3).fill({ color: "#ffffff", alpha: .18 });
    g.circle(-57, -107, 3).fill("#b1f4df");
    g.circle(45, -107, 3).fill("#b1f4df");

    // Signature parcel with bevelled lid, gold tape and a shipping label.
    g.poly([-47,-120, -48,-148, -23,-161, 27,-152, 45,-138, 45,-119]).fill("#122433").stroke({color:edge,width:3});
    g.poly([-45,-146, -22,-158, 38,-143, 15,-130]).fill("#f6d18b").stroke({color:edge,width:2});
    g.poly([-45,-146, 15,-130, 15,-111, -45,-124]).fill("#c9853d").stroke({color:edge,width:2});
    g.poly([15,-130, 38,-143, 38,-121, 15,-111]).fill("#9b5c2e").stroke({color:edge,width:2});
    g.poly([-15,-155, 1,-151, -21,-139, -21,-119, -31,-122, -31,-141]).fill("#ffedb6");
    g.poly([-9,-135, 8,-132, 8,-123, -9,-126]).fill("#fff7df");
    g.moveTo(-6,-132).lineTo(4,-130).stroke({color:"#a48b64",width:1.4});

    // Spring aerial; the flag retains its existing wobble animation.
    this.flag.roundRect(48, -176, 4, 62, 2).fill("#b4d5e0").stroke({ color: edge, width: 1.4 });
    this.flag.circle(50, -176, 5).fill(p.accent).stroke({ color: edge, width: 1.5 });
    this.flag.poly([52,-172, 77,-164, 52,-155]).fill(p.accent).stroke({color:edge,width:2});
    this.flag.poly([54,-169, 68,-164, 54,-164]).fill("#fff1ae");
    this.flag.pivot.set(50, -120);
    this.flag.position.set(50, -120);
  }

  private drawFace() {
    const p = this.palette;
    const g = this.face;
    const closed = this.blink > 0;
    this.lastClosed = closed;
    g.clear();
    // Deep glass visor with an inset bezel and reflective highlight.
    g.roundRect(-55, -105, 103, 50, 15).fill("#14283d").stroke({ color: "#0c1727", width: 2.5 });
    g.roundRect(-50, -100, 93, 40, 11).fill(p.screen).stroke({ color: "#607d96", width: 1.5 });
    g.poly([-45,-95, 36,-95, 24,-86, -45,-89]).fill({color:"#9ad5ff",alpha:.14});

    for (const cx of [-29, 15]) {
      if (this.mood === "hit") {
        g.moveTo(cx-7,-90).lineTo(cx+7,-73).moveTo(cx+7,-90).lineTo(cx-7,-73)
          .stroke({ width: 4, color: "#ff777a", cap: "round" });
      } else if (this.mood === "happy") {
        g.arc(cx, -77, 9, Math.PI, 0).stroke({ width: 4.5, color: p.eye, cap: "round" });
      } else if (closed) {
        g.roundRect(cx-8,-83,16,4,2).fill(p.eye);
      } else {
        g.roundRect(cx-10,-94,20,25,8).fill({color:p.eye,alpha:.14});
        g.roundRect(cx-7,-91,14,19,7).fill(p.eye);
        g.circle(cx-2,-86,2).fill("#ffffff");
      }
    }
    if (this.mood !== "hit") g.moveTo(-10,-76).quadraticCurveTo(-5,-69,1,-76)
      .stroke({color:p.eye,width:2.5,cap:"round"});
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
