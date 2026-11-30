import a40Asset from "@/assets/yealink/yealink-meetingbar-a40-ctp25.webp.asset.json";
import a50Asset from "@/assets/yealink/yealink-meetingbar-a50-ctp25.webp.asset.json";
import boardAsset from "@/assets/yealink/yealink-meetingboard-mobiler-standfuss.webp.asset.json";
import roomAsset from "@/assets/yealink/yealink-meetingboard-besprechungsraum.webp.asset.json";

/** Static paths work on Serverprofis; asset IDs retain provenance for the supplied images. */
export const yealinkMedia = [
  {
    src: "/assets/yealink/yealink-meetingbar-a40-ctp25.webp",
    assetId: a40Asset.asset_id,
    width: 750, height: 469,
    alt: "Yealink MeetingBar A40 mit Dual-Kamera und CTP25-Touchkonsole vor weißem Hintergrund",
    title: "Yealink MeetingBar A40 mit CTP25",
    caption: "All-in-One-Videobar für kleine bis mittlere Besprechungsräume mit vorhandenem Display.",
    fit: "contain" as const,
  },
  {
    src: "/assets/yealink/yealink-meetingbar-a50-ctp25.webp",
    assetId: a50Asset.asset_id,
    width: 1200, height: 912,
    alt: "Yealink MeetingBar A50 mit drei Kameraobjektiven und separater CTP25-Touchkonsole",
    title: "Yealink MeetingBar A50 mit CTP25",
    caption: "Triple-Kamerasystem und erweitertes Audio für mittlere bis große Räume – Auslegung nach Raumgeometrie.",
    fit: "contain" as const,
  },
  {
    src: "/assets/yealink/yealink-meetingboard-mobiler-standfuss.webp",
    assetId: boardAsset.asset_id,
    width: 800, height: 800,
    alt: "Yealink MeetingBoard mit integrierter Kamera auf einem mobilen Standfuß mit vier Rollen",
    title: "Yealink MeetingBoard auf mobilem Standfuß",
    caption: "Display, Kamera und Whiteboard in einem Gerät. Abgebildet ist ein MeetingBoard, nicht das MeetingBoard Pro.",
    fit: "contain" as const,
  },
  {
    src: "/assets/yealink/yealink-meetingboard-besprechungsraum.webp",
    assetId: roomAsset.asset_id,
    width: 1440, height: 899,
    alt: "Heller Besprechungsraum mit wandmontiertem Yealink MeetingBoard, Konferenztisch und Notebook",
    title: "Raumkonzept mit Yealink MeetingBoard",
    caption: "Beispiel einer wandmontierten All-in-One-Lösung; Herstellerabbildung, keine Kundenreferenz der SLT Technology Group.",
    fit: "contain" as const,
  },
];