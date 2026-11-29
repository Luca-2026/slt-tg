import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { HardwareAdvisor } from "@/features/room-planner/HardwareAdvisor";
import { PlannerControls } from "@/features/room-planner/PlannerControls";
import { DEFAULT_PLAN } from "@/features/room-planner/planner-engine";
import { roomWalls } from "@/features/room-planner/wall-geometry";

describe("free planning and full-height walls",()=>{
 it("allows dimensions and hardware selection without a contact or session",()=>{
  const change=vi.fn();render(<PlannerControls plan={DEFAULT_PLAN} readOnly={false} onChange={change}/>);
  fireEvent.change(screen.getByLabelText('Höhe in Metern'),{target:{value:'4.5'}});
  expect(change).toHaveBeenCalledWith(expect.objectContaining({height:4.5}));
 });
 it("allows recommendations before contact but requires explicit application",async()=>{
  const change=vi.fn();const request=vi.fn().mockResolvedValue({candidateId:'yealink-a40:ceiling',summary:'Geometrie bewertet',reasons:['Sicht geprüft'],checks:['Akustik prüfen']});
  render(<HardwareAdvisor plan={DEFAULT_PLAN} session={null} variants={[]} freePlanning requestOpenAdvice={request} onChange={change}/>);
  fireEvent.click(screen.getByRole('button',{name:'Mit KI bewerten'}));await screen.findByText('Geometrie bewertet');
  expect(request).toHaveBeenCalledWith(DEFAULT_PLAN);expect(change).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole('button',{name:'KI-Vorschlag übernehmen'}));expect(change).toHaveBeenCalledWith(expect.objectContaining({microphoneId:'shure-mxa920'}));
 });
 it("creates walls at the full manually set height and half-height centre",()=>{
  const low=roomWalls({...DEFAULT_PLAN,height:2.4}),high=roomWalls({...DEFAULT_PLAN,height:5});
  expect(low).toHaveLength(4);for(const w of low){expect(w.size[1]).toBe(2.4);expect(w.position[1]).toBe(1.2);}
  for(const w of high){expect(w.size[1]).toBe(5);expect(w.position[1]).toBe(2.5);}
 });
 it("preserves all six walls of an L-room at the chosen height",()=>{
  const walls=roomWalls({...DEFAULT_PLAN,height:4.2,outline:[{x:0,y:0},{x:8,y:0},{x:8,y:4},{x:4,y:4},{x:4,y:8},{x:0,y:8}]});
  expect(walls).toHaveLength(6);expect(walls.every(w=>w.size[1]===4.2)).toBe(true);expect(walls.map(w=>w.size[0])).toEqual([8,4,4,4,4,8]);
 });
});
