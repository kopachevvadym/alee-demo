import { Graphics } from "pixi.js";
import { mixColor } from "./colors";

/** Top-down, beveled arcade vehicles, front pointing down (+y). */
export type VehicleKind = "van" | "hatch" | "bus" | "scooter";
const BODY_COLORS = ["#E5E9F6", "#40A9EB", "#F36574", "#F6C04D", "#A675E7", "#47DAAC", "#E8DB64"];
export interface VehicleShape { g: Graphics; length: number; width: number }

export function drawVehicle(kind: VehicleKind, colorIndex: number): VehicleShape {
  const color = BODY_COLORS[colorIndex % BODY_COLORS.length]!;
  const dark = mixColor(color, "#12203b", .55);
  const light = mixColor(color, "#ffffff", .65);
  const edge = "#142036";
  const g = new Graphics();
  const dims: Record<VehicleKind, [number, number]> = { van: [92, 176], hatch: [84, 140], bus: [104, 250], scooter: [40, 84] };
  const [w,l] = dims[kind];
  const x = -w/2, y = -l/2;
  // Contact shadow and small headlight cones integrated into the object.
  g.roundRect(x+5,y+8,w+7,l+7,17).fill({color:"#080c1c",alpha:.30});
  const headY = y+l;
  for (const cx of [-w*.3,w*.3]) {
    g.poly([cx-5,headY-5,cx+5,headY-5,cx+19,headY+46,cx-19,headY+46]).fill({color:"#fff1c1",alpha:.06});
  }
  if (kind === "scooter") {
    g.roundRect(-8,y,16,l,7).fill(edge).stroke({color:"#090e18",width:2});
    g.roundRect(x,y+15,w,48,14).fill(dark).stroke({color:edge,width:2});
    g.roundRect(x+3,y+17,w-6,37,12).fill(color).stroke({color:light,width:2});
    g.circle(0,y+39,15).fill("#18243a").stroke({color:edge,width:2});
    g.circle(0,y+37,12).fill(light);
    g.roundRect(-9,y+36,18,7,3).fill("#253a59");
    g.roundRect(-22,y+l-14,44,6,3).fill(edge);
    g.roundRect(-5,y+l-8,10,8,3).fill("#fff2b6").stroke({color:"#a57b3e",width:1.5});
    return {g,length:l,width:w};
  }
  // Four tires slightly proud of the wheel wells.
  for (const ty of [y + l*.20, y + l*.76]) {
    for (const tx of [x-3,x+w-10]) {
      g.roundRect(tx,ty,13,27,5).fill("#0d1421").stroke({color:"#293648",width:2});
      g.roundRect(tx+3,ty+4,7,19,3).fill("#354456");
    }
  }
  g.roundRect(x,y,w,l,17).fill(dark).stroke({color:edge,width:4});
  g.roundRect(x+3,y+2,w-6,l-9,15).fill(color).stroke({color:light,width:1.7});
  g.roundRect(x+7,y+5,w-14,12,6).fill(light);
  g.roundRect(x+4,y+l-22,w-8,17,8).fill(dark);
  // Main cabin roof, raised molding and body-side bevels.
  const roofTop = y + (kind === "bus" ? 18 : l*.20);
  const roofLen = kind === "bus" ? l-77 : kind === "van" ? l*.43 : l*.38;
  g.roundRect(x+9,roofTop,w-18,roofLen,13).fill(dark).stroke({color:edge,width:2});
  g.roundRect(x+12,roofTop+3,w-24,roofLen-6,10).fill(color);
  g.roundRect(x+15,roofTop+6,w-30,8,4).fill(light);
  g.roundRect(x+5,y+25,5,l-55,2.5).fill({color:light,alpha:.55});
  g.roundRect(x+w-10,y+25,5,l-55,2.5).fill({color:edge,alpha:.22});
  if (kind === "van") {
    // Cargo roof rails and a painted delivery badge.
    for (let i=0;i<3;i++) g.roundRect(x+17,roofTop+16+i*16,w-34,4,2).fill({color:edge,alpha:.22});
    g.roundRect(-15,roofTop+roofLen*.45,30,21,5).fill(dark).stroke({color:light,width:1.5});
    g.poly([-8,roofTop+roofLen*.45+10,0,roofTop+roofLen*.45+4,8,roofTop+roofLen*.45+10,0,roofTop+roofLen*.45+17]).fill("#ffdfa0");
  } else if (kind === "bus") {
    for (let i=0;i<6;i++) for(const sx of [x+4,x+w-13]) {
      g.roundRect(sx,y+25+i*28,9,20,3).fill("#263e61").stroke({color:"#9fcbe2",width:1});
    }
    g.roundRect(x+22,roofTop+17,w-44,roofLen-34,8).fill(light);
    for (let i=0;i<5;i++) g.roundRect(x+27,roofTop+27+i*25,w-54,4,2).fill(dark);
  } else {
    g.roundRect(x+12,y+15,w-24,24,8).fill("#254564").stroke({color:edge,width:2.5});
    g.roundRect(x+17,y+18,w-34,5,2.5).fill("#97d8f0");
  }
  // Windshield, reflection, central divider and mirrors.
  const wy = y+l-57;
  g.roundRect(x+10,wy,w-20,29,7).fill("#213854").stroke({color:edge,width:3});
  g.roundRect(x+13,wy+3,w-26,23,5).fill("#5d9ebc");
  g.poly([x+16,wy+6,x+w-17,wy+6,x+w-27,wy+13,x+22,wy+19]).fill({color:"#dbfbff",alpha:.44});
  g.moveTo(0,wy+2).lineTo(0,wy+26).stroke({color:"#142b40",width:3});
  for(const mx of [x-7,x+w-1]) {
    g.roundRect(mx,wy-8,8,16,3).fill(dark).stroke({color:edge,width:2});
    g.roundRect(mx+1,wy-6,6,4,1.5).fill(light);
  }
  // Front fascia, chrome accents, rear lamps.
  g.roundRect(x+9,y+l-25,w-18,8,3).fill(light);
  g.roundRect(-12,y+l-17,24,11,3).fill("#222c3a");
  for(let i=0;i<3;i++)g.roundRect(-9+i*7,y+l-15,3,7,1).fill("#a1adc3");
  for (const lx of [x+7,x+w-25]) {
    g.roundRect(lx,y+l-17,18,11,4).fill("#fff1c8").stroke({color:edge,width:2});
    g.roundRect(lx+3,y+l-15,12,4,2).fill("#ffffff");
  }
  for(const lx of [x+7,x+w-23]) {
    g.roundRect(lx,y+4,16,8,3).fill("#ed4762").stroke({color:edge,width:1.8});
    g.roundRect(lx+2,y+5,12,3,1.5).fill("#ffb6a5");
  }
  return {g,length:l,width:w};
}
export function randomVehicleKind(r: number): VehicleKind {
  if (r<.35) return "hatch";
  if (r<.7) return "van";
  if (r<.85) return "scooter";
  return "bus";
}
