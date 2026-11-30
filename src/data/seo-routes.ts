/**
 * Zentraler Route-Katalog für Prerender und Sitemap.
 * Single Source of Truth für: Title, Description, H1, Hero-Intro,
 * canonical, og:image, noindex, breadcrumbs, routeType.
 */
import { cities, topics, getLocalSEORoutes, isNoindex, getContentOverride } from "./localSEO";
import { getRegion, regionDescription, isServiceKey, REGIONAL_MODIFIED } from "./regionen";
import { partners } from "./partners";
import { ratgeberPosts } from "./ratgeberPosts";
import { solutionPages } from "./solutionPages";
import { outdoorLedArticle } from "./outdoorLedArticle";
import { guides, newsArticles } from "./newsFeed";


export type RouteType =
  | "home"
  | "page"
  | "solution"
  | "localseo"
  | "ratgeber"
  
  | "news"
  | "project"
  | "job"
  | "partner"
  | "legal";


export interface SeoBreadcrumb {
  name: string;
  path: string;
}

export interface SeoRoute {
  path: string;
  title: string;
  description: string;
  h1: string;
  intro: string[];
  canonical?: string;
  ogImage?: string;
  ogType?: "website" | "article" | "product";
  noindex?: boolean;
  changefreq?: string;
  priority?: number;
  lastmod?: string;
  breadcrumbs?: SeoBreadcrumb[];
  routeType: RouteType;
  // routeType-spezifische Zusatzdaten:
  topic?: string; // localseo
  city?: string; // localseo
  articleSlug?: string; // ratgeber/news
  articleDate?: string; // ratgeber/news
  articleCategory?: string; // ratgeber/news
  articleImage?: string; // news
  solutionSlug?: string; // solution
}



// ───────────────────────────────────────────────────────────
// 1) MAIN_ROUTES
// ───────────────────────────────────────────────────────────
export const MAIN_ROUTES: SeoRoute[] = [
  {
    path: "/",
    routeType: "home",
    title: "Konferenzraum-Ausstattung & AV-Systemhaus NRW | SLT TG",
    description:
      "AV-Systemhaus für Konferenzraum-Ausstattung, Videokonferenz und Digital Signage: Fachplanung, Rollout und Service für Unternehmen in NRW und bundesweit.",
    h1: "Medientechnik für Konferenzräume und hybride Zusammenarbeit",
    intro: [
      "Wir planen, integrieren und betreiben Konferenz- und Medientechnik für Konzerne, Industrie und großen Mittelstand in Deutschland und Europa.",
      "Standardisierte Rollouts, Vendor-zertifizierte Integration, Managed Services – herstellerneutral und partnerschaftlich.",
    ],
    canonical: "/",
    ogImage: "/assets/hero-konferenzraum.jpg",
    changefreq: "weekly",
    priority: 1.0,
  },
  {
    path: "/loesungen",
    routeType: "page",
    title: "AV-Lösungen: Huddle bis Auditorium | SLT Technology Group",
    description:
      "AV-Lösungen von Huddle Space bis Auditorium: Meetingräume, Boardrooms, Empfang und Digital Signage – standardisierbar für Multi-Site-Rollouts.",
    h1: "AV-Lösungen für Konferenzraum, Auditorium & mehr",
    intro: [
      "Vom Huddle Space bis zum Auditorium: SLT Technology Group entwickelt skalierbare, standardisierbare Konzepte für moderne Enterprise-Arbeitswelten.",
    ],
    canonical: "/loesungen",
    ogImage: "/assets/solutions/conference-room.jpg",
    changefreq: "monthly",
    priority: 0.9,
    breadcrumbs: [{ name: "Lösungen", path: "/loesungen" }],
  },
  {
    path: "/technologien",
    routeType: "page",
    title: "Technologien & Hersteller | SLT Technology Group",
    description:
      "Herstellerneutrale Beratung zu Videokonferenz, IT, Displays, Audio und Steuerung – mit zertifizierten Systemen von Crestron, Q-SYS, Shure u. a.",
    h1: "Herstellerneutrale Technologieberatung",
    intro: [
      "Best-of-Breed-Technologien führender Enterprise-Hersteller – zu einem konsistenten, herstellerneutralen Gesamtsystem integriert.",
    ],
    canonical: "/technologien",
    changefreq: "monthly",
    priority: 0.8,
    breadcrumbs: [{ name: "Technologien", path: "/technologien" }],
  },
  {
    path: "/finanzierung",
    routeType: "page",
    title: "AV-Finanzierung: Kauf, Leasing, AV-as-a-Service | SLT TG",
    description:
      "Finanzierungsmodelle für Medientechnik im Vergleich: Direktkauf, Leasing und AV-as-a-Service – passend zu Budget, Bilanz und Rollout-Plan.",
    h1: "Flexible Finanzierungsoptionen",
    intro: [
      "Kauf, Leasing oder AV-as-a-Service: Wir finden das passende Modell für Budget, Bilanz und Rollout-Plan.",
    ],
    canonical: "/finanzierung",
    changefreq: "monthly",
    priority: 0.7,
    breadcrumbs: [{ name: "Finanzierung", path: "/finanzierung" }],
  },
  {
    path: "/projekte",
    routeType: "project",
    title: "Referenzen & Projekte | SLT Technology Group",
    description:
      "Realisierte AV- und IT-Projekte für Konzerne und Industrie: Boardrooms, standortübergreifende Rollouts, hybride Meetingräume und Netzwerkinfrastruktur.",
    h1: "Referenzprojekte: Medientechnik, IT & Netzwerk",
    intro: [
      "Einblicke in realisierte Enterprise-AV- und IT-Projekte – vom Einzelraum bis zum standortübergreifenden Multi-Site-Rollout.",
    ],
    canonical: "/projekte",
    ogImage: "/assets/projects/alunorf/alunorf-main.jpg",
    changefreq: "weekly",
    priority: 0.9,
    breadcrumbs: [{ name: "Projekte", path: "/projekte" }],
  },
  {
    path: "/ueber-uns",
    routeType: "page",
    title: "Über uns: Team & Standorte | SLT Technology Group",
    description:
      "Inhabergeführtes AV-Systemhaus: Team, Standorte Krefeld und Bonn, Zertifizierungen und Werte – lernen Sie SLT Technology Group kennen.",
    h1: "Die Geschichte der SLT Technology Group",
    intro: [
      "Inhabergeführt, partnerschaftlich, zertifiziert: Das Team von SLT Technology Group steht für transparente Enterprise-AV-Integration.",
    ],
    canonical: "/ueber-uns",
    ogImage: "/assets/team/team-photo.jpg",
    changefreq: "monthly",
    priority: 0.7,
    breadcrumbs: [{ name: "Über uns", path: "/ueber-uns" }],
  },
  {
    path: "/kontakt",
    routeType: "page",
    title: "Kontakt: Krefeld & Bonn | SLT Technology Group",
    description:
      "Kontakt zur SLT Technology Group: Hauptsitz Krefeld, Standort Bonn. Telefon, E-Mail und Anfahrt – Ihr Ansprechpartner für AV- und IT-Projekte in NRW.",
    h1: "Kontakt aufnehmen – kostenlose Erstberatung",
    intro: [
      "Sprechen Sie mit uns – per Telefon, E-Mail oder direkt vor Ort in Krefeld oder Bonn.",
    ],
    canonical: "/kontakt",
    changefreq: "monthly",
    priority: 0.8,
    breadcrumbs: [{ name: "Kontakt", path: "/kontakt" }],
  },
  {
    path: "/projektanfrage",
    routeType: "page",
    title: "AV-Projektanfrage stellen | SLT Technology Group",
    description:
      "Ihr AV- oder IT-Projekt in fünf Schritten anfragen: Kontaktdaten, Projektrahmen, Anforderungen und Unterlagen übermitteln – unverbindlich und kostenfrei.",
    h1: "Starten Sie Ihr Projekt",
    intro: [
      "In nur 5 Schritten zu Ihrer individuellen Anfrage – unverbindlich und kostenfrei.",
    ],
    canonical: "/projektanfrage",
    changefreq: "monthly",
    priority: 0.9,
    breadcrumbs: [{ name: "Projektanfrage", path: "/projektanfrage" }],
  },
  {
    path: "/karriere",
    routeType: "page",
    title: "Karriere: AV-Jobs in Krefeld & Bonn | SLT Technology Group",
    description:
      "Karriere bei SLT Technology Group: Stellenangebote für Medientechnik sowie Ausbildungen in Büromanagement und Veranstaltungstechnik in Krefeld und Bonn.",
    h1: "Starte mit uns durch.",
    intro: [
      "Werden Sie Teil eines wachsenden, inhabergeführten Enterprise-AV-Systemhauses mit Standorten in Krefeld und Bonn.",
    ],
    canonical: "/karriere",
    changefreq: "weekly",
    priority: 0.7,
    breadcrumbs: [{ name: "Karriere", path: "/karriere" }],
  },
  {
    path: "/news",
    routeType: "page",
    title: "News & Wissen aus der AV-Welt | SLT Technology Group",
    description:
      "News, Messeberichte und Produktneuheiten aus der professionellen AV-Welt – kuratiert für IT-Entscheider, Facility Manager und Workplace-Verantwortliche.",
    h1: "News & Ratgeber AV- & IT-Welt",
    intro: [
      "Trends, Innovationen und Praxiswissen aus der professionellen Enterprise-Medientechnik – von uns kuratiert.",
    ],
    canonical: "/news",
    changefreq: "daily",
    priority: 0.8,
    breadcrumbs: [{ name: "News", path: "/news" }],
  },
  {
    path: "/ratgeber",
    routeType: "page",
    title: "Ratgeber Konferenz- & Medientechnik | SLT Technology Group",
    description:
      "Praxiswissen für IT-Entscheider und Facility Manager: Raumgrößen, Plattform-Vergleiche, Kostenrahmen und Rollout-Erfahrungen – neutral erklärt.",
    h1: "Ratgeber Konferenz- & Medientechnik",
    intro: [
      "Praxiswissen für IT-Entscheider, Facility Manager und Workplace-Verantwortliche: neutrale Empfehlungen, realistische Kostenrahmen und fundierte Vergleiche.",
    ],
    canonical: "/ratgeber",
    changefreq: "monthly",
    priority: 0.8,
    breadcrumbs: [{ name: "Ratgeber", path: "/ratgeber" }],
  },
  {
    path: "/konferenzraum-ausstattung",
    routeType: "page",
    title: "Konferenzraum-Ausstattung | SLT Technology Group",
    description:
      "Konferenzraum-Ausstattung vom Huddle Space bis zum Auditorium: AV-Komponenten, Raumgrößen und Anwendungsfälle – Kosten nach Bedarfsanalyse.",
    h1: "Konferenzraum-Ausstattung nach Raumgröße",
    intro: [
      "Vom Huddle Space bis zum Auditorium: typische Komponenten-Auswahl und Anwendungsfälle. Die konkrete Planung erfolgt herstellerneutral und projektspezifisch.",
      "Standardisierbar, skalierbar und herstellerneutral – für Konzerne, Industrie und großen Mittelstand.",
    ],
    canonical: "/konferenzraum-ausstattung",
    ogImage: "/assets/hero-konferenzraum.jpg",
    changefreq: "monthly",
    priority: 0.95,
    breadcrumbs: [{ name: "Konferenzraum-Ausstattung", path: "/konferenzraum-ausstattung" }],
  },
  {
    path: "/konferenzraumplaner",
    routeType: "page",
    title: "Konferenzraumplaner: 3D & Sitzplatzprüfung | SLT TG",
    description: "Konferenzraum online vorplanen: 3D-Raum, maßstäblicher 2D-Grundriss, Sitzplatzprüfung, Stückliste und Exporte mit Herstellerquellen.",
    h1: "Konferenzraumplaner mit 3D, Grundriss und Sitzplatzprüfung",
    intro: ["Interaktive AV-Vorplanung mit maßstäblichem Raum, getrennten Herstellerbereichen, Varianten, Geräteketten und nachvollziehbaren Exporten."],
    canonical: "/konferenzraumplaner",
    ogImage: "/assets/hero-konferenzraum.jpg",
    changefreq: "monthly",
    priority: 0.85,
    lastmod: "2026-11-29",
    breadcrumbs: [{ name: "Konferenzraumplaner", path: "/konferenzraumplaner" }],
  },
  {
    path: "/konferenzraumplaner/pruefliste",
    routeType: "page",
    title: "SLT-Prüfliste Raumplanung | SLT Technology Group",
    description: "Interne SLT-Prüfliste für gespeicherte Konferenzraumplanungen: geschützter Zugriff auf Kontaktdaten, Raummaße, Technikvarianten und Prüfstatus.",
    h1: "SLT-Prüfliste für Konferenzraumplanungen",
    intro: ["Geschützte interne Sicht auf bestätigt gespeicherte Raumplanungen und deren fachliche Prüfschritte."],
    canonical: "/konferenzraumplaner/pruefliste",
    noindex: true,
    lastmod: "2026-11-29",
    breadcrumbs: [{ name: "Konferenzraumplaner", path: "/konferenzraumplaner" }, { name: "SLT-Prüfliste", path: "/konferenzraumplaner/pruefliste" }],
  },
  {
    path: "/managed-services",
    routeType: "page",
    title: "Managed Services & Wartung für AV | SLT Technology Group",
    description:
      "Managed Services für Konferenz- und Medientechnik: Service Desk, 24/7-Monitoring und Wartung nach ITIL v4 – multi-site-fähig, herstellerneutral.",
    h1: "Managed Services & Wartung für Konferenz- und Medientechnik",
    intro: [
      "Wir übernehmen den laufenden Betrieb Ihrer AV-Umgebung: zentraler Service Desk, proaktives 24/7-Monitoring, Managed Rooms und planbare Wartung.",
      "Als Managed Service Provider für AV und IT arbeiten wir nach ITIL v4, abgestimmt mit Ihrer internen IT und über alle Standorte hinweg – zur kalkulierbaren monatlichen Servicepauschale.",
    ],
    canonical: "/managed-services",
    changefreq: "monthly",
    priority: 0.9,
    lastmod: "2026-10-31",
    breadcrumbs: [{ name: "Managed Services & Wartung", path: "/managed-services" }],
  },
  {
    path: "/digital-signage",
    routeType: "page",
    title: "Digital Signage Anbieter | SLT Technology Group",
    description:
      "Digital Signage für Unternehmen: Fachplanung, Displays und LED-Walls, CMS-Integration, Multi-Site-Rollout und Service – aus NRW, bundesweit.",
    h1: "Digital Signage – geplant, integriert, betrieben",
    intro: [
      "Von der Empfangs-LED bis zum standortübergreifenden Display-Netz: Wir planen, installieren und betreiben Digital-Signage-Anlagen als AV-Systemhaus.",
      "Inklusive CMS-Auswahl, Netzwerk- und IT-Integration, Room-Booking-Panels und Outdoor-LED – herstellerneutral und multi-site-fähig.",
    ],
    canonical: "/digital-signage",
    ogImage: "/assets/hero-konferenzraum.jpg",
    changefreq: "monthly",
    priority: 0.95,
    breadcrumbs: [{ name: "Digital Signage", path: "/digital-signage" }],
  },
  {
    path: "/videokonferenzanlage",
    routeType: "page",
    title: "Videokonferenzanlage | SLT Technology Group",
    description:
      "Videokonferenzanlage planen, installieren und betreiben lassen: Kamera, Audio, Display und Steuerung für Teams- und Zoom-Räume – herstellerneutral.",
    h1: "Videokonferenzanlage – passend zum Raum geplant",
    intro: [
      "Kamera, Audio, Display und Bedienung als durchdachtes Gesamtsystem – vom Huddle Room bis zum Auditorium.",
      "Passend zu Microsoft Teams, Zoom oder BYOD, abgestimmt mit Ihrer IT und optional im Managed-Service-Betrieb.",
    ],
    canonical: "/videokonferenzanlage",
    ogImage: "/assets/hero-konferenzraum.jpg",
    changefreq: "monthly",
    priority: 0.95,
    breadcrumbs: [{ name: "Videokonferenzanlage", path: "/videokonferenzanlage" }],
  },
];


// ───────────────────────────────────────────────────────────
// 2) LOCALSEO_ROUTES (aus getLocalSEORoutes())
// ───────────────────────────────────────────────────────────
function buildRegionDescription(topicKey: string, cityKey: string): string {
  const region = getRegion(cityKey);
  if (region && isServiceKey(topicKey)) return regionDescription(region, topicKey).text;
  return getContentOverride(topicKey, cityKey)?.heroSubtitle ?? "";
}

export const LOCALSEO_ROUTES: SeoRoute[] = getLocalSEORoutes().map((r) => {
  const topic = topics[r.topic];
  const city = cities[r.city];
  const region = getRegion(r.city);
  const override = region ? undefined : getContentOverride(r.topic, r.city);

  const h1 = override?.heroTitle ?? `${topic.shortTitle} ${city.name}`;
  const intro = region && isServiceKey(r.topic) ? [region.leistungen[r.topic]?.einleitung ?? ""] : [override?.heroSubtitle ?? "", override?.intro ?? ""];
  const title = override
    ? `${override.heroTitle.replace(/ in Nordrhein-Westfalen$/, " NRW")} | SLT Technology Group`
    : `${topic.shortTitle} ${city.name} | SLT Technology Group`;
  const description = buildRegionDescription(r.topic, r.city);

  return {
    path: r.path,
    routeType: "localseo" as RouteType,
    title,
    description,
    h1,
    intro: intro.filter(Boolean),
    canonical: r.path,
    ogImage: "/assets/hero-konferenzraum.jpg",
    noindex: r.noindex,
    changefreq: "monthly",
    priority: 0.8,
    lastmod: region ? REGIONAL_MODIFIED : undefined,
    breadcrumbs: [
      { name: topic.title, path: `/${topic.baseSlug}/krefeld` },
      { name: city.name, path: r.path },
    ],
    topic: r.topic,
    city: r.city,
  };
});

// ───────────────────────────────────────────────────────────
// 3) RATGEBER_ROUTES
// ───────────────────────────────────────────────────────────
const LEGACY_RATGEBER_ROUTES: SeoRoute[] = [
  {
    path: "/ratgeber/raumbuchungssystem-konferenzraeume",
    routeType: "ratgeber",
    title: "Raumbuchungssystem für Konferenzräume | SLT Technology Group",
    description:
      "Raumbuchungssystem planen: Kalender-Integration in Microsoft 365 oder Google Workspace, Türpanels, Auto-Release und Datenschutz – mit Checkliste.",
    h1: "Raumbuchungssystem für Konferenzräume: Auswahl, Integration und Betrieb",
    intro: [
      "Woraus ein Raumbuchungssystem besteht, wie es an Microsoft 365 oder Google Workspace andockt und welche sechs Kriterien vor der Bestellung geklärt gehören.",
    ],
    canonical: "/ratgeber/raumbuchungssystem-konferenzraeume",
    ogType: "article",
    ogImage: "/assets/ratgeber/raumbuchung-og.jpg",
    changefreq: "monthly",
    priority: 0.8,
    lastmod: "2026-09-10",
    breadcrumbs: [
      { name: "Ratgeber", path: "/ratgeber" },
      { name: "Raumbuchungssystem für Konferenzräume", path: "/ratgeber/raumbuchungssystem-konferenzraeume" },
    ],
    articleSlug: "raumbuchungssystem-konferenzraeume",
    articleDate: "2026-09-10",
    articleCategory: "Planung",
  },
  {
    path: "/ratgeber/yealink-meetingboard-pro",
    routeType: "ratgeber",
    title: "Yealink MeetingBoard Pro | SLT Technology Group",
    description:
      "Yealink MeetingBoard Pro im Praxis-Check: Funktionen, Größen und Einsatzszenarien – inklusive Installation durch SLT Technology Group.",
    h1: "Yealink MeetingBoard Pro: All-in-One Lösung für Microsoft Teams Rooms",
    intro: [
      "Funktionen, Größen und Einsatzszenarien des Yealink MeetingBoard Pro – inklusive Installation durch SLT Technology Group als autorisierter Partner.",
    ],
    canonical: "/ratgeber/yealink-meetingboard-pro",
    ogType: "article",
    changefreq: "monthly",
    priority: 0.8,
    lastmod: "2026-03-26",
    breadcrumbs: [
      { name: "Ratgeber", path: "/ratgeber" },
      { name: "Yealink MeetingBoard Pro", path: "/ratgeber/yealink-meetingboard-pro" },
    ],
    articleSlug: "yealink-meetingboard-pro",
    articleDate: "2026-03-26",
    articleCategory: "Produkte",
  },
  {
    path: "/ratgeber/konferenztechnik-raumgroesse",
    routeType: "ratgeber",
    title: "Konferenztechnik nach Raumgröße | SLT Technology Group",
    description:
      "Vom Huddle Space bis zum Boardroom: Welche AV-Ausstattung für welchen Raumtyp sinnvoll ist – mit konkreten Empfehlungen für Displays, Audio und Kameras.",
    h1: "Welche Konferenztechnik für welche Raumgröße?",
    intro: [
      "Vom Huddle Space bis zum Boardroom: praxisorientierte Empfehlungen für Displays, Audio und Kamerasysteme.",
    ],
    canonical: "/ratgeber/konferenztechnik-raumgroesse",
    ogType: "article",
    changefreq: "monthly",
    priority: 0.7,
    lastmod: "2026-03-14",
    breadcrumbs: [
      { name: "Ratgeber", path: "/ratgeber" },
      { name: "Konferenztechnik nach Raumgröße", path: "/ratgeber/konferenztechnik-raumgroesse" },
    ],
    articleSlug: "konferenztechnik-raumgroesse",
    articleDate: "2026-03-14",
    articleCategory: "Planung",
  },
  {
    path: "/ratgeber/teams-rooms-vs-zoom-rooms",
    routeType: "ratgeber",
    title: "Teams Rooms vs. Zoom Rooms | SLT Technology Group",
    description:
      "Microsoft Teams Rooms vs. Zoom Rooms: Funktionen, Lizenzkosten und Ökosysteme im Vergleich – eine neutrale Entscheidungshilfe für Ihr Unternehmen.",
    h1: "Microsoft Teams Rooms vs. Zoom Rooms",
    intro: [
      "Neutrale Entscheidungshilfe: Funktionen, Lizenzkosten und Ökosystem-Aspekte beider Plattformen im direkten Vergleich.",
    ],
    canonical: "/ratgeber/teams-rooms-vs-zoom-rooms",
    ogType: "article",
    changefreq: "monthly",
    priority: 0.7,
    lastmod: "2026-03-14",
    breadcrumbs: [
      { name: "Ratgeber", path: "/ratgeber" },
      { name: "Teams Rooms vs. Zoom Rooms", path: "/ratgeber/teams-rooms-vs-zoom-rooms" },
    ],
    articleSlug: "teams-rooms-vs-zoom-rooms",
    articleDate: "2026-03-14",
    articleCategory: "Plattformen",
  },
  {
    path: "/ratgeber/konferenzraum-kosten",
    routeType: "ratgeber",
    title: "Konferenzraum-Kosten im Überblick | SLT Technology Group",
    description:
      "Realistische Kostenrahmen für verschiedene Raumgrößen und Ausstattungsstufen – von der Basisausstattung bis zum Boardroom.",
    h1: "Was kostet ein Konferenzraum?",
    intro: [
      "Realistische Kostenrahmen für Huddle Space, Standard-Meetingraum und Boardroom – inklusive laufender Service-Posten.",
    ],
    canonical: "/ratgeber/konferenzraum-kosten",
    ogType: "article",
    changefreq: "monthly",
    priority: 0.7,
    lastmod: "2026-03-14",
    breadcrumbs: [
      { name: "Ratgeber", path: "/ratgeber" },
      { name: "Konferenzraum-Kosten", path: "/ratgeber/konferenzraum-kosten" },
    ],
    articleSlug: "konferenzraum-kosten",
    articleDate: "2026-03-14",
    articleCategory: "Budget",
  },
];

// ───────────────────────────────────────────────────────────
// 4) NEWS_ROUTES
// ───────────────────────────────────────────────────────────
export const NEWS_ROUTES: SeoRoute[] = [
  {
    path: `/news/${outdoorLedArticle.slug}`,
    routeType: "news",
    title: "Outdoor-LED-Wartung & Servicekonzept | SLT Technology Group",
    description: outdoorLedArticle.description,
    h1: outdoorLedArticle.title,
    intro: [outdoorLedArticle.description],
    canonical: `/news/${outdoorLedArticle.slug}`,
    ogType: "article",
    ogImage: outdoorLedArticle.image,
    articleImage: outdoorLedArticle.image,
    articleSlug: outdoorLedArticle.slug,
    articleDate: outdoorLedArticle.date,
    lastmod: outdoorLedArticle.date,
    articleCategory: outdoorLedArticle.category,
    changefreq: "monthly",
    priority: 0.8,
    breadcrumbs: [{ name: "News & Wissen", path: "/news" }, { name: "Outdoor-LED-Wartung", path: `/news/${outdoorLedArticle.slug}` }],
  },
  {
    path: "/news/ise-2026-barcelona",
    routeType: "news",
    title: "ISE 2026 Barcelona: AV-Neuheiten | SLT Technology Group",
    description:
      "Highlights und Innovationen von der ISE 2026 in Barcelona – der weltweit größten Fachmesse für professionelle AV-Technik und Integration.",
    h1: "Neues aus der AV-Welt von der ISE 2026 in Barcelona",
    intro: [
      "Die ISE 2026 in Barcelona präsentiert die neuesten Innovationen in der AV-Branche – wir berichten über Trends, Produktneuheiten und Highlights.",
    ],
    canonical: "/news/ise-2026-barcelona",
    ogImage: "/assets/news/ise-2026-barcelona.webp",
    ogType: "article",
    changefreq: "monthly",
    priority: 0.7,
    lastmod: "2026-02-05",
    breadcrumbs: [
      { name: "News", path: "/news" },
      { name: "ISE 2026 Barcelona", path: "/news/ise-2026-barcelona" },
    ],
    articleSlug: "ise-2026-barcelona",
    articleDate: "2026-02-03",
    articleCategory: "Messe",
    articleImage: "/assets/news/ise-2026-barcelona.webp",
  },
  {
    path: "/news/huddly-speaker-mode-ki-kamera",
    routeType: "news",
    title: "Huddly Speaker Mode: KI-Kameras | SLT Technology Group",
    description:
      "Mit Huddly Speaker Mode bleibt der aktive Sprecher immer im Bild. Wie die KI-gestützte Kamera-Lösung in modernen Konferenzräumen funktioniert.",
    h1: "Huddly Speaker Mode: KI-Kameras, die den Sprecher im Blick behalten",
    intro: [
      "Die KI erkennt automatisch den aktiven Sprecher und passt das Bild dynamisch an – für natürliche Hybrid-Meetings.",
    ],
    canonical: "/news/huddly-speaker-mode-ki-kamera",
    ogType: "article",
    changefreq: "monthly",
    priority: 0.7,
    lastmod: "2026-01-26",
    breadcrumbs: [
      { name: "News", path: "/news" },
      { name: "Huddly Speaker Mode", path: "/news/huddly-speaker-mode-ki-kamera" },
    ],
    articleSlug: "huddly-speaker-mode-ki-kamera",
    articleDate: "2026-01-26",
    articleCategory: "Produktnews",
  },
  {
    path: "/news/hochwertige-technik-trotzdem-chaos",
    routeType: "news",
    title: "Konferenzraum-Chaos trotz Top-Technik | SLT TG",
    description:
      "Viele Konferenzräume sind erstklassig ausgestattet – warum fühlt sich der Meeting-Start trotzdem oft an wie eine technische Herausforderung?",
    h1: "Hochwertige Technik – trotzdem Chaos im Konferenzraum?",
    intro: [
      "Warum gute Hardware allein nicht reicht – und worauf es bei Bedienkonzept und Integration wirklich ankommt.",
    ],
    canonical: "/news/hochwertige-technik-trotzdem-chaos",
    ogImage: "/assets/news/konferenzraum-chaos.jpg",
    ogType: "article",
    changefreq: "monthly",
    priority: 0.7,
    lastmod: "2026-01-28",
    breadcrumbs: [
      { name: "News", path: "/news" },
      { name: "Konferenzraum-Chaos", path: "/news/hochwertige-technik-trotzdem-chaos" },
    ],
    articleSlug: "hochwertige-technik-trotzdem-chaos",
    articleDate: "2026-01-28",
    articleCategory: "Praxistipp",
    articleImage: "/assets/news/konferenzraum-chaos.jpg",
  },
  {
    path: "/news/man-hoert-nichts-schon-wieder",
    routeType: "news",
    title: "Man hört nichts – schon wieder | SLT Technology Group",
    description:
      "Audio-Probleme gehören zu den häufigsten Störfaktoren in Konferenzräumen. Was wirklich hilft – und woran es in den meisten Fällen liegt.",
    h1: "Man hört nichts – schon wieder",
    intro: [
      "Ein Meeting startet, alle sind da – und trotzdem geht es nicht los. Warum Audio so oft das Sorgenkind ist.",
    ],
    canonical: "/news/man-hoert-nichts-schon-wieder",
    ogImage: "/assets/news/audio-probleme.jpg",
    ogType: "article",
    changefreq: "monthly",
    priority: 0.7,
    lastmod: "2026-01-25",
    breadcrumbs: [
      { name: "News", path: "/news" },
      { name: "Audio-Probleme", path: "/news/man-hoert-nichts-schon-wieder" },
    ],
    articleSlug: "man-hoert-nichts-schon-wieder",
    articleDate: "2026-01-25",
    articleCategory: "Praxistipp",
    articleImage: "/assets/news/audio-probleme.jpg",
  },
];

// ───────────────────────────────────────────────────────────
// 5) PROJECT_ROUTES (Übersicht + Detailseiten)
// ───────────────────────────────────────────────────────────
import { PROJECTS } from "./projects";

/** Kurze, eindeutige SEO-Titel pro Referenz (max. 60 Zeichen inkl. Suffix). */
const PROJECT_SEO_TITLES: Record<string, string> = {
  "bank-verlag-mobile-videokonferenzstele-koeln": "Bank-Verlag: mobile Videokonferenzstele | SLT TG",
  "knauber-outdoor-led-wartung-bonn": "Knauber: Outdoor-LED-Wartung Bonn | SLT Technology Group",
  "aluminium-norf": "Aluminium Norf: Boardroom & Schulungsraum | SLT TG",
  "pfeifer-langen": "Pfeifer & Langen: 20+ Konferenzräume | SLT Technology Group",
  "gea-farm-technologies": "GEA Farm Technologies: Management Room | SLT TG",
  "tourismus-info-bensersiel": "Tourismus Info Bensersiel: Digital Signage | SLT TG",
  sonoco: "Sonoco: WLAN-Infrastruktur Multi-Site | SLT Technology Group",
};

export const PROJECT_ROUTES: SeoRoute[] = PROJECTS.map((project) => ({
  path: `/projekte/${project.slug}`,
  routeType: "project" as RouteType,
  title: PROJECT_SEO_TITLES[project.slug] ?? `${project.name} | SLT TG`,
  description: project.shortDescription,
  h1: project.name,
  intro: [project.shortDescription],
  canonical: `/projekte/${project.slug}`,
  ogImage: project.heroImage,
  ogType: "article",
  changefreq: "monthly",
  priority: 0.8,
  lastmod: project.dateModified,
  breadcrumbs: [
    { name: "Projekte", path: "/projekte" },
    { name: project.client, path: `/projekte/${project.slug}` },
  ],
}));

// ───────────────────────────────────────────────────────────
// 6) LEGAL_ROUTES (aus Sitemap raus, aber für Crawler erreichbar)
// ───────────────────────────────────────────────────────────
export const LEGAL_ROUTES: SeoRoute[] = [
  {
    path: "/impressum",
    routeType: "legal",
    title: "Impressum | SLT Technology Group",
    description: "Impressum der SLT Technology Group GmbH & Co. KG: Unternehmensangaben, gesetzliche Vertretung, Registereintrag und Kontaktinformationen.",
    h1: "Impressum",
    intro: [],
    canonical: "/impressum",
    noindex: true,
    breadcrumbs: [{ name: "Impressum", path: "/impressum" }],
  },
  {
    path: "/datenschutz",
    routeType: "legal",
    title: "Datenschutzerklärung | SLT Technology Group",
    description: "Datenschutzerklärung der SLT Technology Group: Informationen zur Verarbeitung personenbezogener Daten auf dieser Website gemäß DSGVO.",
    h1: "Datenschutzerklärung",
    intro: [],
    canonical: "/datenschutz",
    noindex: true,
    breadcrumbs: [{ name: "Datenschutz", path: "/datenschutz" }],
  },
  {
    path: "/agb",
    routeType: "legal",
    title: "AGB | SLT Technology Group",
    description: "Allgemeine Geschäftsbedingungen der SLT Technology Group GmbH & Co. KG für Leistungen in Planung, Installation und Service.",
    h1: "Allgemeine Geschäftsbedingungen",
    intro: [],
    canonical: "/agb",
    noindex: true,
    breadcrumbs: [{ name: "AGB", path: "/agb" }],
  },
];

// ───────────────────────────────────────────────────────────
// 7) JOB_ROUTES (/karriere/{slug}) – Google for Jobs
// ───────────────────────────────────────────────────────────
import { JOBS } from "./jobs";

export const JOB_ROUTES: SeoRoute[] = JOBS.map((job) => ({
  path: `/karriere/${job.slug}`,
  routeType: "job" as RouteType,
  title: job.seoTitle,
  description: job.seoDescription,
  h1: job.title,
  intro: [
    job.description,
    `${job.locationLabel} · ${job.employmentTypeLabel} · ${job.startLabel}`,
  ],
  canonical: `/karriere/${job.slug}`,
  ogType: "article",
  changefreq: "weekly",
  priority: 0.7,
  lastmod: job.dateModified ?? job.datePosted,
  breadcrumbs: [
    { name: "Karriere", path: "/karriere" },
    { name: job.title, path: `/karriere/${job.slug}` },
  ],
}));

// ───────────────────────────────────────────────────────────
// 8) PARTNER_ROUTES (/partner/{slug})
// ───────────────────────────────────────────────────────────
/** Einheitliche Partner-Titel mit Suffix (max. 60 Zeichen). */
const PARTNER_SEO_TITLES: Record<string, string> = {
  crestron: "Crestron Integrator NRW | SLT Technology Group",
  "q-sys": "Q-SYS Integrator NRW | SLT Technology Group",
  sennheiser: "Sennheiser Partner NRW | SLT Technology Group",
  shure: "Shure Partner NRW | SLT Technology Group",
  huddly: "Huddly Partner NRW | SLT Technology Group",
  barco: "Barco ClickShare Partner | SLT Technology Group",
  yealink: "Yealink A40, A50 & MeetingBoard | SLT Technology Group",
  cisco: "Cisco Netzwerk-Lösungen | SLT Technology Group",
};

export const PARTNER_ROUTES: SeoRoute[] = partners.map((partner) => ({
  path: `/partner/${partner.slug}`,
  routeType: "partner" as RouteType,
  title: PARTNER_SEO_TITLES[partner.slug] ?? `${partner.name} Partner | SLT Technology Group`,
  description: partner.description,
  h1: partner.headline,
  intro: [partner.longDescription],
  canonical: `/partner/${partner.slug}`,
  ogImage: partner.ogImage || "/og-image.png",
  changefreq: "monthly",
  priority: 0.85,
  breadcrumbs: [
    { name: "Partner", path: "/technologien" },
    { name: partner.name, path: `/partner/${partner.slug}` },
  ],
}));

// ───────────────────────────────────────────────────────────
// ALL_ROUTES
// ───────────────────────────────────────────────────────────
// ───────────────────────────────────────────────────────────
// Ratgeber-Fachbeiträge (aus src/data/ratgeberPosts.ts)
// ───────────────────────────────────────────────────────────
export const RATGEBER_POST_ROUTES: SeoRoute[] = ratgeberPosts.map<SeoRoute>((post) => ({
  path: `/ratgeber/${post.slug}`,
  routeType: "ratgeber" as const,
  title: post.metaTitle,
  description: post.description,
  h1: post.h1,
  intro: [post.excerpt],
  canonical: `/ratgeber/${post.slug}`,
  ogImage: post.ogImage,
  ogType: "article" as const,
  changefreq: "monthly",
  priority: 0.8,
  lastmod: post.date,
  breadcrumbs: [
    { name: "Ratgeber", path: "/ratgeber" },
    { name: post.title, path: `/ratgeber/${post.slug}` },
  ],
  articleSlug: post.slug,
  articleDate: post.date,
  articleCategory: post.category,
  articleImage: post.ogImage,
}));



// ───────────────────────────────────────────────────────────
// Lösungs-Detailseiten (/loesungen/{slug})
// ───────────────────────────────────────────────────────────
export const SOLUTION_ROUTES: SeoRoute[] = solutionPages.map((p) => ({
  path: `/loesungen/${p.slug}`,
  routeType: "solution" as const,
  title: p.title,
  description: p.description,
  h1: p.h1,
  intro: [p.heroLead],
  canonical: `/loesungen/${p.slug}`,
  ogImage: p.image,
  changefreq: "monthly",
  priority: 0.8,
  breadcrumbs: [
    { name: "Lösungen", path: "/loesungen" },
    { name: p.navLabel, path: `/loesungen/${p.slug}` },
  ],
  solutionSlug: p.slug,
}));


export const RATGEBER_ROUTES: SeoRoute[] = [
  ...LEGACY_RATGEBER_ROUTES.filter(route => !ratgeberPosts.some(post => route.articleSlug === post.slug)),
  ...RATGEBER_POST_ROUTES,
].map(route => {
  const guide = guides.find(item => item.slug === route.articleSlug);
  return { ...route, ogImage: route.ogImage ?? guide?.image, articleImage: route.articleImage ?? guide?.image };
});

for (const route of NEWS_ROUTES) {
  const article = newsArticles.find(item => item.slug === route.articleSlug);
  if (article) {
    route.articleDate = article.date;
    route.ogImage = article.image ?? route.ogImage;
    route.articleImage = article.image ?? route.articleImage;
  }
}

export const ALL_ROUTES: SeoRoute[] = [
  ...MAIN_ROUTES,
  ...SOLUTION_ROUTES,
  ...LOCALSEO_ROUTES,
  ...RATGEBER_ROUTES,
  ...NEWS_ROUTES,
  ...PROJECT_ROUTES,
  ...JOB_ROUTES,
  ...LEGAL_ROUTES,
  ...PARTNER_ROUTES,
 ];

export { isNoindex };

