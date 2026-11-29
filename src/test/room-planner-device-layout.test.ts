import { describe,expect,it } from "vitest";
import {DEFAULT_PLAN,buildBom} from "@/features/room-planner/planner-engine";
import {displayPosition,moveDisplay,resizeRoom,deskDevices} from "@/features/room-planner/device-layout";
import {cablingRequirements} from "@/features/room-planner/cabling-requirements";
import {createDxf} from "@/features/room-planner/planner-export";
import {saveLocalTestPlan} from "@/features/room-planner/local-test-plan";
import {isPlanWithinBounds} from "@/features/room-planner/planner-validation";
import {applyOutline} from "@/features/room-planner/room-geometry";
describe('Display und Tischgeraete',()=>{
 it('haelt das Display bei Breitenwechsel von 7,2 auf 12m mittig',()=>{
  const p=resizeRoom(DEFAULT_PLAN,'width',12);
  expect(displayPosition(p).x).toBe(6);expect(p.camera.x).toBe(6);expect(p.table.x).toBe(6);
 });
 it('erhaelt eine bewusst seitliche Displayposition proportional',()=>{
  const p=resizeRoom({...DEFAULT_PLAN,display:{x:2.4,y:.3}},'width',12);
  expect(p.display?.x).toBeCloseTo(4);expect(p.display?.y).toBe(.3);
 });
 it('verschiebt das Display samt Kamera und Frontlautsprechern ohne Tischbewegung',()=>{
  const p={...DEFAULT_PLAN,display:{x:3.6,y:.25},speakerId:'front-column' as const,speakers:[{x:2,y:.3},{x:5,y:.3}]};
  const next=moveDisplay(p,{x:4.6,y:1.25});
  expect(next.display).toEqual({x:4.6,y:1.25});expect(next.camera.x).toBeCloseTo(4.6);expect(next.camera.y).toBeCloseTo(1.45);expect(next.speakers[0].x).toBeCloseTo(3);expect(next.speakers[0].y).toBeCloseTo(1.3);expect(next.table).toEqual(p.table);
 });
 it('haelt das Display bei Verschieben im Raum und akzeptiert keine ungueltigen Zahlen',()=>{
  const next=moveDisplay(DEFAULT_PLAN,{x:100,y:100});
  expect(isPlanWithinBounds(next)).toBe(true);expect(next.display?.x).toBeLessThanOrEqual(DEFAULT_PLAN.width-DEFAULT_PLAN.displaySize*.011);
  expect(moveDisplay(DEFAULT_PLAN,{x:NaN,y:0})).toBe(DEFAULT_PLAN);
 });
 it('zeigt Touchpanel und Tischanschlussfeld nur optional und bewegt beide mit dem Tisch',()=>{
  expect(deskDevices(DEFAULT_PLAN)).toEqual([]);
  const p={...DEFAULT_PLAN,touchPanel:true,tableConnection:true};
  const devices=deskDevices(p),moved=deskDevices({...p,table:{x:4.6,y:5.8}});
  expect(devices.map(d=>d.id)).toEqual(['touch-panel','table-connection']);
  for(let i=0;i<2;i++){expect(moved[i].point.x-devices[i].point.x).toBeCloseTo(1);expect(moved[i].point.y-devices[i].point.y).toBeCloseTo(1);}
  expect(buildBom(p).find(l=>l.key==='touch-panel')?.quantity).toBe(1);
  expect(buildBom(p).find(l=>l.key==='table-connection')?.quantity).toBe(1);
 });
 it('erhaelt Display und Optionen in lokalem Snapshot und DXF',()=>{
  const p={...DEFAULT_PLAN,display:{x:4,y:1},touchPanel:true,tableConnection:true};
  const memory=new Map<string,string>();const store={setItem:(k:string,v:string)=>{memory.set(k,v);},getItem:(k:string)=>memory.get(k)??null};
  const saved=saveLocalTestPlan(store,p,[]);expect(saved.plan.display).toEqual({x:4,y:1});expect(saved.plan.touchPanel).toBe(true);expect(saved.plan.tableConnection).toBe(true);
  const dxf=createDxf(p);expect(dxf).toContain('8\nDISPLAY\n10\n3.054');expect(dxf).toContain('8\nTOUCHPANEL');expect(dxf).toContain('8\nTISCHANSCHLUSSFELD');
 });
 it('passt eine explizite Displayposition bei neuem L-Grundriss an',()=>{
  const next=applyOutline({...DEFAULT_PLAN,display:{x:7,y:7}},[{x:0,y:0},{x:8,y:0},{x:8,y:4},{x:4,y:4},{x:4,y:8},{x:0,y:8}],1,3);
  expect(isPlanWithinBounds(next)).toBe(true);expect(next.display).toEqual(next.camera);
 });
});
describe('Verkabelungsanforderungen',()=>{
 it('fordert Touchpanelverkabelung nur bei aktivem Panel',()=>{
  expect(cablingRequirements(DEFAULT_PLAN).some(r=>r.id==='touch-panel')).toBe(false);
  expect(cablingRequirements({...DEFAULT_PLAN,touchPanel:true}).find(r=>r.id==='touch-panel')?.connections).toContain('PoE');
 });
 it('fordert Tischanschlussfeldverkabelung nur bei aktivem Feld',()=>{
  expect(cablingRequirements(DEFAULT_PLAN).some(r=>r.id==='table-connection')).toBe(false);
  expect(cablingRequirements({...DEFAULT_PLAN,tableConnection:true}).find(r=>r.id==='table-connection')?.connections).toContain('230 V');
 });
 it('trennt Kamera, Mikrofon und Lautsprecherleitungen und erfindet keine Kabellaengen',()=>{
  const r=cablingRequirements({...DEFAULT_PLAN,microphoneId:'shure-mxa920',speakerId:'front-column'});
  expect(r.find(r=>r.id==='microphone')?.connections).toContain('DSP/AEC');expect(r.find(r=>r.id==='speakers')?.connections).toContain('2 Lautsprecherpositionen');expect(r.find(r=>r.id==='routes')?.check).toContain('Keine ermittelten Kabellängen');
 });
});
