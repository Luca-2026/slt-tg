import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ContactGate } from "@/features/room-planner/ContactGate";
import { DEFAULT_PLAN, createVariant } from "@/features/room-planner/planner-engine";
import { LOCAL_TEST_PLAN_KEY, saveLocalTestPlan } from "@/features/room-planner/local-test-plan";
import { createPlannerSession } from "@/features/room-planner/planner-api";
vi.mock("@/features/room-planner/planner-api", () => ({createPlannerSession:vi.fn(),PlannerApiError:class extends Error{}}));
beforeEach(()=>{vi.clearAllMocks();localStorage.clear();});
describe("explicit local preview planning",()=>{
 it("requires all four contact fields even when no PHP session exists, and never sends them",()=>{
  const onLocal=vi.fn(),onServer=vi.fn();render(<ContactGate plan={DEFAULT_PLAN} csrf={null} capabilities={null} onUnlocked={onServer} exportOnly onLocalTest={onLocal}/>);
  fireEvent.click(screen.getByRole('button',{name:'Kontaktdaten bestätigen und exportieren'}));expect(onLocal).not.toHaveBeenCalled();
  for(const [label,value] of [['Firma *','Test GmbH'],['Ansprechpartner *','Test Person'],['E-Mail *','test@example.invalid']])fireEvent.change(screen.getByLabelText(label),{target:{value}});
  fireEvent.click(screen.getByRole('button',{name:'Kontaktdaten bestätigen und exportieren'}));expect(onLocal).not.toHaveBeenCalled();
  fireEvent.change(screen.getByLabelText('Standort / Ort *'),{target:{value:'Testort'}});
  fireEvent.click(screen.getByRole('button',{name:'Kontaktdaten bestätigen und exportieren'}));
  expect(onLocal).toHaveBeenCalledWith({company:'Test GmbH',contactName:'Test Person',email:'test@example.invalid',location:'Testort'});
  expect(createPlannerSession).not.toHaveBeenCalled();expect(onServer).not.toHaveBeenCalled();
 });
 it("does not unlock or send on a failed local write",()=>{
  const unlocked=vi.fn();const onLocal=()=>{saveLocalTestPlan({setItem(){throw new Error('blocked');},getItem(){return null;}},DEFAULT_PLAN,[]);unlocked();};
  render(<ContactGate plan={DEFAULT_PLAN} csrf={null} capabilities={null} onUnlocked={vi.fn()} exportOnly onLocalTest={onLocal}/>);
  for(const [label,value] of [['Firma *','Test GmbH'],['Ansprechpartner *','Test Person'],['E-Mail *','test@example.invalid'],['Standort / Ort *','Testort']])fireEvent.change(screen.getByLabelText(label),{target:{value}});
  fireEvent.click(screen.getByRole('button',{name:'Kontaktdaten bestätigen und exportieren'}));expect(unlocked).not.toHaveBeenCalled();expect(createPlannerSession).not.toHaveBeenCalled();
 });
 it("stores and reads back actual geometry and variants, excluding contact and private background",()=>{
  const plan=Object.assign({},structuredClone(DEFAULT_PLAN),{width:8,contact:{email:'private@example.invalid'},background:'data:image/png;base64,private'});
  const variant=createVariant(plan,1);const saved=saveLocalTestPlan(localStorage,plan,[variant]);
  const persisted=JSON.parse(localStorage.getItem(LOCAL_TEST_PLAN_KEY)??'null');expect(persisted).toEqual(saved);
  expect(saved.plan.width).toBe(8);expect(saved.variants[0].plan.width).toBe(8);expect(saved.mode).toBe('local-test');
  expect(JSON.stringify(persisted)).not.toContain('private@example.invalid');expect(JSON.stringify(persisted)).not.toContain('data:image');
 });
 it("rejects failed readback and invalid geometry instead of returning accepted state",()=>{
  expect(()=>saveLocalTestPlan({setItem(){},getItem(){return null;}},DEFAULT_PLAN,[])).toThrow();
  expect(()=>saveLocalTestPlan(localStorage,{...DEFAULT_PLAN,width:1},[])).toThrow();expect(localStorage.getItem(LOCAL_TEST_PLAN_KEY)).toBeNull();
 });
});
