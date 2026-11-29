import { Link } from "react-router-dom";
import { regionalNavigation } from "@/data/regionalNavigation";

export function RegionalNavigation({ path }: { path: string }) {
  const { heading, links } = regionalNavigation(path);
  if (!links.length) return null;
  return (
    <section className="py-10 border-t border-border" data-regional-navigation>
      <div className="section-container">
        <h2 className="text-xl font-semibold text-foreground mb-5">{heading}</h2>
        <nav aria-label={heading}>
          <ul className="grid gap-x-8 gap-y-3 sm:grid-cols-2 lg:grid-cols-3">
            {links.map(link => <li key={link.to}><Link to={link.to} className="text-primary underline underline-offset-4 hover:text-foreground">{link.label}</Link></li>)}
          </ul>
        </nav>
      </div>
    </section>
  );
}