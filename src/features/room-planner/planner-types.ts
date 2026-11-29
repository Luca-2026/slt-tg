export type Point = { x: number; y: number };

export type CameraId = "yealink-a40" | "logitech-rally-bar-mini" | "aver-cam520-pro3";
export type MicrophoneId = "integrated" | "shure-mxa920" | "open";
export type SpeakerId = "integrated" | "yamaha-vxc4" | "front-column" | "front-point" | "open";
export type TableShape = "rectangle" | "oval";

export type RoomPlan = {
  outline?: Point[];
  name: string;
  width: number;
  length: number;
  height: number;
  seatCount: number;
  tableShape: TableShape;
  table: Point;
  camera: Point;
  microphone: Point;
  speakers: Point[];
  cameraId: CameraId;
  microphoneId: MicrophoneId;
  speakerId: SpeakerId;
  cameraHeight: number;
  displaySize: 75 | 86 | 98;
  display?: Point;
  touchPanel?: boolean;
  tableConnection?: boolean;
};

export type PlannerContact = {
  company: string;
  contactName: string;
  email: string;
  location: string;
};

export type PlannerVariant = {
  id: string;
  name: string;
  plan: RoomPlan;
};

export type PlannerCapabilities = {
  persistence: boolean;
  pdfEngine: "latex" | "php" | "none";
  reviewEnabled: boolean;
  aiEnabled?: boolean;
  dwgEnabled?: boolean;
};

export type PlannerSession = {
  id: string;
  editToken: string;
  csrf: string;
  capabilities: PlannerCapabilities;
};

export type FloorPlanCalibration = {
  dataUrl: string;
  pixelWidth: number;
  pixelHeight: number;
  metersPerPixel: number;
  label: string;
};
