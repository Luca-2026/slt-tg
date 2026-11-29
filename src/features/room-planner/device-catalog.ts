import type { CameraId } from "./planner-types";

export type CameraDevice = {
  id: CameraId;
  manufacturer: string;
  model: string;
  horizontalFov: number;
  verticalFov: number;
  diagonalFov: number;
  source: string;
  sourceLabel: string;
  note: string;
  integratedAudio: boolean;
  planningBudget: [number, number];
};

export const CAMERAS: CameraDevice[] = [
  {
    id: "yealink-a40",
    manufacturer: "Yealink",
    model: "MeetingBar A40",
    horizontalFov: 110,
    verticalFov: 54,
    diagonalFov: 120,
    source: "https://support.yealink.com/docs/a40/yealink-meetingbar-specification-comparison-list/08d6a2eb7013465da24599575a62031b",
    sourceLabel: "Yealink Spezifikationsvergleich",
    note: "Kombinierte Kameraangabe; integrierte Mikrofone und Lautsprecher werden nicht mit dem Kamerabildwinkel bewertet.",
    integratedAudio: true,
    planningBudget: [2200, 4200],
  },
  {
    id: "logitech-rally-bar-mini",
    manufacturer: "Logitech",
    model: "Rally Bar Mini",
    horizontalFov: 113,
    verticalFov: 80.7,
    diagonalFov: 120,
    source: "https://www.logitech.com/en-au/products/video-conferencing/room-solutions/rallybarmini.html",
    sourceLabel: "Logitech technische Daten",
    note: "Optische Sicht ohne motorischen Schwenk-/Neigebereich; integrierte Audiofunktionen bleiben separat zu prüfen.",
    integratedAudio: true,
    planningBudget: [2400, 4600],
  },
  {
    id: "aver-cam520-pro3",
    manufacturer: "AVer",
    model: "CAM520 Pro3",
    horizontalFov: 72.8,
    verticalFov: 44.1,
    diagonalFov: 80.5,
    source: "https://communication.aver.com/DownloadFile.ashx?n=2946&t=ModelDataSheet",
    sourceLabel: "AVer CAM520 Pro3 Datenblatt",
    note: "Werte gelten im Weitwinkel. Zoom, PTZ-Stellung, Presets und Autoframing werden in der geometrischen Vorprüfung nicht eingerechnet.",
    integratedAudio: false,
    planningBudget: [2300, 4800],
  },
];

export const MXA920 = {
  manufacturer: "Shure",
  model: "MXA920",
  standardAreaSide: 9.14,
  source: "https://www.shure.com/en-US/docs/guide/MXA920",
  sourceLabel: "Shure MXA920 User Guide",
  note: "Quadratischer Standardbereich von 9,14 × 9,14 m als geometrischer Planungshinweis. Loben, Automix, DSP, Montagehöhe und Raumakustik erfordern eine separate Auslegung.",
  planningBudget: [4200, 7200],
};

export const VXC4 = {
  manufacturer: "Yamaha",
  model: "VXC4",
  nominalCoverage: 130,
  source: "https://de.yamaha.com/de/business/audio/products/speakers/vxc/specs.html",
  sourceLabel: "Yamaha VXC-Serie technische Daten",
  note: "130° konisch, nominell. Der eingezeichnete Kreis ist nur eine geometrische Projektion auf Ohrhöhe, keine Aussage zu SPL, Gleichmäßigkeit oder Sprachverständlichkeit.",
  planningBudget: [180, 420],
};

export const DISPLAY_BUDGETS: Record<75 | 86 | 98, [number, number]> = {
  75: [1600, 3600],
  86: [2600, 5800],
  98: [5200, 10800],
};

export function getCamera(id: CameraId): CameraDevice {
  return CAMERAS.find((camera) => camera.id === id) ?? CAMERAS[0];
}

/** Generic mounting categories: no invented device, price or certified directivity. */
export const FRONT_SPEAKERS = {
  "front-column": { label: "Zeilenlautsprecher · Front", height: 0.9, width: 0.1 },
  "front-point": { label: "Wandlautsprecher · Front", height: 0.32, width: 0.2 },
} as const;
export function isFrontSpeaker(id: string): id is keyof typeof FRONT_SPEAKERS {
  return id === "front-column" || id === "front-point";
}
