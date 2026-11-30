import { Link } from "react-router-dom";
import { ArrowRight, CheckCircle, Monitor, Settings, Wrench } from "lucide-react";
import { Button } from "@/components/ui/button";
import { conferenceRoomSubscription as offer } from "@/data/conferenceRoomSubscription";

const icons = { hardware: Monitor, installation: Wrench, operation: Settings };

export function ConferenceRoomSubscription({ compact = false }: { compact?: boolean }) {
  return (
    <section
      id={compact ? undefined : offer.anchor}
      aria-labelledby={compact ? "abo-home-title" : "abo-service-title"}
      className="scroll-mt-28 border-y border-border bg-muted/40 py-12 lg:py-16"
    >
      <div className="section-container">
        <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(260px,0.45fr)] lg:gap-14 lg:items-center">
          <div className="min-w-0">
            <p className="mb-3 text-sm font-semibold text-primary">Hardware · Installation · Betrieb</p>
            <h2 id={compact ? "abo-home-title" : "abo-service-title"} className="mb-4 text-2xl font-bold text-foreground sm:text-3xl lg:text-4xl">
              {offer.title}
            </h2>
            <p className="max-w-2xl text-base leading-relaxed text-muted-foreground lg:text-lg">
              Ein Raum, ein Full-Service-Paket, ein fest kalkulierbarer monatlicher Preis.
              Mit SLT Technology Group erhalten Sie Konferenztechnik inklusive Installation
              und Betrieb – als Rundum-sorglos-Paket für Ihre Meetings.
            </p>
            {!compact && (
              <p className="mt-4 max-w-2xl text-sm leading-relaxed text-muted-foreground lg:text-base">
                Statt Hardwarebeschaffung, Umsetzung und Betreuung einzeln zu organisieren,
                bündeln Sie die vereinbarte Raumlösung in einem Abo. So wird aus mehreren
                Zuständigkeiten ein klarer Ansprechpartner und aus einzelnen Kostenpositionen
                ein planbares monatliches Budget. Ob Sie einen Raum neu ausstatten oder Ihre
                Konferenztechnik erneuern möchten: Wir stimmen das Paket mit Ihnen auf den
                tatsächlichen Bedarf ab.
              </p>
            )}
          </div>
          <div className="min-w-0">
            <picture>
              <source srcSet={offer.image.webp} type="image/webp" />
              <img
                src={offer.image.src}
                alt={offer.image.alt}
                width={offer.image.width}
                height={offer.image.height}
                loading="lazy"
                decoding="async"
                className="aspect-[16/9] w-full rounded-lg border border-border object-cover shadow-sm"
              />
            </picture>
            <div className="mt-6 border-l-4 border-accent pl-6">
              <p className="text-sm font-medium text-muted-foreground">Full-Service-Pakete ab</p>
              <p className="mt-1 flex flex-wrap items-baseline gap-x-3 gap-y-1 text-primary">
                <span className="text-5xl font-bold">{offer.monthlyPriceFrom} €</span>
                <span className="text-base font-medium">/ Raum / Monat</span>
              </p>
              <p className="mt-2 text-xs font-medium text-muted-foreground">{offer.priceNote}</p>
              <p className="mt-3 max-w-sm text-sm leading-relaxed text-muted-foreground">
                Der konkrete Paketpreis richtet sich nach Ausstattung und vereinbartem Leistungsumfang.
              </p>
              <Button asChild size="lg" className="mt-6 h-auto min-h-11 max-w-full whitespace-normal text-center">
                <Link to={compact ? `/managed-services#${offer.anchor}` : "/projektanfrage"}>
                  {compact ? "Konferenzraum-Abo entdecken" : "Konferenzraum-Abo anfragen"}
                  <ArrowRight className="ml-2 h-4 w-4 shrink-0" />
                </Link>
              </Button>
            </div>
          </div>
        </div>
        {!compact && (
          <>
            <div className="mt-10 grid gap-7 border-t border-border pt-8 md:grid-cols-3">
              {offer.benefits.map((benefit) => {
                const Icon = icons[benefit.id];
                return (
                  <div key={benefit.id} className="min-w-0">
                    <Icon aria-hidden="true" className="mb-3 h-6 w-6 text-primary" />
                    <h3 className="mb-2 text-base font-semibold text-foreground">{benefit.title}</h3>
                    <p className="text-sm leading-relaxed text-muted-foreground">{benefit.text}</p>
                  </div>
                );
              })}
            </div>
            <div className="mt-8 flex items-start gap-3 border-t border-border pt-6">
              <CheckCircle aria-hidden="true" className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
              <p className="max-w-4xl text-sm leading-relaxed text-muted-foreground">
                <span className="font-semibold text-foreground">Transparent vor dem Start: </span>
                Im Angebot halten wir Hardware, Installation, Betriebsleistungen und Laufzeit fest.
                Sie sehen, was Ihr monatliches Paket umfasst und welche Leistungen gegebenenfalls
                zusätzlich vereinbart werden. Für bereits vorhandene Anlagen stehen Ihnen weiterhin
                unsere CARE-Service-Modelle zur Verfügung.
              </p>
            </div>
          </>
        )}
      </div>
    </section>
  );
}