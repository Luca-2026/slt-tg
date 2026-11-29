import { CAMERAS, DISPLAY_BUDGETS, MXA920, VXC4, getCamera, FRONT_SPEAKERS, isFrontSpeaker } from "./device-catalog";
import type { MicrophoneId, PlannerVariant, Point, RoomPlan, SpeakerId } from "./planner-types";
import { roomContains, interiorPoint, roomOutline, polygonArea, roomSight } from "./room-geometry";

export const DEFAULT_PLAN: RoomPlan = {
  name: "Boardroom – Ausgangsvorschlag",
  width: 7.2,
  length: 8.4,
  height: 3,
  seatCount: 10,
  tableShape: "oval",
  table: { x: 3.6, y: 4.8 },
  camera: { x: 3.6, y: 0.45 },
  microphone: { x: 3.6, y: 4.8 },
  speakers: [{ x: 2.1, y: 3.2 }, { x: 5.1, y: 6.2 }],
  cameraId: "yealink-a40",
  microphoneId: "integrated",
  speakerId: "integrated",
  cameraHeight: 1.6,
  displaySize: 86,
};

export type Seat = { id: string; label: string; position: Point; angle: number };
// SVG uses clockwise screen angles; Three.js Y rotations use the opposite handedness.
export function chairRotationY(seat: Pick<Seat, "angle">): number {
  return -seat.angle * Math.PI / 180;
}
export type SeatAssessment = {
  seat: Seat;
  camera: boolean;
  microphone: boolean | null;
  speakerNominal: boolean | null;
  distanceToCamera: number;
  result: "im-modell" | "pruefen";
};

export type BomLine = {
  key: string;
  label: string;
  quantity: number;
  unit: string;
  low: number;
  high: number;
  basis: string;
};

export const OPEN_CHECKS = [
  "Maßstäblichkeit und bestehende Fluchtwege vor Ort verifizieren.",
  "Kamerahöhe, Blendung, Sichtbeziehungen und tatsächliche Presets am Objekt prüfen.",
  "Mikrofon-Loben, DSP/AEC, Dante/USB-Netzwerk und Plattformfreigaben projektspezifisch auslegen.",
  "Lautsprecheranzahl und -position mit akustischer Berechnung, Montagehöhe und Zielpegel bestätigen.",
  "Deckenlasten, Montage, Elektro-/Netzwerkanschlüsse, Kabelwege und Brandschutz fachlich klären.",
  "Budgetspannen sind unverbindliche Planungsannahmen netto und vor Verwendung kaufmännisch freizugeben.",
];

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function clampPoint(point: Point, plan: RoomPlan, margin = 0.25): Point {
  const next = {
    x: clamp(Number.isFinite(point.x) ? point.x : margin, margin, plan.width - margin),
    y: clamp(Number.isFinite(point.y) ? point.y : margin, margin, plan.length - margin),
  };
  if (!plan.outline || roomContains(plan,next)) return next;
  const center=interiorPoint(roomOutline(plan));
  for(let t=0;t<=1;t+=.01){const p={x:next.x+(center.x-next.x)*t,y:next.y+(center.y-next.y)*t};if(roomContains(plan,p,margin))return p;}
  return center;
}

export function tableDimensions(plan: RoomPlan): { width: number; length: number } {
  const sideSeats = Math.max(1, Math.ceil(plan.seatCount / 2));
  return {
    width: clamp(1.25 + plan.seatCount * 0.025, 1.3, Math.min(2.2, plan.width - 2)),
    length: clamp(1.4 + sideSeats * 0.62, 2, Math.max(2, plan.length - 2.2)),
  };
}

export function generateSeats(plan: RoomPlan): Seat[] {
  const dimensions = tableDimensions(plan);
  const seats: Seat[] = [];
  const sideCount = Math.ceil(plan.seatCount / 2);
  const usableLength = Math.max(0.6, dimensions.length - 0.65);

  for (let index = 0; index < plan.seatCount; index += 1) {
    const side = index % 2 === 0 ? -1 : 1;
    const sideIndex = Math.floor(index / 2);
    const along = sideCount === 1 ? 0.5 : sideIndex / (sideCount - 1);
    seats.push({
      id: `seat-${index + 1}`,
      label: `P${index + 1}`,
      position: {
        x: plan.table.x + side * (dimensions.width / 2 + 0.58),
        y: plan.table.y - usableLength / 2 + along * usableLength,
      },
      angle: side < 0 ? 90 : -90,
    });
  }
  return seats;
}

function angularDistanceToAxis(point: Point, origin: Point): { horizontal: number; distance: number; forward: boolean } {
  const dx = point.x - origin.x;
  const dy = point.y - origin.y;
  return {
    horizontal: Math.abs(Math.atan2(dx, dy) * 180 / Math.PI),
    distance: Math.hypot(dx, dy),
    forward: dy > 0,
  };
}

export function isWithinMxa920(point: Point, microphone: Point): boolean {
  const half = MXA920.standardAreaSide / 2;
  return Math.abs(point.x - microphone.x) <= half && Math.abs(point.y - microphone.y) <= half;
}

export function assessSeats(plan: RoomPlan): SeatAssessment[] {
  const camera = getCamera(plan.cameraId);
  return generateSeats(plan).map((seat) => {
    const optical = angularDistanceToAxis(seat.position, plan.camera);
    const vertical = Math.abs(Math.atan2(plan.cameraHeight - 1.15, seat.position.y - plan.camera.y) * 180 / Math.PI);
    const inCamera = optical.forward && optical.horizontal <= camera.horizontalFov / 2 && vertical <= camera.verticalFov / 2 && roomSight(plan,plan.camera,seat.position);

    let inMicrophone: boolean | null = null;
    if (plan.microphoneId === "shure-mxa920") {
      inMicrophone = isWithinMxa920(seat.position, plan.microphone);
    }

    let inSpeakerNominal: boolean | null = null;
    if (plan.speakerId === "yamaha-vxc4") {
      const nominalRadius = Math.max(0, plan.height - 1.15) * Math.tan(VXC4.nominalCoverage / 2 * Math.PI / 180);
      inSpeakerNominal = plan.speakers.some((speaker) => Math.hypot(seat.position.x - speaker.x, seat.position.y - speaker.y) <= nominalRadius);
    }

    const relevantChecks = [inCamera, inMicrophone, inSpeakerNominal].filter((value): value is boolean => value !== null);
    return {
      seat,
      camera: inCamera,
      microphone: inMicrophone,
      speakerNominal: inSpeakerNominal,
      distanceToCamera: optical.distance,
      result: relevantChecks.every(Boolean) && roomContains(plan,seat.position,.25) ? "im-modell" : "pruefen",
    };
  });
}

export function summarizePlan(plan: RoomPlan) {
  const assessments = assessSeats(plan);
  return {
    cameraCovered: assessments.filter((assessment) => assessment.camera).length,
    microphoneCovered: assessments.filter((assessment) => assessment.microphone === true).length,
    speakerNominalCovered: assessments.filter((assessment) => assessment.speakerNominal === true).length,
    total: assessments.length,
    area: polygonArea(roomOutline(plan)),
  };
}

export function buildBom(plan: RoomPlan): BomLine[] {
  const camera = getCamera(plan.cameraId);
  const lines: BomLine[] = [
    { key: "camera", label: `${camera.manufacturer} ${camera.model}`, quantity: 1, unit: "Stück", low: camera.planningBudget[0], high: camera.planningBudget[1], basis: "Planwert, kein Hersteller- oder SLT-Angebot" },
    { key: "display", label: `Display ${plan.displaySize} Zoll inkl. Wandhalterung`, quantity: 1, unit: "Stück", low: DISPLAY_BUDGETS[plan.displaySize][0], high: DISPLAY_BUDGETS[plan.displaySize][1], basis: "Planwert, Modell und Halterung offen" },
  ];

  if (!camera.integratedAudio) {
    lines.push({ key: "uc", label: "Raum-PC / UC-Integration und Bedienung", quantity: 1, unit: "Los", low: 2200, high: 6200, basis: "Planwert, Plattform und Steuerung offen" });
  }
  if (plan.microphoneId === "shure-mxa920") {
    lines.push({ key: "microphone", label: "Shure MXA920", quantity: 1, unit: "Stück", low: MXA920.planningBudget[0], high: MXA920.planningBudget[1], basis: "Planwert, Montagezubehör und Netzwerk offen" });
    lines.push({ key: "dsp", label: "DSP/AEC, Audio-Netzwerk und UC-Anbindung", quantity: 1, unit: "Los", low: 2400, high: 6800, basis: "Planwert, Signalfluss und Kompatibilität offen" });
  } else if (plan.microphoneId === "open") {
    lines.push({ key: "microphone-open", label: "Mikrofonierung und DSP/AEC", quantity: 1, unit: "Los", low: 0, high: 0, basis: "Noch nicht ausgelegt – nicht als kostenlos interpretieren" });
  }
  if (plan.speakerId === "yamaha-vxc4") {
    lines.push({ key: "speakers", label: "Yamaha VXC4 – Stückzahl nur als Planansatz", quantity: plan.speakers.length, unit: "Stück", low: VXC4.planningBudget[0], high: VXC4.planningBudget[1], basis: "Planwert, Endstufe/100-V-System nicht enthalten" });
    lines.push({ key: "amplification", label: "Verstärkung und Lautsprecher-Verkabelung", quantity: 1, unit: "Los", low: 900, high: 3200, basis: "Planwert, akustische Auslegung offen" });
  } else if (isFrontSpeaker(plan.speakerId)) {
    lines.push({ key: "speakers-front", label: FRONT_SPEAKERS[plan.speakerId].label, quantity: plan.speakers.length, unit: "Stück", low: 0, high: 0, basis: "Modell, Richtwirkung, Verstärkung und Preis offen – nicht als kostenlos interpretieren" });
  } else if (plan.speakerId === "open") {
    lines.push({ key: "speaker-open", label: "Wiedergabe und Verstärkung", quantity: 1, unit: "Los", low: 0, high: 0, basis: "Noch nicht ausgelegt – nicht als kostenlos interpretieren" });
  }
  if(plan.touchPanel) lines.push({key:"touch-panel",label:"Touchpanel am Tisch",quantity:1,unit:"Stück",low:0,high:0,basis:"Modell, Plattformfreigabe und Preis offen – nicht kostenlos"});
  if(plan.tableConnection) lines.push({key:"table-connection",label:"Tischanschlussfeld",quantity:1,unit:"Stück",low:0,high:0,basis:"Anschlussmodule, Elektroinstallation und Preis offen – nicht kostenlos"});
  lines.push({ key: "installation", label: "Montage-, Verkabelungs- und Inbetriebnahme-Reserve", quantity: 1, unit: "Los", low: 2200, high: 7800, basis: "Planwert, nach Vor-Ort-Prüfung und Leistungsumfang" });
  return lines;
}

export function budgetTotal(plan: RoomPlan): [number, number] {
  return buildBom(plan).reduce<[number, number]>((total, line) => [total[0] + line.low * line.quantity, total[1] + line.high * line.quantity], [0, 0]);
}

export function deviceChains(plan: RoomPlan): { title: string; chain: string[] }[] {
  const camera = getCamera(plan.cameraId);
  const video = camera.integratedAudio
    ? [`${camera.manufacturer} ${camera.model}`, "Appliance- oder USB/BYOM-Betrieb", `Display ${plan.displaySize} Zoll`]
    : [`${camera.manufacturer} ${camera.model}`, "USB 3.1 / HDMI", "Raum-PC und UC-Plattform", `Display ${plan.displaySize} Zoll`];
  const microphone = plan.microphoneId === "shure-mxa920"
    ? ["Shure MXA920", "DSP mit AEC / Automix", "UC-Audioeingang", plan.speakerId === "yamaha-vxc4" ? "Verstärker → Yamaha VXC4" : isFrontSpeaker(plan.speakerId) ? FRONT_SPEAKERS[plan.speakerId].label + " → Verstärkung prüfen" : "Lautsprecher-Wiedergabe prüfen"]
    : camera.integratedAudio && plan.microphoneId === "integrated"
      ? [`${camera.model} Mikrofonarray`, "Interne Audioverarbeitung", "UC-Plattform", plan.speakerId === "integrated" ? "Integrierte Lautsprecher" : "Externe Wiedergabe prüfen"]
      : ["Mikrofon- und Lautsprecherkette offen", "DSP/AEC und Plattform fachlich auslegen"];
  return [{ title: "Bild und UC", chain: video }, { title: "Audio", chain: microphone }];
}

export function createVariant(plan: RoomPlan, index: number): PlannerVariant {
  return { id: `variant-${Date.now()}-${index}`, name: `Variante ${index}`, plan: { ...structuredClone(plan), name: `Variante ${index}` } };
}

export function normalizeForCamera(plan: RoomPlan, cameraId: RoomPlan["cameraId"]): RoomPlan {
  const camera = CAMERAS.find((item) => item.id === cameraId) ?? CAMERAS[0];
  return {
    ...plan,
    cameraId,
    microphoneId: !camera.integratedAudio && plan.microphoneId === "integrated" ? "open" : plan.microphoneId,
    speakerId: !camera.integratedAudio && plan.speakerId === "integrated" ? "open" : plan.speakerId,
  };
}

export function microphoneOptions(plan: RoomPlan): { id: MicrophoneId; label: string }[] {
  return [
    ...(getCamera(plan.cameraId).integratedAudio ? [{ id: "integrated" as const, label: "Geräteinternes Array" }] : []),
    { id: "shure-mxa920", label: "Shure MXA920" },
    { id: "open", label: "Offen / andere Lösung" },
  ];
}

export function speakerOptions(plan: RoomPlan): { id: SpeakerId; label: string }[] {
  return [
    ...(getCamera(plan.cameraId).integratedAudio ? [{ id: "integrated" as const, label: "Integrierte Lautsprecher" }] : []),
    { id: "yamaha-vxc4", label: "Yamaha VXC4 · Decke" },
    { id: "front-column", label: FRONT_SPEAKERS["front-column"].label },
    { id: "front-point", label: FRONT_SPEAKERS["front-point"].label },
    { id: "open", label: "Offen / andere Lösung" },
  ];
}
