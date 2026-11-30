import { isPrerendering } from "@/lib/prerender";
import { Link } from "react-router-dom";
import { ArrowRight, Move3d, Play } from "lucide-react";
import { Button } from "@/components/ui/button";
import { conferenceRoomSubscription as offer } from "@/data/conferenceRoomSubscription";
import { ROOM_PLANNER_URL } from "@/data/roomPlannerDestination";
import { useCountUp } from "@/hooks/useCountUp";
import { useState, useLayoutEffect, useRef } from "react";

function CountUpStat({ end, suffix, label }: { end: number; suffix: string; label: string }) {
  const { count, ref } = useCountUp({ end, duration: 2000 });
  
  return (
    <div className="text-center sm:text-left" ref={ref}>
      <div className="text-2xl sm:text-3xl lg:text-4xl short:text-3xl font-bold text-hero-foreground/80">
        {count}{suffix}
      </div>
      <div className="text-xs sm:text-sm mt-1 text-hero-foreground/50">
        {label === "Zufriedene Kunden" ? <><span className="hidden sm:inline">Zufriedene </span>Kunden</> : label === "Jahre Erfahrung" ? <>Jahre<span className="hidden sm:inline"> Erfahrung</span></> : label}
      </div>
    </div>
  );
}

const hotspots = [
  {
    id: "display",
    label: "Displays & Visualisierung",
    href: "/digital-signage",
    top: 30,
    left: 35,
  },
  {
    id: "kamera",
    label: "Videokonferenzsysteme",
    href: "/videokonferenzanlage",
    top: 20,
    left: 35,
  },
  {
    id: "steuerung",
    label: "Mediensteuerung",
    href: "/technologien#steuerung",
    top: 65,
    left: 30,
  },
  {
    id: "audio",
    label: "Audiotechnik",
    href: "/technologien#audio",
    top: 45,
    left: 22,
  },
  {
    id: "accesspoint",
    label: "IT-Infrastruktur & Netzwerk",
    href: "/loesungen/it-infrastruktur-netzwerk",
    top: 18,
    left: 46,
  },
];

// Image natural aspect ratio (hero-konferenzraum.jpg)
const IMAGE_ASPECT = 16 / 9;

function HeroHotspots() {
  const containerRef = useRef<HTMLDivElement>(null);
  const [offset, setOffset] = useState<{ scaleX: number; scaleY: number; offsetX: number; offsetY: number } | null>(null);

  useLayoutEffect(() => {
    // Export the same CSS fallback as the first React render, never measured pixels.
    if (isPrerendering()) return;
    const calculate = () => {
      const el = containerRef.current;
      if (!el || !el.clientWidth || !el.clientHeight) return;
      const cw = el.clientWidth;
      const ch = el.clientHeight;
      const containerAspect = cw / ch;

      let renderW: number, renderH: number, ox: number, oy: number;
      if (containerAspect > IMAGE_ASPECT) {
        renderW = cw;
        renderH = cw / IMAGE_ASPECT;
        ox = 0;
        oy = (ch - renderH) / 2;
      } else {
        renderH = ch;
        renderW = ch * IMAGE_ASPECT;
        ox = (cw - renderW) / 2;
        oy = 0;
      }
      setOffset({ scaleX: renderW / 100, scaleY: renderH / 100, offsetX: ox, offsetY: oy });
    };

    calculate();
    const observer = new ResizeObserver(calculate);
    if (containerRef.current) observer.observe(containerRef.current);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={containerRef} className="absolute inset-0 z-30 pointer-events-none">
      {hotspots.map((spot) => (
        <Link
          key={spot.id}
          to={spot.href}
          className="group absolute"
          style={{
            top: offset ? offset.offsetY + spot.top * offset.scaleY : `${spot.top}%`,
            left: offset ? offset.offsetX + spot.left * offset.scaleX : `${spot.left}%`,
            pointerEvents: "auto",
          }}
          title={spot.label}
          aria-label={spot.label}
        >
          <span className="absolute -inset-2 rounded-full bg-accent/15 animate-[pulse_3s_ease-in-out_infinite]" />
          <span className="relative block w-2.5 h-2.5 rounded-full bg-accent border border-accent/80 shadow-[0_0_8px_hsl(var(--accent)/0.5)] transition-transform group-hover:scale-150" />
          <span className="absolute left-5 top-1/2 -translate-y-1/2 whitespace-nowrap bg-background/95 backdrop-blur-sm text-foreground text-xs font-medium px-3 py-1.5 rounded-md shadow-lg opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none border border-border">
            {spot.label}
          </span>
        </Link>
      ))}
    </div>
  );
}

// Both hero buttons share one size so the pair reads as an equal-weight choice.
const HERO_BUTTON_SIZE =
  "w-full sm:w-80 text-sm sm:text-base sm:h-12 sm:px-8 sm:justify-center short:h-11";

export function HeroSection() {
  return (
    <section data-home-hero className="relative -mt-20 lg:-mt-24 sm:flex sm:items-center sm:min-h-[100svh] overflow-hidden">
      <div className="absolute inset-0 bg-gradient-to-br from-primary/10 via-background to-accent/5 sm:bg-hero">
        <picture className="hidden sm:block w-full h-full">
          <source srcSet="/assets/hero-konferenzraum.webp" type="image/webp" />
          <img src="/assets/hero-konferenzraum-opt.jpg"
            alt="Moderner Konferenzraum mit professioneller AV-Technik von SLT Technology Group"
            className="w-full h-full object-cover object-center" fetchPriority="high" loading="eager" decoding="sync" />
        </picture>
        <div className="hidden sm:block absolute inset-0 bg-gradient-to-r from-hero/90 via-hero/70 to-hero/30 lg:bg-gradient-to-l lg:from-hero/90 lg:via-hero/60 lg:to-transparent" />
      </div>
      <div className="hidden lg:block absolute inset-0"><HeroHotspots /></div>
      <div className="relative z-20 flex flex-col gap-6 px-5 pt-24 pb-8 sm:gap-0 sm:w-full sm:max-w-7xl sm:mx-auto sm:px-6 sm:pt-32 sm:pb-16 lg:max-w-none lg:mx-0 lg:items-end lg:pr-16 xl:pr-24 lg:pt-28 lg:pb-12 short:pt-24 short:pb-6 tiny:pt-[5.5rem] tiny:pb-4">
        <div className="shrink-0 flex flex-col gap-4 sm:block sm:max-w-md lg:max-w-lg lg:w-full">
          <div className="self-start inline-flex items-center gap-2 px-3 py-1.5 lg:px-4 lg:py-2 rounded-full bg-accent/10 border border-accent/20 text-accent text-xs lg:text-sm font-medium sm:w-fit sm:bg-accent/15 sm:border-accent/25 sm:mb-6 lg:mb-8 short:mb-4 tiny:mb-3 animate-fade-in">
            <span className="w-1.5 h-1.5 lg:w-2 lg:h-2 rounded-full bg-accent animate-[pulse_3s_ease-in-out_infinite]" />
            <span><span className="hidden sm:inline">Installation &amp; Integration von </span>AV- &amp; IT-Lösungen</span>
          </div>
          <h1 className="text-3xl sm:text-4xl xl:text-5xl short:text-3xl short:xl:text-4xl font-bold tracking-normal leading-tight text-foreground sm:text-hero-foreground sm:mb-4 short:mb-2">
            Medientechnik für Konferenzräume und hybride Zusammenarbeit
          </h1>
          <p className="text-sm font-medium text-primary sm:text-accent sm:mb-4 short:mb-3 tiny:hidden">your digital future.</p>
          <p className="text-base text-muted-foreground sm:text-hero-foreground/80 lg:text-lg leading-relaxed sm:mb-8 lg:mb-6 sm:max-w-sm lg:max-w-xl short:text-base short:mb-4 tiny:hidden">
            Für IT, Einkauf und Projektverantwortliche: Wir planen und integrieren AV-Technik für Ihre Konferenzräume – abgestimmt auf Plattformen, vorhandene Infrastruktur und den laufenden Betrieb. Von Krefeld und Bonn aus begleiten wir Ihr Projekt.
          </p>
          <div className="flex flex-wrap gap-3 sm:mb-10 lg:mb-0 lg:gap-4 short:mb-0 short:gap-2 animate-fade-in-up">
            <Button asChild className={`${HERO_BUTTON_SIZE} bg-primary text-primary-foreground border border-hero-foreground/25 hover:bg-primary/90 hover:text-primary-foreground`}>
              <a href={ROOM_PLANNER_URL} target="_blank" rel="noopener noreferrer"><Move3d className="mr-1.5 h-4 w-4 sm:mr-2 sm:h-5 sm:w-5" aria-hidden="true" />Konferenzraum planen<span aria-hidden="true"> ↗</span></a>
            </Button>
            <Button asChild className={`${HERO_BUTTON_SIZE} bg-accent/15 border border-accent/40 text-accent hover:bg-accent/25 hover:text-accent`}>
              <Link to="/projekte"><Play className="hidden sm:block mr-2 h-5 w-5" />Referenzen<span className="hidden lg:inline">&nbsp;ansehen</span><ArrowRight className="sm:hidden ml-1.5 h-4 w-4" /></Link>
            </Button>
          </div>
          <div className="sm:-mt-6 sm:mb-10 lg:mb-0 lg:mt-5 short:mt-4 short:mb-0 border-l-2 border-accent pl-3 text-sm text-muted-foreground sm:text-hero-foreground/80">
            <Link to={`/managed-services#${offer.anchor}`} className="inline-flex items-center gap-2 font-semibold text-accent underline underline-offset-4 hover:text-accent/80">
              Neu: Konferenzräume im Abo<ArrowRight aria-hidden="true" className="h-4 w-4 shrink-0" />
            </Link>
            <p className="mt-1 tiny:hidden">All-in-One: Vollausstattung, Installation &amp; Betrieb.</p>
            <p className="mt-1 font-semibold text-foreground sm:text-hero-foreground">Zum Festpreis ab {offer.monthlyPriceFrom} € pro Raum / Monat.</p>
            <p className="mt-1 text-xs">Netto zzgl. gesetzlicher Umsatzsteuer.</p>
          </div>
        </div>
        <div className="grid grid-cols-3 gap-3 rounded-xl bg-primary/90 p-4 shrink-0 sm:bg-transparent sm:rounded-none sm:p-0 sm:gap-6 sm:pt-6 sm:border-t sm:border-white/20 sm:max-w-md lg:max-w-lg lg:w-full lg:gap-8 lg:pt-5 lg:mt-6 short:mt-4 short:pt-4 animate-fade-in-up">
          <CountUpStat end={305} suffix="+" label="Projekte" />
          <CountUpStat end={228} suffix="+" label="Zufriedene Kunden" />
          <CountUpStat end={10} suffix="+" label="Jahre Erfahrung" />
        </div>
      </div>
      <div className="hidden lg:block short:hidden absolute bottom-8 left-1/2 -translate-x-1/2 animate-bounce z-20">
        <div className="w-6 h-10 rounded-full border-2 border-white/30 flex items-start justify-center p-2"><div className="w-1 h-2 rounded-full bg-accent" /></div>
      </div>
    </section>
  );
}
