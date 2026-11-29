import type { RoomPlan } from "./planner-types";

export type CableRequirement={id:string;location:string;connections:string;check:string};
/** Requirements only: actual cable routes, lengths and interface compatibility need site verification. */
export function cablingRequirements(plan:RoomPlan):CableRequirement[] {
  return [
    {id:"display",location:"Display / Front",connections:"230 V am Display; Bildsignal von Videobar oder Raum-PC (HDMI/USB-C nach Gerät); LAN für Management bei Bedarf.",check:"Signalweg und Auflösung bestätigen; Kabelweg, Zugentlastung und zugänglichen Servicepunkt vorsehen."},
    {id:"camera",location:"Kamera / Videobar",connections:plan.cameraId==="aver-cam520-pro3"?"USB zum Raum-PC; Geräteversorgung und LAN für Steuerung nach Herstellerfreigabe.":"Geräteversorgung, LAN zur UC-Plattform und Bildsignal zum Display; USB/BYOM nur im gewählten Betriebsmodus.",check:"Kabellängen und USB-/Videosignalgrenzen prüfen; bei langen Wegen freigegebene aktive Extender einplanen."},
    ...(plan.touchPanel?[{id:"touch-panel",location:"Touchpanel am Tisch",connections:"LAN/Steuerverbindung; PoE oder separate Versorgung nach gewähltem Panel.",check:"Panel und UC-/Steuerplattform auf Kompatibilität prüfen; Leitung über Tischbein oder Bodentank mit Zugentlastung führen."}]:[]),
    ...(plan.tableConnection?[{id:"table-connection",location:"Tischanschlussfeld",connections:"230 V, HDMI und/oder USB-C für Präsentation/BYOM; LAN bei Bedarf. Anschlussmodule noch festzulegen.",check:"USB-C-Funktionen, Ladeleistung und Umschaltung bestätigen; Netz- und Signalleitungen getrennt führen, Elektroinstallation durch Fachbetrieb."}]:[]),
    ...(plan.microphoneId==="shure-mxa920"?[{id:"microphone",location:"Deckenmikrofon / DSP",connections:"Netzwerkverbindung für Audio und PoE nach MXA920-/Switch-Freigabe; DSP/AEC zur UC-Audiokette.",check:"PoE-Budget, Dante-Netzwerk, VLAN/QoS und DSP-/USB-Schnittstelle projektbezogen bestätigen."}]:[]),
    ...(plan.speakerId!=="integrated"&&plan.speakerId!=="open"?[{id:"speakers",location:"Externe Lautsprecher",connections:`${plan.speakers.length} Lautsprecherpositionen: Leitungen vom Verstärker/DSP; Endstufenversorgung am Technikstandort.`,check:"Impedanz oder 100-V-System, Leistung, Leiterquerschnitt und Brandschutz nach Produkt und tatsächlichem Kabelweg auslegen."}]:[]),
    {id:"routes",location:"Kabelwege und Infrastruktur",connections:"Front–Tisch, Front–Decke und Technikstandort als getrennte Trassen vor Ort aufnehmen; Leerrohre/Bodentank, Netzwerkports und Stromkreise prüfen.",check:"Keine ermittelten Kabellängen: Grundriss enthält keine bestätigten Trassen. Reserven, Biegeradien, Brandschotts und Wartungszugang fachlich festlegen."},
  ];
}
