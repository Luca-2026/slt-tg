import { Link } from "react-router-dom";
import { Mail, MapPin, Phone, Linkedin, Instagram, Facebook } from "lucide-react";
import sltLogo from "@/assets/slt-logo.png";
import { ROOM_PLANNER_URL } from "@/data/roomPlannerDestination";

const footerLinks = {
  leistungen: [
    { name: "Lösungen im Überblick", href: "/loesungen" },
    { name: "Konferenzraumplaner", href: ROOM_PLANNER_URL },
    { name: "Managed Services & Wartung", href: "/managed-services" },
    { name: "Technologien", href: "/technologien" },
    { name: "Finanzierung", href: "/finanzierung" },
  ],
  loesungen: [
    { name: "Konferenzraum-Ausstattung", href: "/konferenzraum-ausstattung" },
    { name: "Videokonferenzanlage", href: "/videokonferenzanlage" },
    { name: "Digital Signage", href: "/digital-signage" },
    { name: "Auditorien", href: "/loesungen#auditorium-detail" },
    { name: "Alle Lösungen", href: "/loesungen" },
  ],
  hersteller: [
    { name: "Crestron", href: "/partner/crestron" },
    { name: "Q-SYS", href: "/partner/q-sys" },
    { name: "Sennheiser", href: "/partner/sennheiser" },
    { name: "Shure", href: "/partner/shure" },
    { name: "Huddly", href: "/partner/huddly" },
    { name: "Barco", href: "/partner/barco" },
    { name: "Yealink", href: "/partner/yealink" },
    { name: "Cisco", href: "/partner/cisco" },
  ],
  unternehmen: [
    { name: "Projekte", href: "/projekte" },
    { name: "News & Wissen", href: "/news" },
    { name: "Karriere", href: "/karriere" },
    { name: "Über uns", href: "/ueber-uns" },
    { name: "Kontakt", href: "/kontakt" },
  ],
  regionen: [
    { name: "Medientechnik Krefeld", href: "/medientechnik/krefeld" },
    { name: "Medientechnik Düsseldorf", href: "/medientechnik/duesseldorf" },
    { name: "Medientechnik Köln", href: "/medientechnik/koeln" },
    { name: "Medientechnik Bonn", href: "/medientechnik/bonn" },
    { name: "Konferenztechnik NRW", href: "/konferenztechnik/nrw" },
    { name: "Videokonferenz Düsseldorf", href: "/videokonferenz/duesseldorf" },
    { name: "Videokonferenz Köln", href: "/videokonferenz/koeln" },
    { name: "IT-Netzwerk Krefeld", href: "/it-netzwerk/krefeld" },
    { name: "Digital Signage Bonn", href: "/digital-signage/bonn" },
  ],
};

export function Footer() {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="bg-primary text-primary-foreground">
      <div className="section-container py-6 lg:py-8">
        {/* Main row: Logo + Links + Standorte — all compact */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 md:items-start mb-5">
          {/* Logo + Contact */}
          <div className="md:col-span-3 flex flex-col gap-3">
            <Link to="/" className="block -mt-10 lg:-mt-12">
              <img src={sltLogo} alt="SLT Technology Group" className="block h-36 lg:h-44 w-auto brightness-0 invert" />
            </Link>
            <div className="flex flex-col gap-1 text-[11px] text-primary-foreground/75">
              <a href="tel:+4921514179902" className="flex items-center gap-1.5 hover:text-accent transition-colors">
                <Phone className="h-3 w-3 flex-shrink-0" /> +49 (0) 2151 - 417 99 02
              </a>
              <a href="mailto:info@slt-tg.de" className="flex items-center gap-1.5 hover:text-accent transition-colors">
                <Mail className="h-3 w-3 flex-shrink-0" /> info@slt-tg.de
              </a>
            </div>
          </div>

          {/* Link columns */}
          <div className="md:col-span-5 grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div>
              <h3 className="text-[10px] font-semibold uppercase tracking-wider mb-1.5 text-primary-foreground/90">Leistungen</h3>
              <ul className="space-y-0.5">
                {footerLinks.leistungen.map((l) => (
                  <li key={l.name}><Link to={l.href} target={l.href.startsWith("https://") ? "_blank" : undefined} rel={l.href.startsWith("https://") ? "noopener noreferrer" : undefined} className="text-[11px] text-primary-foreground/75 hover:text-accent transition-colors leading-tight">{l.name}{l.href.startsWith("https://") ? " ↗" : ""}</Link></li>
                ))}
              </ul>
            </div>
            <div>
              <h3 className="text-[10px] font-semibold uppercase tracking-wider mb-1.5 text-primary-foreground/90">Lösungen</h3>
              <ul className="space-y-0.5">
                {footerLinks.loesungen.map((l) => (
                  <li key={l.name}><Link to={l.href} className="text-[11px] text-primary-foreground/75 hover:text-accent transition-colors leading-tight">{l.name}</Link></li>
                ))}
              </ul>
            </div>
            <div>
              <h3 className="text-[10px] font-semibold uppercase tracking-wider mb-1.5 text-primary-foreground/90">Hersteller</h3>
              <ul className="space-y-0.5">
                {footerLinks.hersteller.map((l) => (
                  <li key={l.name}><Link to={l.href} className="text-[11px] text-primary-foreground/75 hover:text-accent transition-colors leading-tight">{l.name}</Link></li>
                ))}
              </ul>
            </div>
            <div>
              <h3 className="text-[10px] font-semibold uppercase tracking-wider mb-1.5 text-primary-foreground/90">Unternehmen</h3>
              <ul className="space-y-0.5">
                {footerLinks.unternehmen.map((l) => (
                  <li key={l.name}><Link to={l.href} className="text-[11px] text-primary-foreground/75 hover:text-accent transition-colors leading-tight">{l.name}</Link></li>
                ))}
              </ul>
            </div>
          </div>

          {/* Standorte */}
          <div className="md:col-span-4">
            <h3 className="text-[10px] font-semibold uppercase tracking-wider mb-1.5 text-primary-foreground/90">Standorte & Regionen</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-2 mb-3">
              <div className="flex items-start gap-1.5">
                <MapPin className="h-3 w-3 text-accent flex-shrink-0 mt-0.5" />
                <div className="text-[11px] text-primary-foreground/75 leading-tight">
                  <span className="font-medium text-primary-foreground/75">Krefeld</span><br />
                  Anrather Str. 291, 47807
                </div>
              </div>
              <div className="flex items-start gap-1.5">
                <MapPin className="h-3 w-3 text-accent flex-shrink-0 mt-0.5" />
                <div className="text-[11px] text-primary-foreground/75 leading-tight">
                  <span className="font-medium text-primary-foreground/75">Bonn</span><br />
                  Drachenburgstr. 8, 53179
                </div>
              </div>
            </div>
            <ul className="flex flex-wrap gap-x-3 gap-y-0.5">
              {footerLinks.regionen.map((l) => (
                <li key={l.name}><Link to={l.href} className="text-[10px] text-primary-foreground/65 hover:text-accent transition-colors">{l.name}</Link></li>
              ))}
            </ul>
          </div>
        </div>

        {/* Bottom bar */}
        <div className="pt-3 border-t border-primary-foreground/10 flex flex-col sm:flex-row sm:justify-between gap-2">
          <p className="text-[10px] text-primary-foreground/60">
            © {currentYear} SLT Technology Group GmbH & Co. KG
          </p>
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-3">
              <a href="https://www.linkedin.com/company/slt-tg/" target="_blank" rel="noopener noreferrer" aria-label="SLT Technology Group auf LinkedIn" className="text-primary-foreground/60 hover:text-accent transition-colors">
                <Linkedin className="h-3.5 w-3.5" />
              </a>
              <a href="https://www.instagram.com/slttechnologygroup/" target="_blank" rel="noopener noreferrer" aria-label="SLT Technology Group auf Instagram" className="text-primary-foreground/60 hover:text-accent transition-colors">
                <Instagram className="h-3.5 w-3.5" />
              </a>
              <a href="https://www.facebook.com/slt.tg/" target="_blank" rel="noopener noreferrer" aria-label="SLT Technology Group auf Facebook" className="text-primary-foreground/60 hover:text-accent transition-colors">
                <Facebook className="h-3.5 w-3.5" />
              </a>
            </div>
            <span className="text-primary-foreground/15">|</span>
            <Link to="/impressum" className="text-[10px] text-primary-foreground/60 hover:text-accent transition-colors">Impressum</Link>
            <Link to="/datenschutz" className="text-[10px] text-primary-foreground/60 hover:text-accent transition-colors">Datenschutz</Link>
            <Link to="/agb" className="text-[10px] text-primary-foreground/60 hover:text-accent transition-colors">AGB</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
