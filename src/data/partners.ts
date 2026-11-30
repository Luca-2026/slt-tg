/**
 * Partner-/Hersteller-Daten für die Vendor-Landingpages unter /partner/{slug}.
 *
 * GRUNDREGEL: Hier landen ausschließlich Hersteller, die SLT Technology Group
 * auf der Hauptseite slt-tg.de/technologien selbst als "Zertifizierter Partner"
 * ausweist. Referenz-Zuordnungen kommen nur dann hinein, wenn das jeweilige
 * Projekt unter slt-tg.de/projekte den Hersteller explizit nennt.
 * Keine erfundenen Cert-Level, keine erfundenen Preise, keine erfundenen
 * Reaktionszeiten.
 */

import { yealinkMedia } from "./yealinkMedia";

export interface PartnerCategory {
  name: string;
  description: string;
  products: string[];
}

export interface PartnerUseCase {
  title: string;
  description: string;
}

export interface PartnerReference {
  projectName: string;
  description: string;
}

export interface PartnerFAQ {
  question: string;
  answer: string;
}

/** Zeile einer Modell-/Auswahlmatrix. Nur Angaben aus offiziellen Hersteller-Produktseiten. */
export interface PartnerModelRow {
  model: string;
  roomFit: string;
  highlights: string;
  specs?: { cameraSensors: number; sensorMegapixels: number; microphones: number; pickupMetres: number };
}

export interface PartnerModelTable {
  title: string;
  intro?: string;
  columns: [string, string, string];
  rows: PartnerModelRow[];
  /** Quellenhinweis, wird unter der Tabelle ausgegeben. */
  sourceNote?: string;
}

/** Vertiefender Fließtext-Abschnitt (Integration, Betrieb, Auswahlkriterien). */
export interface PartnerSection {
  title: string;
  paragraphs: string[];
  bullets?: string[];
}

export interface PartnerRelatedLink {
  label: string;
  href: string;
  description: string;
}

export interface PartnerCompatibility {
  accessory: string;
  systems: string[];
  purpose: string;
  requirement: string;
  minimumFirmware?: Record<string, string>;
}

export interface Partner {
  slug: string;
  name: string;
  fullName: string;
  headline: string;
  description: string;
  longDescription: string;
  categories: PartnerCategory[];
  /** Generische SLT-Aussage. Wir machen keine Aussagen zu konkreten Hersteller-Cert-Leveln. */
  partnerStatus: string;
  useCases: PartnerUseCase[];
  /** Nur verifizierte Referenzen aus slt-tg.de/projekte aufnehmen. */
  references: PartnerReference[];
  faqs: PartnerFAQ[];
  websiteUrl: string;
  ogImage?: string;
  /** Optionale Vertiefung für Fokus-Hersteller (Quick-Win-Seiten). */
  modelTable?: PartnerModelTable;
  sections?: PartnerSection[];
  relatedLinks?: PartnerRelatedLink[];
  compatibility?: PartnerCompatibility[];
  sources?: { label: string; url: string }[];
  media?: typeof yealinkMedia;
}


const DEFAULT_PARTNER_STATUS =
  "Zertifizierter Hersteller-Partner der SLT Technology Group";

export const partners: Partner[] = [
  {
    slug: "crestron",
    name: "Crestron",
    fullName: "Crestron Electronics, Inc.",
    headline: "Crestron Integrator NRW – Mediensteuerung, Touch-Panels & AV-over-IP",
    description:
      "SLT Technology Group integriert Crestron-Lösungen für Mediensteuerung, Touch-Panel-Bedienung und AV-over-IP in Enterprise-Konferenzräumen.",
    longDescription:
      "Crestron ist ein weltweit etablierter Anbieter für professionelle Mediensteuerung und Enterprise-AV-Technik. Wir setzen Crestron unter anderem für Mediensteuerung, Wireless Presentation (AirMedia) sowie Signal- und Netzwerktechnik ein. Die konkrete Auswahl an Steuerungsprozessoren, Touch-Controllern, NVX-AV-over-IP-Komponenten und Crestron Flex erfolgt projektspezifisch und herstellerneutral nach Ihrer Anforderung.",
    categories: [
      {
        name: "Touch-Controller",
        description: "Bedienoberflächen für Mediensteuerung und Raumautomation",
        products: ["Crestron TSW-Serie"],
      },
      {
        name: "Steuerungsprozessoren",
        description: "Zentrale Intelligenz für Raumautomation",
        products: ["Crestron CP4 / CP4-R"],
      },
      {
        name: "AV-over-IP (NVX / DM)",
        description: "Signalverteilung über IP- und HDBaseT-Infrastruktur",
        products: ["Crestron DM NVX", "Crestron DigitalMedia"],
      },
      {
        name: "Wireless Presentation",
        description: "Kabellose Inhalts-Übertragung in Meeting-Räumen",
        products: ["Crestron AirMedia"],
      },
    ],
    partnerStatus: DEFAULT_PARTNER_STATUS,
    useCases: [
      {
        title: "Mediensteuerung in Konferenzräumen",
        description:
          "Zentrale Touch-Bedienung für Displays, Wireless Presentation und Raumkomponenten.",
      },
      {
        title: "AV-Signalverteilung",
        description:
          "Verteilung von 4K-Video- und Audio-Signalen über bestehende IP- oder HDBaseT-Infrastruktur.",
      },
      {
        title: "Wireless Presentation",
        description:
          "BYOD-fähige Inhalte vom Notebook/Smartphone auf das Raum-Display – ohne Kabel.",
      },
    ],
    references: [],
    faqs: [
      {
        question: "Plant SLT Technology Group Crestron-Systeme herstellerneutral?",
        answer:
          "Ja. Wir setzen Crestron dort ein, wo es technisch und wirtschaftlich passt – nicht pauschal. Im Vorfeld jedes Projekts klären wir gemeinsam, welche Plattform Ihre Anforderungen am besten abdeckt.",
      },
      {
        question: "Lässt sich Crestron mit Microsoft Teams Rooms kombinieren?",
        answer:
          "Ja. Crestron Flex ist eine von Microsoft zertifizierte Teams-Rooms-Plattform. Ob Crestron Flex, ein Drittanbieter-Raumsystem oder eine Eigenintegration für Sie passt, klären wir in der Bedarfsanalyse.",
      },
      {
        question: "Was kostet eine Crestron-Integration?",
        answer:
          "Die Kosten hängen stark von Raumgröße, Komponenten und Programmieraufwand ab. Wir erstellen Ihnen ein konkretes Angebot nach Bedarfsanalyse – Pauschalpreise wären unseriös.",
      },
    ],
    sections: [{
      title: "Bedienlogik und Signalwege gemeinsam planen",
      paragraphs: [
        "Bei einer Crestron-Integration beginnt die Planung mit den gewünschten Abläufen im Raum: Welche Quellen werden gezeigt, welche Displays sollen gemeinsam oder getrennt arbeiten und welche Funktionen benötigen die Teilnehmenden tatsächlich? Eine Touch-Oberfläche sollte diese Abläufe abbilden, statt lediglich alle Gerätefunktionen nebeneinander anzubieten. Für mehrere Raumtypen ist eine wiedererkennbare Bedienlogik sinnvoll, auch wenn sich die technische Ausstattung unterscheidet. Bestehende Anschlüsse und Steuerungsmöglichkeiten der Raumkomponenten gehören deshalb in die Bestandsaufnahme.",
        "Die Signalverteilung wird passend zu Quellen, Zielgeräten und Leitungswegen ausgelegt. Bei AV-over-IP sind Netzwerkarchitektur und verfügbare Kapazität gemeinsam mit der IT zu prüfen; eine vorhandene Netzwerkdose allein beantwortet diese Fragen nicht. Ebenso müssen Gastpräsentation und festes Raumsystem voneinander abgegrenzt werden. Nach der Einrichtung sollte der vollständige Ablauf mit typischen Endgeräten getestet werden, einschließlich Quellenwechsel und Sitzungsende. Für den Betrieb bleiben dokumentierte Konfigurationen, Zuständigkeiten und abgestimmte Update-Fenster wichtig. Die konkrete Zusammenstellung der Crestron-Komponenten richtet sich nach diesen Projektanforderungen, nicht nach einer pauschalen Geräteempfehlung.",
      ],
    }],
    websiteUrl: "https://www.crestron.com",
  },

  {
    slug: "q-sys",
    name: "Q-SYS",
    fullName: "Q-SYS (QSC, LLC)",
    headline: "Q-SYS Integrator – Audio-DSP, Steuerung und Conferencing auf einer Plattform",
    description:
      "SLT Technology Group plant und integriert Q-SYS für Audio-Signalverarbeitung, Raumsteuerung und Conferencing in Enterprise-Konferenzräumen.",
    longDescription:
      "Q-SYS (QSC) ist eine software-basierte AV-Plattform, die DSP, Steuerung und Conferencing auf einem System bündelt. Wir setzen Q-SYS für Audiotechnik (DSP, Lautsprecher) sowie Mediensteuerung ein. Die konkrete Hardware-Auswahl – Q-SYS Core, Touch-Controller, Endpunkte – richtet sich nach Raumgröße, Akustik und Conferencing-Anforderung.",
    categories: [
      {
        name: "Q-SYS Core (DSP & Steuerung)",
        description: "Zentraler Prozessor für Audio, Steuerung und Conferencing",
        products: ["Q-SYS Core"],
      },
      {
        name: "Touch-Controller",
        description: "Bedienung von Audio- und Raumsteuerung",
        products: ["Q-SYS TSC-Serie"],
      },
      {
        name: "Beschallung",
        description: "Professionelle Lautsprechersysteme für Konferenz- und Auditoriumsumgebungen",
        products: ["QSC Ceiling Speakers"],
      },
    ],
    partnerStatus: DEFAULT_PARTNER_STATUS,
    useCases: [
      {
        title: "Audio-DSP für Konferenzräume",
        description:
          "Echo-Unterdrückung, Mikrofon-Mixing und Beschallung auf einer einheitlichen Plattform.",
      },
      {
        title: "Steuerung & Conferencing",
        description:
          "Q-SYS als zentrale Raumlogik – inkl. Anbindung an Drittanbieter-Komponenten.",
      },
    ],
    references: [],
    faqs: [
      {
        question: "Wann ist Q-SYS die richtige Wahl?",
        answer:
          "Q-SYS spielt seine Stärken vor allem bei anspruchsvollen Audio-Szenarien aus – große Räume, hohe Anforderungen an Sprachverständlichkeit oder mehrere Audio-Zonen. Für Standard-Meetingräume können auch andere Plattformen wirtschaftlich sinnvoll sein.",
      },
      {
        question: "Kann Q-SYS in bestehende Netzwerke integriert werden?",
        answer:
          "Ja. Q-SYS Core-Prozessoren unterstützen Standard-Protokolle wie Dante und AES67 und werden auf abgestimmte Netzwerksegmente aufgesetzt.",
      },
      {
        question: "Welcher Q-SYS Core passt zu welchem Projekt?",
        answer:
          "QSC staffelt die Plattform nach Kanalzahl: Core Nano und Core 8 Flex bieten laut Hersteller 64×64 vernetzte Audiokanäle (Q-LAN/AES67) und acht AEC-Prozessoren – typisch für einzelne Konferenz- und Schulungsräume. Der Core 110f bringt 24 Kanäle analoges I/O und 16 AEC-Prozessoren mit. Für große, verteilte Installationen ist der Core 610 mit 256×256 Netzwerkkanälen (mit Scaling-Lizenz 384×384) und 64 AEC-Prozessoren ausgelegt.",
      },
      {
        question: "Ist Q-SYS für Microsoft Teams Rooms und Zoom Rooms zertifiziert?",
        answer:
          "Ja. QSC führt unter anderem Core Nano, Core 8 Flex, Core 110f und den NV-32-H (Core Capable) als für Microsoft Teams zertifiziert. Für Zoom Rooms nennt QSC zusätzlich Kameras der NC-Serie, Netzwerklautsprecher und den Touch-Controller TSC-101-G3 mit Q-SYS Connect als Attached Controller.",
      },
      {
        question: "Wie werden Q-SYS-Installationen im Betrieb überwacht?",
        answer:
          "Über Q-SYS Reflect Enterprise Manager – die Cloud-Plattform für Remote-Monitoring und -Management mit Asset-Übersicht, Security-Patches je System sowie Alerts per E-Mail oder Webhook. Für uns als Servicepartner ist das die Grundlage, um Störungen zu erkennen, bevor Nutzende sie melden.",
      },
      {
        question: "Lässt sich die Bedienoberfläche an unser Corporate Design anpassen?",
        answer:
          "Ja. Die User Control Interfaces (UCI) werden im UCI-Editor der Q-SYS Designer Software gestaltet und lassen sich per CSS gestalterisch anpassen. Sie laufen auf den nativen Touch-Controllern, im Browser, auf iOS-Geräten oder in der Desktop-UCI-Viewer-App – für alle Räume also ein einheitliches Bedienbild.",
      },
    ],
    modelTable: {
      title: "Q-SYS Prozessoren im Vergleich",
      intro:
        "Herstellerangaben von qsys.com. Kanalzahlen sind Maximalwerte; Dante-Nutzung reduziert je nach Modell die verfügbare Q-LAN-Kapazität.",
      columns: ["Modell", "Typischer Einsatz", "Technische Eckdaten"],
      rows: [
        {
          model: "Core Nano",
          roomFit: "einzelne Konferenz- und Schulungsräume",
          highlights:
            "64×64 Q-LAN/AES67, bis 32×32 Dante (8×8 inklusive), 8 AEC-Prozessoren, 8×8 USB-AV-Bridging, per Scaling-Lizenz erweiterbar",
        },
        {
          model: "Core 8 Flex",
          roomFit: "Räume mit analogem I/O-Bedarf",
          highlights:
            "64×64 Q-LAN/AES67, zusätzlich 8 Flex-Kanäle on board plus 8 GPIO, 8 AEC-Prozessoren, Audioaufnahme/-wiedergabe",
        },
        {
          model: "Core 110f",
          roomFit: "Boardrooms, Auditorien, Multi-Zonen-Audio",
          highlights:
            "24 Kanäle analoges I/O (davon 8 Flex), 16 AEC-Prozessoren, bis 4 NM-T1 Netzwerkmikrofone, 16×16 USB-AV-Bridging",
        },
        {
          model: "Core 610",
          roomFit: "Campus, Multi-Site, geschäftskritische Installationen",
          highlights:
            "256×256 Netzwerkkanäle (384×384 mit Lizenz), 64 AEC-Prozessoren (96 mit Lizenz), 64 VoIP-Instanzen, iDRAC-Monitoring",
        },
        {
          model: "NV-32-H (Core Capable)",
          roomFit: "Räume mit Video- und Audioanforderung in einem Gerät",
          highlights:
            "Netzwerk-Video-Endpunkt mit optionalem Core Mode: 32×32 Audiokanäle, 8 AEC-Kanäle, integrierter 3×2-HDMI-Videoschalter",
        },
      ],
      sourceNote:
        "Quelle: Produktangaben von qsys.com. Lizenzumfang und Kanalkapazität prüfen wir projektbezogen.",
    },
    sections: [
      {
        title: "Eine Plattform statt drei Gewerke",
        paragraphs: [
          "Der eigentliche Hebel von Q-SYS liegt nicht in einzelnen Geräten, sondern in der Konsolidierung: Audio-DSP, Raumsteuerung, USB-Conferencing und – über die NV-Serie – Videorouting laufen auf einer Softwareplattform mit einem Konfigurationswerkzeug, der Q-SYS Designer Software.",
          "Für den Betrieb bedeutet das weniger Schnittstellen zwischen Systemen, eine Fehlerquelle weniger je Raum und ein einheitliches Bedienkonzept über alle Raumklassen hinweg. Für die Programmierung stehen No-Code-Bausteine, der Block Controller und eine vollwertige Lua-Scripting-Umgebung zur Verfügung – wir wählen die Tiefe passend zu Ihrer Wartbarkeitsanforderung.",
        ],
      },
      {
        title: "Netzwerk-Audio: Q-LAN, AES67 und Dante",
        paragraphs: [
          "Q-SYS transportiert Audio nativ über Q-LAN und unterstützt AES67 sowie – je nach Modell und Lizenz – Dante. Damit lassen sich vorhandene Dante-Bestände einbinden, statt sie zu ersetzen. Wichtig ist die saubere Netzwerkplanung: eigenes VLAN oder abgestimmtes Segment, QoS-Priorisierung, PTP-Zeitsynchronisation und ausreichend dimensionierte Uplinks.",
        ],
        bullets: [
          "Getrenntes VLAN oder abgestimmtes Segment für AV-over-IP",
          "QoS/DSCP-Priorisierung für Audio- und Clock-Pakete",
          "PTP-Zeitsynchronisation mit definiertem Grandmaster",
          "Dante-Kanäle bewusst lizenzieren – sie zehren an der Q-LAN-Kapazität",
        ],
      },
      {
        title: "Betrieb und Monitoring als Managed Service",
        paragraphs: [
          "Mit Q-SYS Reflect Enterprise Manager überwachen wir Systemzustand, Versionsstände und Alarme zentral. In Kombination mit unseren Wartungsverträgen heißt das: definierte Reaktionswege, geplante Update-Fenster und dokumentierte Konfigurationsstände statt individueller Insellösungen je Standort.",
        ],
      },
    ],
    relatedLinks: [
      {
        label: "Service & Wartung für AV-Systeme",
        href: "/managed-services",
        description: "Monitoring, Wartungsverträge und Managed Services für Q-SYS-Installationen.",
      },
      {
        label: "Konferenzraum-Ausstattung",
        href: "/konferenzraum-ausstattung",
        description: "Raumklassen und Komponenten – von Huddle Room bis Boardroom.",
      },
      {
        label: "IT-Netzwerk als AV-Fundament",
        href: "/partner/cisco",
        description: "Netzwerkplanung für AV-over-IP, QoS und Segmentierung.",
      },
    ],
    websiteUrl: "https://www.qsys.com",

  },

  {
    slug: "sennheiser",
    name: "Sennheiser",
    fullName: "Sennheiser electronic GmbH & Co. KG",
    headline: "Sennheiser Partner – TeamConnect für unsichtbare Konferenzraum-Audio",
    description:
      "SLT Technology Group integriert Sennheiser TeamConnect für hochwertige Konferenzraum-Audio mit Deckenmikrofonen und Soundbars.",
    longDescription:
      "Sennheiser TeamConnect ist eine Audio-Plattform für Business-Kommunikation – mit Schwerpunkt auf Deckenmikrofonen (TeamConnect Ceiling) und integrierten Soundbars. Wir setzen Sennheiser dort ein, wo Audioqualität, dezente Optik (keine sichtbaren Tischmikrofone) und einfache Anbindung an Microsoft Teams oder Zoom Rooms gefragt sind.",
    categories: [
      {
        name: "TeamConnect Ceiling",
        description: "Deckenmikrofonlösung mit Beamforming für Konferenzräume",
        products: ["Sennheiser TeamConnect"],
      },
    ],
    partnerStatus: DEFAULT_PARTNER_STATUS,
    useCases: [
      {
        title: "Boardroom ohne sichtbare Mikrofone",
        description:
          "Deckenmikrofone halten den Tisch frei und liefern gleichmäßige Sprachqualität.",
      },
      {
        title: "Hybride Meeting-Räume",
        description:
          "Native Anbindung an Microsoft Teams Rooms- und Zoom-Rooms-Umgebungen.",
      },
    ],
    references: [],
    faqs: [
      {
        question: "Was ist Beamforming?",
        answer:
          "Eine digitale Mikrofontechnologie, die den Schall des aktiven Sprechers gezielt erfasst und Nebengeräusche unterdrückt – auch aus der Deckenmontage.",
      },
      {
        question: "Für welche Raumgrößen eignet sich TeamConnect Ceiling?",
        answer:
          "Die genaue Abdeckung hängt von Raumgeometrie und Akustik ab. Wir prüfen das im Rahmen der Bedarfs- und Akustik-Analyse, bevor wir eine konkrete Konfiguration vorschlagen.",
      },
    ],
    sections: [{
      title: "Deckenmikrofone im tatsächlichen Raum bewerten",
      paragraphs: [
        "Eine TeamConnect-Deckenlösung hält die Tischfläche frei, muss aber zur Raumgeometrie und zur Nutzung passen. Relevant sind Deckenhöhe, Sitzordnung, übliche Sprecherpositionen und die akustischen Eigenschaften der Oberflächen. Ein Konferenztisch mit festen Sitzplätzen stellt andere Anforderungen als ein Schulungsraum mit wechselnder Anordnung. Beamforming unterstützt die gezielte Aufnahme von Sprache; es ersetzt keine Betrachtung von Nachhall und Hintergrundgeräuschen. Montageort und Mikrofonkonzept sollten deshalb nicht erst nach Abschluss der übrigen Raumausstattung festgelegt werden.",
        "Neben der Aufnahme ist der Weg zur Konferenzplattform entscheidend. Die gewählte Kombination aus Mikrofon, Signalverarbeitung, Lautsprechern und Raumsystem muss als Gesamtsystem betrachtet werden. Dazu gehört ein Test mit zugeschalteten Teilnehmenden, damit beide Übertragungsrichtungen beurteilt werden können. Die technische Anbindung wird modellbezogen geprüft und mit vorhandener Verkabelung und IT abgestimmt. Bei einer Modernisierung hilft eine Bestandsaufnahme zu entscheiden, welche Komponenten erhalten bleiben können. Für mehrere Räume sind dokumentierte Einstellungen und ein nachvollziehbarer Supportweg ebenso wichtig wie die Auswahl des Mikrofons. Die endgültige Konfiguration ergibt sich aus der Raumprüfung und den vorgesehenen Funktionen.",
      ],
    }],
    websiteUrl:
      "https://www.sennheiser.com/de-de/professional/audio-for-video/business-communication",
  },

  {
    slug: "shure",
    name: "Shure",
    fullName: "Shure Incorporated",
    headline: "Shure Integrator – Konferenzmikrofone und IntelliMix-Audio",
    description:
      "SLT Technology Group integriert Shure-Konferenzmikrofone und IntelliMix-DSP in Boardrooms, Schulungs- und Besprechungsräumen.",
    longDescription:
      "Shure ist einer der etabliertesten Hersteller für Konferenzmikrofone, inklusive der Microflex- und MXA-Reihe (z. B. MXA920 Deckenmikrofon) sowie IntelliMix-DSP. Wir setzen Shure in Räumen ein, in denen verlässliche Sprachverständlichkeit und automatische Mikrofon-Steuerung kritisch sind.",
    categories: [
      {
        name: "Konferenzmikrofone",
        description: "Tisch- und Deckenmikrofone für Besprechungs- und Schulungsräume",
        products: ["Shure MXA920", "Shure Microflex (MX-/MXW-Serie)"],
      },
      {
        name: "DSP / Audio-Verarbeitung",
        description: "Mikrofon-Mixing, Echo-Unterdrückung, Signalrouting",
        products: ["Shure IntelliMix"],
      },
    ],
    partnerStatus: DEFAULT_PARTNER_STATUS,
    useCases: [
      {
        title: "Schulungs- und Konferenzräume",
        description:
          "Automatisches Mikrofon-Mixing für hybride Meetings ohne sichtbare Tischmikrofone.",
      },
      {
        title: "Boardroom-Audio",
        description:
          "Hohe Sprachverständlichkeit kombiniert mit dezenter Decken- oder Tisch-Installation.",
      },
    ],
    references: [
      {
        projectName: "Aluminium Norf GmbH (Neuss, 2024)",
        description:
          "Ausbau von zwei Räumen zu Videokonferenz- und Schulungsumgebungen mit Shure, Nureva und AVer Tracking-Kameras.",
      },
    ],
    faqs: [
      {
        question: "Wann ist ein Shure MXA920 sinnvoll?",
        answer:
          "Wenn der Tisch frei bleiben soll und die Raumakustik eine Deckenlösung zulässt. Für sehr lange Tafeln oder mehrere Zonen prüfen wir alternativ Kombinationen aus Decken- und Tischmikrofonen.",
      },
      {
        question: "Lassen sich Shure-Komponenten mit anderen Plattformen kombinieren?",
        answer:
          "Ja. IntelliMix kann in viele Raum- und DSP-Plattformen integriert werden. Welche Kombination für Sie sinnvoll ist, klären wir in der Fachplanung.",
      },
    ],
    sections: [{
      title: "Mikrofonabdeckung und Audioverarbeitung abstimmen",
      paragraphs: [
        "Bei Shure-Konferenztechnik ist zunächst zu klären, wo gesprochen wird und wie flexibel die Bestuhlung sein muss. Tisch- und Deckenlösungen unterscheiden sich bei Montage, sichtbarer Ausstattung und den zu erfassenden Positionen. Ein freier Tisch ist ein Gestaltungsvorteil, aber kein ausreichendes Auswahlkriterium. Raumhöhe, Nachhall und Hintergrundgeräusche beeinflussen die Planung ebenfalls. Die vorhandene Konferenzplattform und die übrige Audiotechnik bestimmen, welche Schnittstellen und Verarbeitungsschritte benötigt werden.",
        "IntelliMix und das Mikrofonkonzept sind zusammen mit Lautsprechern und Signalrouting zu betrachten. Eine Prüfung sollte Sprache von unterschiedlichen Sitzplätzen sowie die Wiedergabe der entfernten Teilnehmenden umfassen. So lässt sich unterscheiden, ob ein Problem bei der Aufnahme, bei der Verarbeitung oder bei der Ausgabe entsteht. Für den laufenden Betrieb sind dokumentierte Einstellungen und abgestimmte Änderungen sinnvoll, insbesondere bei mehreren vergleichbaren Räumen. Das veröffentlichte Projekt Aluminium Norf zeigt einen Einsatz von Shure in Videokonferenz- und Schulungsumgebungen; daraus folgt jedoch keine identische Geräteempfehlung für andere Räume. Welche Kombination passt, wird anhand der tatsächlichen Anforderungen und des Bestands entschieden.",
      ],
    }],
    websiteUrl: "https://www.shure.com/de-DE",
  },

  {
    slug: "huddly",
    name: "Huddly",
    fullName: "Huddly AS",
    headline: "Huddly Partner – KI-gestützte Konferenzraum-Kameras",
    description:
      "SLT Technology Group integriert Huddly-Kameras (u. a. L1, S1, IQ) für KI-gestützte Video-Erkennung in Konferenz- und Besprechungsräumen.",
    longDescription:
      "Huddly ist ein norwegischer Hersteller für KI-gestützte Konferenzkameras mit Schwerpunkt auf intelligenter Rahmung, Sprecher-Erkennung und Auto-Framing. Wir setzen Huddly insbesondere in Räumen ein, in denen einfache Bedienung und eine ausgewogene Bildaufteilung für remote Teilnehmende wichtig sind.",
    categories: [
      {
        name: "USB-Konferenzkameras",
        description: "KI-gestützte Kameras mit Auto-Framing und Sprecher-Erkennung",
        products: ["Huddly L1", "Huddly S1", "Huddly IQ"],
      },
    ],
    partnerStatus: DEFAULT_PARTNER_STATUS,
    useCases: [
      {
        title: "Hybride Besprechungsräume",
        description:
          "Automatische Bildausschnitte sorgen für gleichberechtigte Wahrnehmung remote Teilnehmender.",
      },
      {
        title: "Management Rooms",
        description:
          "Mehrere Huddly-Kameras pro Raum für Multi-Perspektiv-Ansichten und Sprecher-Tracking.",
      },
    ],
    references: [
      {
        projectName: "GEA Farm Technologies (Bönen, 2024–2026)",
        description:
          "Management Room und drei Besprechungsräume mit Huddly L1 und S1 Kameras, Nureva HDL-310 Audio, Iiyama 65\" Displays und Barco ClickShare CX.",
      },
    ],
    faqs: [
      {
        question: "Was unterscheidet Huddly von klassischen PTZ-Kameras?",
        answer:
          "Huddly arbeitet rein digital mit KI-basierter Rahmung – ohne mechanische Schwenk-/Neige-Mechanik. Das bedeutet weniger Verschleiß und sehr schnelle Reaktionszeit, aber weniger Detail-Zoom als bei klassischer PTZ.",
      },
      {
        question: "Welche Plattformen werden unterstützt?",
        answer:
          "Huddly ist USB-basiert und arbeitet mit allen gängigen UC-Plattformen (Microsoft Teams, Zoom, Webex) sowie BYOD-Setups.",
      },
      {
        question: "Welche Huddly-Kamera passt zu welchem Raum?",
        answer:
          "Huddly ordnet die S1 kleinen bis mittleren Meetingräumen zu (12-MP-Sensor, 120° horizontales Sichtfeld) und die L1 mittleren bis großen Räumen (20,3-MP-1-Zoll-Sensor, 92° horizontal, bis 5x Digitalzoom). Für größere Räume gibt es Huddly Crew als KI-gesteuertes Multi-Kamera-System, das laut Hersteller auf bis zu fünf Kameras skaliert.",
      },
      {
        question: "Brauchen Huddly-Kameras PoE oder USB?",
        answer:
          "Das hängt vom Modell ab: die IQ wird über USB-C mit Strom versorgt, L1 und S1 sind netzwerkbasiert und werden über den Huddly USB-to-PoE-Adapter angebunden (Cat 5e/6/7). Das ist ein Vorteil bei größeren Kabelwegen – die Kamera kann deutlich weiter vom Raumrechner entfernt montiert werden als bei reinen USB-Lösungen.",
      },
      {
        question: "Für welche Plattformen sind die Kameras zertifiziert?",
        answer:
          "Huddly führt für L1 und S1 Zertifizierungen für Microsoft Teams sowie für Barco ClickShare, für die L1 zusätzlich Zoom Rooms inkl. Intelligent Director. Die IQ ist für Microsoft Teams und Teams Rooms zertifiziert, Huddly Crew für Microsoft Teams (auch im Fünf-Kamera-Setup) und Zoom Rooms. Das ist relevant, wenn Sie ein bestehendes ClickShare- oder Teams-Rooms-Konzept ergänzen.",
      },
      {
        question: "Was bringt Room Analytics konkret?",
        answer:
          "L1, S1 und IQ erkennen und zählen Personen im Sichtfeld; die Daten sind laut Hersteller über die Huddly InSights API abrufbar. Für Unternehmen heißt das: belastbare Auslastungsdaten je Raum statt Bauchgefühl – eine gute Grundlage, um Raumklassen und künftige Investitionen zu priorisieren. Datenschutz und Betriebsratsthemen klären wir dabei vorab mit Ihnen.",
      },
    ],
    modelTable: {
      title: "Huddly Kameras im Vergleich",
      intro:
        "Herstellerangaben von huddly.com. Die finale Kameraauswahl treffen wir nach Raumtiefe, Tischgeometrie und Montageort.",
      columns: ["Modell", "Raumgröße laut Hersteller", "Technische Eckdaten"],
      rows: [
        {
          model: "Huddly IQ",
          roomFit: "Huddle- und kleinere Besprechungsräume",
          highlights:
            "12-MP-Sensor (1/2.3\"), 120° horizontal / 150° diagonal, USB-C, Group Framing und Gallery View, zertifiziert für Microsoft Teams Rooms",
        },
        {
          model: "Huddly S1",
          roomFit: "kleine bis mittlere Meetingräume",
          highlights:
            "12-MP-Sensor, 120° horizontal / 150° diagonal, 4x Digitalzoom, Netzwerkanbindung über USB-to-PoE-Adapter, Genius Framing",
        },
        {
          model: "Huddly L1",
          roomFit: "mittlere bis große Meetingräume",
          highlights:
            "20,3-MP-1-Zoll-Sensor (6K), 92° horizontal / 103° diagonal, 5x Digitalzoom, PoE, Genius und Speaker Framing, InSights-Analytics",
        },
        {
          model: "Huddly Crew",
          roomFit: "6–12 Personen, mit Add-on-Kameras größere Räume",
          highlights:
            "KI-gesteuertes Multi-Kamera-System auf L1-Basis, laut Hersteller auf bis zu fünf Kameras skalierbar, Modi Speaker Focus und Team Engagement",
        },
      ],
      sourceNote:
        "Quelle: Produktangaben von huddly.com. Für verbindliche Detailwerte ziehen wir vor Angebotslegung das aktuelle Datenblatt heran.",
    },
    sections: [
      {
        title: "Warum digitales Framing statt mechanischer PTZ?",
        paragraphs: [
          "Huddly nimmt das gesamte Sichtfeld mit hoher Sensorauflösung auf und schneidet den relevanten Bildausschnitt digital heraus. Es gibt keine Motorik, die verschleißt, und keine hörbaren Fahrgeräusche im Raum. Umschnitte erfolgen praktisch verzögerungsfrei.",
          "Der Preis dafür ist ein begrenzter Detail-Zoom in sehr tiefen Räumen. Genau hier setzt Huddly Crew an: mehrere Kameras aus unterschiedlichen Perspektiven, aus denen die KI automatisch die passende Einstellung wählt – näher am Verhalten einer Bildregie als an einer einzelnen Frontkamera.",
        ],
      },
      {
        title: "Verkabelung und Montage in der Praxis",
        paragraphs: [
          "Weil L1, S1 und Crew über Ethernet und PoE-Adapter angebunden werden, sind längere Strecken zwischen Kamera und Raumrechner unkritisch. Das erlaubt eine Montage genau dort, wo der Blickwinkel stimmt – über oder unter dem Display, an der Wand oder auf einem Stativ –, ohne USB-Extender-Ketten.",
        ],
        bullets: [
          "Kameraposition auf Augenhöhe der sitzenden Teilnehmenden anstreben",
          "Gegenlicht durch Fenster in der Bildachse vermeiden oder verschatten",
          "Cat-Verkabelung und PoE-Port in der Raumplanung früh mitdenken",
          "Bei tiefen Räumen Multi-Kamera-Setup statt maximalem Digitalzoom",
        ],
      },
      {
        title: "Kombination mit Audio und Wireless Presentation",
        paragraphs: [
          "Kamera und Audio gehören zusammen betrachtet: In unserem Projekt bei GEA Farm Technologies haben wir Huddly L1 und S1 mit Nureva-HDL-310-Audio, 65-Zoll-Displays und Barco ClickShare CX kombiniert. Huddly führt für L1 und S1 zudem eine Zertifizierung für Barco ClickShare – für BYOD-Räume mit ClickShare ist das eine belastbare Grundlage.",
        ],
      },
    ],
    relatedLinks: [
      {
        label: "Konferenzraum-Ausstattung planen",
        href: "/konferenzraum-ausstattung",
        description: "Kamera, Audio und Display als abgestimmtes Raumkonzept.",
      },
      {
        label: "Barco ClickShare",
        href: "/partner/barco",
        description: "Wireless Presentation und BYOM als Ergänzung zur Huddly-Kamera.",
      },
      {
        label: "Service & Wartung",
        href: "/managed-services",
        description: "Betrieb, Firmware-Pflege und Support für Konferenzraumtechnik.",
      },
    ],
    websiteUrl: "https://www.huddly.com",

  },

  {
    slug: "barco",
    name: "Barco",
    fullName: "Barco N.V.",
    headline: "Barco Partner – ClickShare Wireless Presentation und Conferencing",
    description:
      "SLT Technology Group integriert Barco ClickShare für kabellose Präsentation und ClickShare Conference für hybride Meetings in Enterprise-Räumen.",
    longDescription:
      "Barco ClickShare ist eine etablierte Plattform für Wireless Presentation und BYOM-Conferencing. Wir setzen Barco vor allem dann ein, wenn Wireless Presentation, einfache BYOD-Bedienung und Kompatibilität mit unterschiedlichen Notebooks und Plattformen im Vordergrund stehen.",
    categories: [
      {
        name: "Wireless Presentation",
        description: "Kabellose Übertragung vom Notebook/Tablet auf das Raum-Display",
        products: ["Barco ClickShare"],
      },
      {
        name: "BYOM Conferencing",
        description: "Eigene Geräte nutzen ohne Plattform-Lock-In",
        products: ["Barco ClickShare Conference (CX-Serie)"],
      },
    ],
    partnerStatus: DEFAULT_PARTNER_STATUS,
    useCases: [
      {
        title: "BYOD-Meetingräume",
        description:
          "Gäste oder externe Geräte ohne Treiber-Installation auf das Raum-Display bringen.",
      },
      {
        title: "Hybride Meetings ohne Raum-PC",
        description:
          "ClickShare Conference verbindet das eigene Notebook mit Raum-Kamera und Audio.",
      },
    ],
    references: [
      {
        projectName: "GEA Farm Technologies (Bönen, 2024–2026)",
        description:
          "Barco ClickShare CX im Management Room und in den Besprechungsräumen – BYOD-fähig und sofort einsatzbereit.",
      },
    ],
    faqs: [
      {
        question: "Worin unterscheidet sich ClickShare Conference von klassischer Wireless Presentation?",
        answer:
          "Klassisches ClickShare überträgt nur Inhalte (Präsentation). ClickShare Conference verbindet zusätzlich Raum-Kamera und Audio mit dem Notebook – damit lässt sich jede UC-Plattform (Teams, Zoom, Webex …) ohne Raum-PC nutzen.",
      },
      {
        question: "Funktioniert ClickShare auch mit nicht-Windows-Geräten?",
        answer:
          "Ja. Neben Windows werden macOS, iOS und Android unterstützt – über den ClickShare Button und/oder die ClickShare-App.",
      },
    ],
    sections: [{
      title: "Präsentation und Notebook-Konferenz unterscheiden",
      paragraphs: [
        "Für die Auswahl einer ClickShare-Lösung ist entscheidend, ob nur Inhalte auf dem Raumdisplay gezeigt werden oder ob das Notebook auch Kamera und Audio des Raums nutzen soll. Diese beiden Aufgaben sind nicht gleichzusetzen. In einem BYOM-Konzept führt das eigene Gerät die Konferenz aus; die Raumtechnik ergänzt Aufnahme und Wiedergabe. Deshalb müssen Modell, Anschlüsse und vorhandene Peripherie zusammen geprüft werden. Auch die Richtlinien für Gastgeräte und die zulässige Software auf Unternehmensnotebooks gehören zur Planung.",
        "Der Ablauf sollte mit den tatsächlich vorgesehenen Endgeräten getestet werden: Verbindung herstellen, Inhalte teilen, Raumkamera und Audio in der Konferenz auswählen und die Sitzung beenden. Netzwerk- und Sicherheitsanforderungen werden mit der IT abgestimmt. Für mehrere Räume ist eine konsistente Bedienung hilfreich, ohne unterschiedliche Raumgrößen und Anforderungen zu ignorieren. Bestehende Displays oder Kameras können Teil des Konzepts sein, sofern ihre Eignung und Anbindung geprüft sind. Die GEA-Referenz zeigt ClickShare CX in Management- und Besprechungsräumen. Sie ist ein konkretes Anwendungsbeispiel, keine pauschale Zusage zur Kompatibilität jedes vorhandenen Geräts.",
      ],
    }],
    websiteUrl: "https://www.barco.com/de/clickshare",
  },

  {
    slug: "yealink",
    name: "Yealink",
    fullName: "Yealink Network Technology Co., Ltd.",
    headline: "Yealink Partner – Teams Rooms, MeetingBars und MeetingBoards",
    description:
      "Yealink A40, A50 und MeetingBoard Pro im Vergleich: Teams Rooms, CTP25 und Zubehör-Kompatibilität. Planung und Betrieb durch SLT Technology Group.",
    longDescription:
      "Wir planen Yealink MeetingBar A40 und A50 für Räume mit vorhandenem Display und MeetingBoard Pro für interaktive Zusammenarbeit. Dazu gehören passende Touchkonsolen, Mikrofone und die Einbindung in Teams Rooms oder Zoom Rooms. SLT Technology Group begleitet Auswahl, Installation und Multi-Site-Betrieb – abgestimmt auf Raumgeometrie, IT-Vorgaben und die freigegebene Gerätekonfiguration.",
    media: yealinkMedia,
    categories: [
      {
        name: "MeetingBar (All-in-One)",
        description: "Soundbar mit integrierter Kamera für Teams- und Zoom-Rooms",
        products: [
          "Yealink MeetingBar A10",
          "Yealink MeetingBar A20 (Bestand / EoS)",
          "Yealink MeetingBar A30",
          "Yealink MeetingBar A40",
          "Yealink MeetingBar A50",
        ],

      },
      {
        name: "MeetingBoard",
        description: "Interaktives Display mit integrierter Kamera, Audio und Whiteboard-Funktion",
        products: ["Yealink MeetingBoard Pro (65\" / 75\" / 86\")"],
      },
      {
        name: "Raumbedienung & Buchung",
        description: "Touchkonsole im Raum und separates Buchungspanel an der Tür – mit unterschiedlichen Aufgaben",
        products: ["Yealink CTP25 Touchkonsole", "Yealink RoomPanel / RoomPanel Plus", "Yealink CTP18 für A10 / A20 / A30"],
      },
      {
        name: "Headsets & Konferenztelefone",
        description: "Audio-Endgeräte für hybride Arbeit",
        products: ["Yealink BH-Serie Headsets", "Yealink CP-Serie Konferenztelefone"],
      },
    ],
    partnerStatus: DEFAULT_PARTNER_STATUS,
    useCases: [
      {
        title: "Standardisierter Teams-Rooms-Rollout",
        description:
          "MeetingBars als einheitliches Raumkonzept über mehrere Standorte – mit zentralem Device-Management.",
      },
      {
        title: "Kreativ- und Workshop-Räume",
        description:
          "MeetingBoards mit integriertem Whiteboard für agile Teams und Design-Workshops.",
      },
    ],
    references: [],
    faqs: [
      {
        question: "Worin unterscheiden sich MeetingBar und MeetingBoard?",
        answer:
          "Die MeetingBar ist eine Soundbar mit Kamera für ein bestehendes Raum-Display. Das MeetingBoard ist ein All-in-One-Display mit integrierter Kamera, Audio und interaktivem Whiteboard – ideal für Workshop-Räume.",
      },
      {
        question: "Lassen sich Yealink-Geräte zentral verwalten?",
        answer:
          "Ja. Über die Yealink Device Management Platform (YDMP) oder das Microsoft Teams Admin Center können Geräte zentral konfiguriert, aktualisiert und überwacht werden.",
      },
      {
        question: "Welche MeetingBar passt zu welcher Raumgröße?",
        answer:
          "Die MeetingBar A40 ist für kleine bis mittlere Besprechungsräume ausgelegt; die A50 erweitert die Auswahl um ein Triple-Kamerasystem. A10 und A30 bleiben bei Bestandsräumen relevant. Die A20 wird in der Hersteller-Produktübersicht als End of Service geführt und ist daher keine Standardempfehlung für neue Rollouts. Wir prüfen Raumtiefe, Sitzpositionen, Akustik und Erweiterungen statt allein die Personenzahl.",
      },
      {
        question: "Sind Yealink-Raumsysteme für Microsoft Teams zertifiziert?",
        answer:
          "Yealink führt A40 und A50 als Microsoft Teams Rooms on Android; das MeetingBoard Pro ist ebenfalls für Teams- und Zoom-Rooms-Szenarien vorgesehen. Plattform, Gerätemodus und Lizenzierung werden je Konfiguration geprüft. BYOD mit dem eigenen Notebook erfordert den passenden Anschluss beziehungsweise freigegebenes Zubehör und ersetzt keine native Raumlizenz.",
      },
      {
        question: "Wie lässt sich ein Yealink-Rollout über mehrere Standorte betreiben?",
        answer:
          "Yealink bietet dafür zwei Wege: den Yealink Management Cloud Service (YMCS) als Cloud-Dienst und die Yealink Device Management Platform (YDMP) als On-Premise-Variante. Beide erlauben zentrale Konfiguration, Firmware-Verteilung und Monitoring. Da es sich um Teams-Rooms-on-Android-Geräte handelt, ordnen wir das Device-Management zusätzlich in Ihre bestehende Teams-Administration ein.",
      },
      {
        question: "Was ist bei Erweiterungen und Zubehör zu beachten?",
        answer:
          "CTP25 ist die Touchkonsole für A40, A50 und MeetingBoard Pro im Android-Betrieb. A10, A20 und A30 verwenden CTP18, nicht CTP25. RoomPanel dient dagegen der Raumbuchung und ist weder Mikrofon noch Meeting-Steuerung. Erweiterungsmikrofone benötigen modellabhängig freigegebene Firmware; verschiedene Mikrofonmodelle dürfen laut Hersteller-Kompatibilitätsliste nicht gemischt werden.",
      },
      {
        question: "Yealink MeetingBar A40 oder A50 – welches System passt?",
        answer: "Die A40 kombiniert zwei 48-MP-Kameras und ist eine Option für kleine bis mittlere Räume mit vorhandenem Display. Die A50 nutzt drei 50-MP-Kameras. Entscheidend ist, wie gut die tatsächlichen Sitzplätze erfasst werden, nicht allein die Sensorauflösung. Beide nutzen CTP25; bei größeren oder akustisch schwierigen Räumen prüfen wir zusätzliche Mikrofone und alternative modulare Systeme.",
      },
      {
        question: "Funktioniert Yealink CTP25 mit jeder MeetingBar?",
        answer: "Nein. Yealink listet CTP25 für A40 und A50, nicht für A10, A20 oder A30. Für diese älteren MeetingBars ist CTP18 vorgesehen. Beim MeetingBoard Pro ist außerdem zwischen Android- und Windows-Konfiguration zu unterscheiden: Die Windows-Variante nutzt ein anderes Bedienkonzept. Konsole, Host und Firmware müssen zusammenpassen.",
      },
    ],
    modelTable: {
      title: "Yealink Raumsysteme im Vergleich",
      intro:
        "Herstellerangaben von yealink.com als Orientierung für die Raumzuordnung. Verbindliche Auslegung erfolgt nach Aufmaß und Akustikbetrachtung.",
      columns: ["Modell", "Einsatz & Einordnung", "Technische Eckdaten"],
      rows: [
        {
          model: "MeetingBar A10",
          roomFit: "1–5 Personen (Huddle-/Fokusraum)",
          highlights:
            "4K-Kamera, 120° DFoV, 4x E-Zoom, Auto Framing & Speaker Tracking, Teams Rooms on Android, BYOD-Modus",
        },
        {
          model: "MeetingBar A20",
          roomFit: "Bestandssystem – Hersteller führt End of Service (EoS)",
          highlights:
            "Bestandskompatibilität und Migration prüfen; CTP18 zur Raumbedienung. Kein CTP25, RoomPanel ist ein separates Buchungssystem.",
        },
        {
          model: "MeetingBar A30",
          roomFit: "mittelgroße Räume",
          highlights:
            "Dual-Kamerasystem, CTP18; bis zu vier WPP30 koppelbar, jeweils nur einer gleichzeitig zur Inhaltsfreigabe nutzbar",
        },
        {
          model: "MeetingBar A40",
          roomFit: "Kleine bis mittlere Räume mit vorhandenem Display",
          highlights: "Zwei 48-MP-Kameras, 110° horizontal / 54° vertikal, 8 MEMS-Mikrofone mit Hersteller-Pickup bis 6 m; CTP25 und BYOD mit passender Anbindung",
          specs: { cameraSensors: 2, sensorMegapixels: 48, microphones: 8, pickupMetres: 6 },
        },
        {
          model: "MeetingBar A50",
          roomFit: "Mittlere bis große Räume – Raumtiefe und Sitzplätze individuell prüfen",
          highlights:
            "Drei 50-MP-Kameras, 16 MEMS-Mikrofone mit Hersteller-Pickup bis 10 m, CTP25; Videofunktionen und Auflösung abhängig vom Betriebsmodus",
          specs: { cameraSensors: 3, sensorMegapixels: 50, microphones: 16, pickupMetres: 10 },
        },
        {
          model: "MeetingBoard Pro",
          roomFit: "65\", 75\" oder 86\" – Workshop- und Besprechungsräume",
          highlights:
            "4K-Multi-Touch-Display, drei integrierte 50-MP-Kameras, 16 MEMS-Mikrofone mit Hersteller-Pickup bis 12 m; Android- oder Windows-Konfiguration, MB-12X Pro optional",
          specs: { cameraSensors: 3, sensorMegapixels: 50, microphones: 16, pickupMetres: 12 },
        },
      ],
      sourceNote:
        "Quellen: Yealink-Produktseiten und technische Vergleichsliste, geprüft am 30.11.2026. Mikrofonreichweiten sind Herstellerangaben, keine garantierte Raumabdeckung. Auflösung, Funktionen und Zubehör hängen von Betriebsmodus und Firmware ab.",
    },
    sections: [
      {
        title: "Auswahl: MeetingBar oder MeetingBoard?",
        paragraphs: [
          "Die Entscheidung fällt in der Praxis über das Raumkonzept: Wo bereits ein Display vorhanden ist oder ein großes Bild benötigt wird, ist eine MeetingBar unter dem Display der wirtschaftliche Weg. Wo interaktiv gearbeitet wird – Whiteboarding, Workshops, Design Sessions – spielt das MeetingBoard Pro seine Stärken als All-in-One-Gerät mit Touch, Kamera und Audio aus.",
        ],
        bullets: [
          "Bestehendes Display, neue Standardräume → MeetingBar A40 / A50 nach Sicht- und Akustikprüfung",
          "A10 / A30 im Bestand → Zubehör und Firmware prüfen; A20-EoS bei der Migration berücksichtigen",
          "Interaktive Zusammenarbeit, Whiteboarding → MeetingBoard Pro",
          "Zweites Display für Inhalt + Teilnehmende → Ausgang und Plattformfreigabe der konkreten Konfiguration prüfen",
        ],
      },
      {
        title: "Yealink MeetingBar A40 vs. A50: Kameras, Raumtiefe und Erweiterungen",
        paragraphs: [
          "Die A40 verbindet zwei 48-MP-Kameras und ein integriertes Mikrofonarray mit einer kompakten Installation am vorhandenen Display. Die A50 setzt auf ein Triple-Kamerasystem mit drei 50-MP-Sensoren. Mehr Sensoren bedeuten jedoch nicht automatisch, dass jede Sitzposition in einem langen Boardroom ausreichend groß oder unverdeckt dargestellt wird. Wir vergleichen Blickwinkel, Tischposition, Abstand und die gewünschte Sprecheransicht anhand des konkreten Raums.",
          "Für beide Systeme ist CTP25 die passende Touchkonsole. Zusätzliche Mikrofone werden gezielt geplant: Die Herstellerliste erlaubt bei der A40 bis zu zwei VCM35 Pro, bei der A50 bis zu drei – jeweils erst ab dem freigegebenen Firmwarestand. Die maximale Anzahl beschreibt Anschlusskompatibilität, nicht eine garantierte akustische Abdeckung. Für stark hallende Räume oder komplexe Tischformen prüfen wir eine separate Audio- und Kameralösung.",
        ],
      },
      {
        title: "Yealink CTP25 und RoomPanel: Bedienung ist nicht Buchung",
        paragraphs: [
          "CTP25 steht im Besprechungsraum und bedient das gekoppelte Konferenzsystem. Am MeetingBoard Pro kann die Verbindung im Android-Betrieb direkt über den VCH-Anschluss oder über das gemeinsame LAN erfolgen. Beim LAN-Betrieb gehören Stromversorgung, Erreichbarkeit und die Kopplung zum Installationskonzept. Für MeetingBoard-Pro-Konfigurationen mit Windows muss das hierfür vorgesehene Bedienpanel separat ausgewählt werden.",
          "RoomPanel und RoomPanel Plus werden außerhalb des Raums montiert. Sie zeigen Verfügbarkeit und Termine an und ermöglichen Raumbuchung beziehungsweise Check-in mit der unterstützten Kalenderplattform. Sie ersetzen kein CTP25 und erweitern weder Kamera noch Audio einer MeetingBar. Die Einrichtung benötigt die passende Teams- oder Zoom-Konfiguration, Raumkonten und die jeweils erforderlichen Berechtigungen und Lizenzen.",
        ],
      },
      {
        title: "Teams Rooms, Zoom Rooms oder BYOD: Was wird tatsächlich benötigt?",
        paragraphs: [
          "Ein natives Raumsystem startet Besprechungen über das Raumkonto und die zugehörige Plattform. Dafür planen wir Teams-Rooms- beziehungsweise Zoom-Rooms-Lizenz, Kalenderanbindung, Geräteverwaltung und Netzwerkanforderungen. Teams Rooms on Android ist nicht dasselbe wie Teams Rooms on Windows: Eine Windows-Lösung benötigt die passende Compute- und Bedienkonfiguration und wird nicht durch eine beliebige USB-Verbindung aus der Android-Bar erzeugt.",
          "Bei BYOD übernimmt das Notebook die Besprechungsanwendung. Kamera und Audio des Raums werden über eine freigegebene USB- beziehungsweise BYOD-Anbindung bereitgestellt. Der Anschluss am Notebook, Stromversorgung, Kabellänge und unterstützte Funktionen müssen zusammenpassen. Die Kamerasensorauflösung ist außerdem nicht gleich der übertragenen Videoauflösung: Yealink unterscheidet lokale Inhaltsfreigabe, Videoanruf und Betriebsmodus. Wir prüfen deshalb den tatsächlichen Arbeitsablauf mit Ihrer Plattform statt pauschal 4K-Meetings zu versprechen.",
        ],
      },
      {
        title: "Rollout und Betrieb über mehrere Standorte",
        paragraphs: [
          "Für Multi-Site-Rollouts standardisieren wir Raumtypen statt Einzelräume: identische Gerätekombination je Raumklasse, identische Verkabelung, identisches Bedienkonzept. Das reduziert Schulungsaufwand und macht Ersatzteil- und Servicelogistik planbar.",
          "Den laufenden Betrieb bilden wir über YMCS beziehungsweise YDMP ab – inklusive Firmware-Stand, Geräteinventar und Monitoring. Damit lassen sich Firmware-Wellen kontrolliert ausrollen, statt Räume einzeln anzufassen.",
        ],
      },
      {
        title: "Netzwerk- und Teams-Voraussetzungen",
        paragraphs: [
          "Yealink-Raumsysteme sind Netzwerkgeräte: sie benötigen ein sauber geplantes Segment, freigegebene Ports für den UC-Dienst, ausreichende QoS-Priorisierung für Sprach- und Videopakete sowie ein Konzept für Zertifikate und Geräte-Accounts. Diese Punkte klären wir gemeinsam mit Ihrer IT vor der Installation – erfahrungsgemäß entstehen die meisten Störungen im Betrieb nicht am Endgerät, sondern an Netzwerk- und Identity-Themen.",
        ],
      },
    ],
    compatibility: [
      { accessory: "CTP25", systems: ["MeetingBar A40", "MeetingBar A50", "MeetingBoard Pro (Android)"], purpose: "Meeting-Steuerung, Inhaltsfreigabe und BYOD je Betriebsmodus", requirement: "Nicht für A10 / A20 / A30; Host und Konsole mit passendem Firmwarestand. MeetingBoard Pro mit Windows separat planen." },
      { accessory: "CTP18", systems: ["MeetingBar A10", "MeetingBar A20", "MeetingBar A30"], purpose: "Touchbedienung älterer MeetingBars", requirement: "Nicht als CTP25-Ersatz an A40 / A50 einplanen; Firmware von Konsole und Host abstimmen." },
      { accessory: "VCM35 Pro", systems: ["MeetingBar A40", "MeetingBar A50"], purpose: "Zusätzliche Tischmikrofone: A40 bis zu 2, A50 bis zu 3", requirement: "A40 ab 289.320.0.94; A50 ab 323.320.0.71. Unterschiedliche Mikrofonmodelle nicht mischen.", minimumFirmware: { "MeetingBar A40": "289.320.0.94", "MeetingBar A50": "323.320.0.71" } },
      { accessory: "MB-12X Pro", systems: ["MeetingBoard Pro"], purpose: "Externe Kamera für die Pro-Generation", requirement: "MB-CAM-6X / MB-CAM-12X der ersten MeetingBoard-Generation sind kein Ersatz; Betriebsmodus und Freigabe prüfen." },
      { accessory: "RoomPanel / RoomPanel Plus", systems: ["Unterstützte Teams- oder Zoom-Raumbuchung"], purpose: "Termine, Verfügbarkeit und Buchung an der Tür", requirement: "Separates Kalender- und Buchungssystem, keine MeetingBar-Touchkonsole; Konten, Lizenzen und Plattformversion prüfen." },
    ],
    sources: [
      { label: "Yealink: MeetingBar A40 für Zoom Rooms", url: "https://www.yealink.com/en/product-detail/zoom-rooms-meetingbar-a40" },
      { label: "Yealink: MeetingBar A50 für mittlere bis große Räume", url: "https://www.yealink.com/en/product-detail/microsoft-teams-rooms-meetingbar-a50" },
      { label: "Yealink: technische MeetingBar-Vergleichsliste", url: "https://support.yealink.com/docs/a50/yealink-meetingbar-specification-comparison-list/74d1d3744e0a46f5886097f290b61e3f" },
      { label: "Yealink: MeetingBoard Pro – Kamera, Audio und Plattformen", url: "https://www.yealink.com/en/product-detail/microsoft-teams-rooms-meetingboardpro" },
      { label: "Yealink: A40 und A50 im Herstellervergleich", url: "https://www.yealink.com/en/product-campare/microsoft-teams-rooms-meetingbar-a40_microsoft-teams-rooms-meetingbar-a50_roomsensor" },
      { label: "Yealink: Zubehör-Kompatibilitätsliste und Mindest-Firmware", url: "https://support.yealink.com/docs/a40/rooms-accessories-compatibility-lists/e9da111603c2441c927bf39c4da3acf0" },
      { label: "Yealink: CTP25 am MeetingBoard Pro koppeln", url: "https://support.yealink.com/docs/ctp25/pair-ctp25-with-yealink-meetingboard-pro/3a2c6fb93f2e460bba7df43e0d4dabda" },
      { label: "Yealink: RoomPanel und Raumbuchung", url: "https://www.yealink.com/en/onepage/yealink-meeting-room-booking-system" },
      { label: "Yealink: Produktfamilien und EoS-Kennzeichnung", url: "https://support.yealink.com/docs/a50/rooms-product-family/8ef6d73f8d2b46bfae70b3d923cc6d02" },
    ],
    relatedLinks: [
      {
        label: "Konferenzraum-Ausstattung planen",
        href: "/konferenzraum-ausstattung",
        description: "Raumklassen, Komponenten und Auslegung für Teams- und Zoom-Räume.",
      },
      {
        label: "Service & Wartung für AV-Technik",
        href: "/managed-services",
        description: "Managed Services, Firmware-Pflege und Störungsmanagement im Rollout.",
      },
      {
        label: "Videokonferenz-Systeme",
        href: "/videokonferenzanlage",
        description: "Lösungsüberblick für hybride Meetings und Multi-Site-Umgebungen.",
      },
      { label: "MeetingBoard Pro im Detail", href: "/ratgeber/yealink-meetingboard-pro", description: "Displaygrößen, Whiteboard und Einsatzszenarien des All-in-One-Systems." },
    ],
    websiteUrl: "https://www.yealink.com",

  },

  {
    slug: "cisco",
    name: "Cisco",
    fullName: "Cisco Systems, Inc.",
    headline: "Cisco Partner – IT-Netzwerk, Meraki und WLAN für AV-Infrastruktur",
    description:
      "SLT Technology Group plant und integriert Cisco- und Cisco-Meraki-Netzwerkinfrastruktur als Fundament für moderne AV- und Kommunikationssysteme.",
    longDescription:
      "Cisco und Cisco Meraki sind etablierte Plattformen für Enterprise-Netzwerke, Switching, WLAN und Cloud-managed Infrastructure. Wir setzen Cisco insbesondere als Fundament für AV-over-IP, Unified Communications und sichere WLAN-Versorgung an mehreren Standorten ein – inklusive Funkausleuchtung (z. B. mit EKAHAU) und strukturierter Verkabelung.",
    categories: [
      {
        name: "Switching & Routing",
        description: "Managed Switches und Router für unternehmensweite Netzwerke",
        products: ["Cisco Catalyst", "Cisco Meraki MS-Switches"],
      },
      {
        name: "WLAN / Wireless",
        description: "Enterprise-WLAN inkl. Funkausleuchtung und Site Survey",
        products: ["Cisco Meraki MR Access Points"],
      },
      {
        name: "Sicherheit",
        description: "Firewall- und SD-WAN-Lösungen für Multi-Site-Umgebungen",
        products: ["Cisco Meraki MX"],
      },
    ],
    // Cisco gehört nicht zur bestätigten Zertifizierungs-Liste – neutraler Status.
    partnerStatus: "Hersteller-Partner der SLT Technology Group",
    useCases: [
      {
        title: "WLAN-Rollout über mehrere Werksstandorte",
        description:
          "Vom Site Survey über die Verkabelung bis zum laufenden Betrieb – Cloud-managed über Cisco Meraki.",
      },
      {
        title: "Sichere AV-Netzwerksegmentierung",
        description:
          "VLAN-Konzepte für AV-over-IP und UC, abgegrenzt vom restlichen Produktivnetz.",
      },
    ],
    references: [
      {
        projectName: "Sonoco – mehrere Standorte (deutschlandweit, 2022–2023)",
        description:
          "Komplette WiFi-Infrastruktur für mehrere Werksstandorte: EKAHAU-Ausleuchtung, Cat-7-Verkabelung und Cisco Meraki Implementierung im laufenden 24/7-Betrieb.",
      },
    ],
    faqs: [
      {
        question: "Warum oft Cisco Meraki statt klassischer Cisco-Catalyst-Switches?",
        answer:
          "Meraki ist Cloud-managed – das vereinfacht den Betrieb mehrerer Standorte deutlich. Für rein lokal verwaltete Umgebungen oder bestehende Catalyst-Landschaften kann klassisches Cisco besser passen. Wir bewerten das je Projekt.",
      },
      {
        question: "Übernimmt SLT auch die Funkausleuchtung?",
        answer:
          "Ja. Wir führen WLAN-Site-Surveys (z. B. mit EKAHAU) durch und planen die Access-Point-Positionierung auf Basis der gemessenen Ausleuchtung – nicht nach Bauchgefühl.",
      },
    ],
    sections: [{
      title: "AV-Anforderungen in die Netzwerkplanung einbeziehen",
      paragraphs: [
        "Konferenztechnik und AV-over-IP sind auf eine passende Netzwerkinfrastruktur angewiesen. Bei der Planung werden deshalb Endgeräte, benötigte Verbindungen, vorhandene Switches und die vorgesehene Verwaltung zusammen betrachtet. Netzwerksegmente müssen zu den Sicherheitsvorgaben passen, ohne erforderliche Kommunikation zwischen Komponenten zu verhindern. Welche Konfiguration geeignet ist, hängt von den eingesetzten Systemen und der bestehenden IT-Architektur ab. Eine pauschale Empfehlung für jeden Raum oder Standort würde diese Unterschiede übergehen.",
        "Für WLAN sind die tatsächlichen Nutzungsflächen, baulichen Bedingungen und erwarteten Endgeräte wichtig. Ein Site Survey liefert eine Grundlage für die Positionierung von Access Points und die Prüfung der Abdeckung. Bei mehreren Standorten kommen einheitliche Konfigurationen, Zuständigkeiten und die zentrale Verwaltung hinzu. Die veröffentlichte Sonoco-Referenz verbindet Funkausleuchtung, strukturierte Verkabelung und Cisco Meraki an mehreren Werksstandorten. Für ein neues Projekt werden Bestand und Betriebsanforderungen erneut bewertet. Auch nach der Installation sollten Änderungen und Konfigurationsstände nachvollziehbar bleiben. Die Wahl zwischen Cisco- und Meraki-Komponenten richtet sich nach den technischen Anforderungen und dem gewünschten Verwaltungsmodell.",
      ],
    }],
    websiteUrl: "https://www.cisco.com/c/de_de/index.html",
  },
];

export function getPartnerBySlug(slug: string): Partner | undefined {
  return partners.find((p) => p.slug === slug);
}

export function getAllPartnerSlugs(): string[] {
  return partners.map((p) => p.slug);
}
