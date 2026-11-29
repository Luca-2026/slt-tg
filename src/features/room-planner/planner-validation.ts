import type { PlannerContact, RoomPlan } from "./planner-types";

import { validOutline, roomContains } from "./room-geometry";

export type ContactErrors = Partial<Record<keyof PlannerContact, string>>;

export function validateContact(contact: PlannerContact): ContactErrors {
  const errors: ContactErrors = {};
  if (contact.company.trim().length < 2) errors.company = "Bitte die Firma mit mindestens zwei Zeichen angeben.";
  if (contact.contactName.trim().length < 2) errors.contactName = "Bitte den Ansprechpartner mit mindestens zwei Zeichen angeben.";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact.email.trim()) || contact.email.trim().length > 254) errors.email = "Bitte eine gültige E-Mail-Adresse angeben.";
  if (contact.location.trim().length < 2) errors.location = "Bitte den Standort oder Ort angeben.";
  return errors;
}

export function isPlanWithinBounds(plan: RoomPlan): boolean {
  const points = [plan.table, plan.camera, plan.microphone, ...plan.speakers, ...(plan.display ? [plan.display] : [])];
  return plan.width >= 3 && plan.width <= 20 && plan.length >= 3 && plan.length <= 25 && plan.height >= 2.4 && plan.height <= 6
    && Number.isInteger(plan.seatCount) && plan.seatCount >= 2 && plan.seatCount <= 24
    && (plan.touchPanel===undefined || typeof plan.touchPanel==="boolean") && (plan.tableConnection===undefined || typeof plan.tableConnection==="boolean")
    && (!plan.outline || validOutline(plan.outline))
    && points.every((point) => Number.isFinite(point.x) && Number.isFinite(point.y) && point.x >= 0 && point.x <= plan.width && point.y >= 0 && point.y <= plan.length && roomContains(plan,point));
}

export function safePlanForTransport(plan: RoomPlan): RoomPlan {
  return {
    ...plan,
    name: plan.name.trim().slice(0, 100),
    ...(plan.display ? {display:{...plan.display}} : {}),
    table: { ...plan.table },
    camera: { ...plan.camera },
    microphone: { ...plan.microphone },
    speakers: plan.speakers.map((speaker) => ({ ...speaker })),
  };
}
