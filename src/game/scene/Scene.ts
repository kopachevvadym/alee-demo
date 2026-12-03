import { Application, Container, Graphics, Text, type TextStyleOptions } from "pixi.js";
import { Robot, type RobotPalette } from "./robot";
import { ease, lerp, tween, wait } from "./tween";
import { drawVehicle, randomVehicleKind, type VehicleShape } from "./vehicles";
import { mixColor } from "./colors";

/* World units: the scene is designed at 720 high and scaled to the canvas height. */
const WORLD_H = 720;
const START_W = 320; // sidewalk + depot before the first lane
const LANE_W = 176;
const FINISH_W = 380;
const GROUND_Y = 500; // robot's wheel line
const PAD_Y = GROUND_Y + 55;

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
    this.roadLayer.removeChildren().forEach((c) => c.destroy({ children: true }));
    this.padLayer.removeChildren().forEach((c) => c.destroy({ children: true }));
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
    this.vehicles.filter(v => v.lane <= lane).forEach(v => this.removeVehicle(v));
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
    const finishX = START_W + roadW;
    const roadLight = mixColor(p.road, "#8092b1", .12);
    const roadDark = mixColor(p.road, "#0b1229", .24);

    // Paved sidewalks with staggered joints and chamfered curb stones.
    for (const [left, width] of [[0,START_W], [finishX,FINISH_W]] as const) {
      g.rect(left,0,width,WORLD_H).fill(p.sidewalkLine);
      for (let row=0;row<12;row++) {
        for (let col=0;col<Math.ceil(width/64)+1;col++) {
          const xx=left+col*64-(row%2?32:0);
          const ax=Math.max(left,xx), bx=Math.min(left+width,xx+62);
          if (bx<=ax) continue;
          const tile=mixColor(p.sidewalk, row%3===0?"#a8b4c3":"#263346", (col+row)%3===0?.13:.04);
          g.roundRect(ax,row*60+1,bx-ax,58,3).fill(tile);
          g.rect(ax,row*60+2,bx-ax,2).fill({color:"#d4deed",alpha:.13});
        }
      }
    }
    // Road is a continuous illustrated surface: alternating lane panels,
    // fine grain, warm light pools and a subtle horizontal crosswalk band.
    g.rect(START_W,0,roadW,WORLD_H).fill(p.road);
    for(let lane=0;lane<this.lanes;lane++) {
      const x=START_W+lane*LANE_W;
      g.rect(x,0,LANE_W,WORLD_H).fill(lane%2===0?roadLight:roadDark);
      g.rect(x+5,0,5,WORLD_H).fill({color:"#151c32",alpha:.15});
      g.rect(x+LANE_W-9,0,5,WORLD_H).fill({color:"#a7bedb",alpha:.05});
      // Pale lamp pools, layered rather than a large filter texture.
      for(let j=0;j<4;j++) {
        g.ellipse(x+LANE_W/2,154,76-j*16,114-j*20).fill({color:"#f3d5a2",alpha:.022});
        g.ellipse(x+LANE_W/2,665,74-j*15,77-j*14).fill({color:"#e4b77c",alpha:.015});
      }
      for(let k=0;k<30;k++) {
        const px=x+this.rand()*LANE_W, py=this.rand()*WORLD_H;
        g.circle(px,py,.7+this.rand()*1.8).fill({color:k%2?"#dbe8ff":"#0c1322",alpha:.10});
      }
      // Reflective direction chevrons, kept away from the checkpoint labels.
      const dir=lane%2===0?1:-1, cy=lane%2===0?235:110;
      for(let k=0;k<2;k++) {
        const yy=cy+k*22*dir, cx=x+LANE_W/2;
        g.moveTo(cx-17,yy-10*dir).lineTo(cx,yy+3*dir).lineTo(cx+17,yy-10*dir)
          .stroke({color:p.roadLine,width:4,alpha:.20,cap:"round",join:"round"});
      }
    }
    g.rect(START_W,GROUND_Y+10,roadW,112).fill({color:"#0b152b",alpha:.13});
    // Dashed lane dividers with a narrow highlight for a painted feel.
    for(let lane=1;lane<this.lanes;lane++) {
      const x=START_W+lane*LANE_W;
      for(let y=6;y<WORLD_H;y+=86) {
        g.roundRect(x-4,y+2,8,50,3).fill({color:"#121d2c",alpha:.4});
        g.roundRect(x-3,y,6,47,2).fill(p.roadLine);
        g.roundRect(x-3,y+2,1.5,42,1).fill({color:"#e9f3ff",alpha:.28});
      }
    }
    // Raised curbs with brass reflectors.
    for(const x of [START_W-24,finishX]) {
      g.rect(x,0,24,WORLD_H).fill("#263447");
      g.rect(x+2,0,19,WORLD_H).fill("#9cadbb");
      g.rect(x+4,0,3,WORLD_H).fill("#d0dfea");
      for(let y=0;y<WORLD_H;y+=48) {
        g.rect(x+2,y,19,2).fill("#4a5c72");
        if(y%96===0)g.roundRect(x+9,y+10,6,23,2).fill("#e9b96e");
      }
    }
    this.roadLayer.addChild(g);
    this.drawDepot();
    this.drawHouse(finishX+24);
    this.drawStreetFurniture(0,START_W-24);
    this.drawStreetFurniture(finishX+24,FINISH_W-24);
  }

  private drawStreetFurniture(left:number,width:number) {
    const g=new Graphics();
    const p=this.palette;
    // Two inset planters with layered greenery, pots and leaves.
    for(const [x,y] of [[left+42,500],[left+width-48,655]] as const) {
      g.ellipse(x+6,y+14,34,23).fill({color:"#07121f",alpha:.30});
      g.roundRect(x-25,y-24,50,47,10).fill("#283a4b").stroke({color:"#142335",width:2});
      g.roundRect(x-27,y-26,54,38,10).fill("#a48567").stroke({color:"#544b49",width:2});
      g.ellipse(x,y-17,21,11).fill("#3c393b");
      for(let i=0;i<7;i++) {
        const a=i*Math.PI*2/7, xx=x+Math.cos(a)*13, yy=y-27+Math.sin(a)*11;
        g.ellipse(xx+2,yy+2,15,10).fill("#12564e");
        g.ellipse(xx,yy-2,13,9).fill(i%2?"#3bc49a":"#25896e");
        g.ellipse(xx-2,yy-5,6,3).fill({color:"#c7f9ad",alpha:.42});
      }
    }
    // Original brass street lamp and its soft pool of light.
    const sx=left+width-29,sy=357;
    for(let i=0;i<4;i++)g.ellipse(sx-18,sy+16,63-i*11,44-i*7).fill({color:"#ffd18a",alpha:.045});
    g.ellipse(sx+4,sy+32,22,10).fill({color:"#0a1526",alpha:.4});
    g.roundRect(sx-12,sy+19,24,17,6).fill("#34495e").stroke({color:"#142337",width:2});
    g.roundRect(sx-4,sy-52,8,78,4).fill("#536d83").stroke({color:"#15263b",width:2});
    g.roundRect(sx-3,sy-53,3,75,2).fill("#a7bcca");
    g.roundRect(sx-32,sy-59,36,13,6).fill("#34465f").stroke({color:"#12233c",width:2});
    g.roundRect(sx-29,sy-50,24,8,4).fill("#ffdf9a");
    g.roundRect(sx-27,sy-49,18,4,2).fill("#fff7dc");
    // Painted safety stripes frame the robot's parking bay.
    if(left===0) {
      for(let i=0;i<4;i++)g.roundRect(94+i*30,GROUND_Y+32,20,5,2).fill({color:p.accent,alpha:.37});
    }
    this.roadLayer.addChild(g);
  }

  private drawDepot() {
    const p=this.palette;
    const g=new Graphics();
    const edge="#142339";
    g.roundRect(24,91,252,246,18).fill({color:"#081323",alpha:.38});
    // Metal-clad arcade depot, sidewall and lit loading entrance.
    g.roundRect(15,84,253,235,16).fill("#334b60").stroke({color:edge,width:4});
    g.roundRect(24,93,235,207,13).fill("#586d80").stroke({color:"#7d94a4",width:2});
    g.roundRect(32,149,220,146,11).fill("#26384d").stroke({color:edge,width:3});
    g.roundRect(47,165,190,127,9).fill("#0c182d").stroke({color:"#7293a5",width:3});
    for(let row=0;row<6;row++) {
      g.roundRect(52,172+row*18,180,15,3).fill(row%2?"#283e51":"#354e62");
      g.rect(54,173+row*18,176,2).fill("#65889b");
    }
    g.roundRect(15,81,253,64,15).fill(p.bodyDark).stroke({color:edge,width:3});
    g.roundRect(19,86,245,48,12).fill(p.body).stroke({color:mixColor(p.body,"#fff",.48),width:2});
    g.roundRect(26,92,231,6,3).fill({color:"#fff",alpha:.24});
    g.roundRect(25,134,230,8,4).fill(p.accent);
    g.roundRect(62,303,161,13,5).fill("#273b4c").stroke({color:edge,width:2});
    for(const x of [38,245]) {
      g.roundRect(x-5,154,10,24,4).fill("#1d3449");
      g.roundRect(x-2,158,4,14,2).fill("#ffe39e");
    }
    // Raised charging portal/parking pedestal.
    g.ellipse(200,GROUND_Y+7,79,23).fill({color:"#071223",alpha:.35});
    g.roundRect(120,GROUND_Y-9,160,25,12).fill("#23394b").stroke({color:"#101e31",width:2});
    g.roundRect(124,GROUND_Y-13,152,21,10).fill(p.bodyDark).stroke({color:p.accent,width:2});
    g.roundRect(134,GROUND_Y-9,132,4,2).fill(p.accent);
    for(let i=0;i<5;i++)g.roundRect(139+i*24,GROUND_Y+1,12,3,1.5).fill("#89e4c4");
    // A stack of parcels by the depot.
    for(const [x,y,w,h] of [[31,345,39,30],[49,322,38,28],[75,349,38,26]] as const) {
      g.roundRect(x+3,y+4,w,h,4).fill({color:"#0b1725",alpha:.32});
      g.roundRect(x,y,w,h,4).fill("#d39d5b").stroke({color:"#755135",width:2});
      g.roundRect(x+2,y+2,w-4,5,2).fill("#f4d195");
      g.rect(x+w/2-4,y,8,h).fill("#fce7ad");
      g.roundRect(x+5,y+h-9,12,6,2).fill("#fff8df");
    }
    this.roadLayer.addChild(g);
    const sign=this.text(this.hubLabel.toUpperCase(),25,p.passedText,"800");
    sign.position.set(142,111);
    this.roadLayer.addChild(sign);
  }

  private drawHouse(x: number) {
    const p=this.palette;
    const g=new Graphics();
    const edge="#15243b";
    // A boutique, illuminated parcel destination with a copper roof.
    g.roundRect(x+48,83,275,299,20).fill({color:"#091426",alpha:.35});
    g.roundRect(x+53,75,259,289,17).fill("#d2bba0").stroke({color:edge,width:4});
    g.roundRect(x+63,90,240,260,12).fill("#f2daba").stroke({color:"#fff0d4",width:2});
    g.poly([x+31,87,x+182,3,x+337,87,x+316,107,x+183,35,x+49,108]).fill("#543a54").stroke({color:edge,width:4});
    g.poly([x+38,80,x+182,1,x+330,80,x+314,92,x+183,27,x+52,94]).fill(p.accent).stroke({color:edge,width:3});
    g.moveTo(x+45,79).lineTo(x+182,8).lineTo(x+320,80).stroke({color:"#ffe8b0",width:4});
    for(const wx of [x+88,x+226]) {
      g.roundRect(wx-4,128,64,80,9).fill("#af8a7c").stroke({color:edge,width:2});
      g.roundRect(wx,132,56,70,7).fill("#32617d").stroke({color:"#263b59",width:3});
      g.roundRect(wx+5,137,46,60,5).fill("#6bbac9");
      g.rect(wx+27,136,3,62).fill("#d9f0e4");
      g.rect(wx+4,166,48,3).fill("#d9f0e4");
      g.poly([wx+7,139,wx+38,139,wx+11,169]).fill({color:"#efffff",alpha:.3});
    }
    g.roundRect(x+142,224,84,140,10).fill(edge);
    g.roundRect(x+150,231,69,132,7).fill(p.bodyDark).stroke({color:p.body,width:2});
    g.roundRect(x+157,239,55,50,5).fill(p.body).stroke({color:"#b4e2d3",width:1.5});
    g.circle(x+207,313,5).fill("#ffe4a2");
    g.roundRect(x+126,362,116,13,5).fill("#48586a");
    g.roundRect(x+110,375,145,9,4).fill("#b8abb0");
    g.roundRect(x+128,GROUND_Y-40,118,72,12).fill("#243f4c").stroke({color:p.accent,width:3});
    g.roundRect(x+135,GROUND_Y-33,104,58,8).fill(p.bodyDark).stroke({color:p.body,width:1.5});
    this.roadLayer.addChild(g);
    const mat=this.text("DELIVER",18,"#fff1b3","800");
    mat.position.set(x+187,GROUND_Y-4);
    this.roadLayer.addChild(mat);
  }

  private addPad(lane: number, multiplier: number) {
    const root=new Container();
    root.position.set(this.laneX(lane),PAD_Y);
    const g=new Graphics();
    const label=this.text(`${multiplier.toFixed(2)}×`,30,this.palette.padText,"800");
    label.style.stroke={color:"#132137",width:1.8,join:"round"};
    root.addChild(g,label);
    this.padLayer.addChild(root);
    const pad: Pad={root,g,label,state:"future",pulse:0};
    this.pads.push(pad);
    this.setPad(pad,"future");
  }

  private setPad(pad: Pad,state: PadState) {
    const p=this.palette;
    pad.state=state;
    pad.root.scale.set(1);
    const g=pad.g;
    g.clear();
    const active=state==="next";
    const passed=state==="passed";
    const hit=state==="hit";
    const main=passed?p.passed:hit?p.danger:active?p.accent:p.pad;
    const edge=mixColor(main,"#142237",.52);
    const highlight=mixColor(main,"#fff8dc",.55);
    // Faceted checkpoint medallions, visibly different from manhole graphics.
    const oct=(r:number,y=0)=>Array.from({length:8},(_,i)=>{
      const a=(i*45+22.5)*Math.PI/180;
      return [Math.cos(a)*r,Math.sin(a)*r+y];
    }).flat();
    if(active||passed) {
      for(let i=0;i<3;i++)g.circle(0,0,72+i*6).fill({color:main,alpha:.035});
    }
    g.ellipse(0,10,65,59).fill({color:"#0b1325",alpha:.32});
    g.poly(oct(65,7)).fill(edge).stroke({color:"#111b2c",width:3});
    g.poly(oct(65)).fill(main).stroke({color:highlight,width:state==="future"?1.8:3});
    g.poly(oct(56)).fill(mixColor(main,"#122139",state==="future"?.58:.68)).stroke({color:edge,width:2});
    g.poly(oct(48)).fill(mixColor(main,"#29394d",.45)).stroke({color:highlight,width:1,alpha:.55});
    // Eight metallic rivets, inner halo and a small geometric emblem.
    for(let i=0;i<8;i++) {
      const a=i*Math.PI/4;
      g.circle(Math.cos(a)*57,Math.sin(a)*57,3).fill(highlight).stroke({color:edge,width:1});
    }
    g.poly([-7,-38,0,-45,7,-38,0,-31]).fill(highlight);
    g.moveTo(-21,31).lineTo(21,31).stroke({color:highlight,width:2,alpha:.7,cap:"round"});
    pad.label.alpha=state==="future"?.85:1;
    pad.label.style.fill=hit?"#fff4f2":"#fff5d7";
  }

  private markNext() {
    const next = this.pads[this.robotLane];
    if (next && next.state === "future") this.setPad(next, "next");
  }

  private addBarrier(lane: number) {
    const p=this.palette;
    const x=this.laneX(lane);
    const g=new Graphics();
    for(const y of [GROUND_Y-190,GROUND_Y+157]) {
      const left=x-LANE_W/2+12;
      const width=LANE_W-24;
      g.roundRect(left+3,y-5,width,17,6).fill({color:"#10192d",alpha:.32});
      g.roundRect(left,y-7,width,14,5).fill("#233b4c").stroke({color:"#14263b",width:2});
      g.roundRect(left+5,y-5,width-10,10,4).fill(p.accent);
      for(let i=0;i<5;i++)g.poly([left+11+i*26,y-5,left+21+i*26,y-5,left+15+i*26,y+5,left+5+i*26,y+5]).fill("#27354b");
      for(const xx of [left,left+width]) {
        g.circle(xx,y,13).fill("#263e52").stroke({color:"#132237",width:2});
        g.circle(xx,y,8).fill("#83f3bd").stroke({color:"#bafada",width:2});
        g.circle(xx-2,y-2,3).fill("#d4ffe8");
      }
    }
    g.alpha=0;
    this.barrierLayer.addChild(g);
    void tween(this.app.ticker,250,(t)=>(g.alpha=t));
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
      const g = new Graphics().star(0, 0, 4, 11, 3.5).fill(i % 3 === 0 ? "#fff0bb" : color).stroke({color:"#fff5d6",width:1,alpha:.7});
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
      const g = new Graphics();
      if (i % 5 === 0) g.star(0,0,4,7,2.5).fill("#ffe9a2");
      else g.roundRect(-5,-3,10,6,2).fill(colors[i % colors.length]!);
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
