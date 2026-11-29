import { budgetTotal, buildBom, deviceChains, OPEN_CHECKS, summarizePlan } from "./planner-engine";
import { formatEuro } from "./planner-export";
import type { PlannerVariant, RoomPlan } from "./planner-types";

type Props = {
  plan: RoomPlan;
  variants: PlannerVariant[];
  readOnly: boolean;
  onAddVariant: () => void;
  onLoadVariant: (variant: PlannerVariant) => void;
};

export function BomAndVariants({ plan, variants, readOnly, onAddVariant, onLoadVariant }: Props) {
  const bom = buildBom(plan);
  const [low, high] = budgetTotal(plan);
  return (
    <div className="grid gap-6">
      <section className="rounded-xl border bg-card p-5 shadow-card" aria-labelledby="chains-title">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">Signalfluss</p><h2 id="chains-title" className="text-xl">Geräteketten</h2>
        <div className="mt-4 grid gap-4 lg:grid-cols-2">{deviceChains(plan).map((chain) => <div key={chain.title} className="rounded-lg bg-muted p-4"><h3 className="text-sm">{chain.title}</h3><ol className="mt-3 flex flex-wrap items-center gap-2 text-xs">{chain.chain.map((step, index) => <li key={`${step}-${index}`} className="flex items-center gap-2"><span className="rounded-md bg-background px-2 py-2 font-semibold">{step}</span>{index < chain.chain.length - 1 && <span aria-hidden="true" className="text-accent">→</span>}</li>)}</ol></div>)}</div>
      </section>
      <section className="rounded-xl border bg-card p-5 shadow-card" aria-labelledby="bom-title">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between"><div><p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">Netto · unverbindliche Annahmen</p><h2 id="bom-title" className="text-xl">Stückliste und Budgetrahmen</h2></div><div className="rounded-lg bg-secondary px-4 py-3 text-secondary-foreground"><span className="block text-xs">Summe Planungsannahmen</span><strong className="text-lg">{formatEuro(low)} – {formatEuro(high)}</strong></div></div>
        <p className="mt-3 text-xs leading-relaxed text-muted-foreground">Alle Beträge sind technische Demo- und Planwerte netto, keine aktuellen Herstellerpreise und kein SLT-Angebot. Nullwerte bei offenen Positionen bedeuten „nicht ausgelegt“, nicht kostenlos. Vor einer externen Verwendung ist jede Spanne kaufmännisch freizugeben.</p>
        <div className="mt-4 overflow-x-auto"><table className="w-full min-w-[760px] border-collapse text-left text-xs"><thead><tr className="border-b"><th className="py-2">Position</th><th>Menge</th><th>Netto von</th><th>Netto bis</th><th>Basis / Grenze</th></tr></thead><tbody>{bom.map((line) => <tr key={line.key} className="border-b last:border-0"><th className="py-3 pr-3 font-semibold">{line.label}</th><td>{line.quantity} {line.unit}</td><td>{line.low ? formatEuro(line.low * line.quantity) : "Offen"}</td><td>{line.high ? formatEuro(line.high * line.quantity) : "Offen"}</td><td className="max-w-xs text-muted-foreground">{line.basis}</td></tr>)}</tbody></table></div>
      </section>
      <section className="rounded-xl border bg-card p-5 shadow-card" aria-labelledby="variants-title">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"><div><p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">Bis zu vier Entwürfe</p><h2 id="variants-title" className="text-xl">Variantenvergleich</h2></div><button type="button" disabled={readOnly || variants.length >= 4} onClick={onAddVariant} className="rounded-md bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground disabled:opacity-40">Aktuellen Stand als Variante sichern</button></div>
        {variants.length === 0 ? <p className="mt-4 rounded-lg bg-muted p-4 text-sm text-muted-foreground">{readOnly ? "In der öffentlichen Demo sind keine eigenen Varianten verfügbar." : "Sichern Sie einen Stand, verändern Sie Technik oder Bestuhlung und vergleichen Sie die geometrischen Ergebnisse."}</p> : <div className="mt-4 overflow-x-auto"><table className="w-full min-w-[650px] border-collapse text-left text-xs"><thead><tr className="border-b"><th className="py-2">Variante</th><th>Raum</th><th>Sitze</th><th>Kamerasicht</th><th>Budget netto</th><th>Aktion</th></tr></thead><tbody>{variants.map((variant) => { const summary = summarizePlan(variant.plan); const range = budgetTotal(variant.plan); return <tr key={variant.id} className="border-b last:border-0"><th className="py-3">{variant.name}</th><td>{variant.plan.width.toFixed(1)} × {variant.plan.length.toFixed(1)} m</td><td>{variant.plan.seatCount}</td><td>{summary.cameraCovered}/{summary.total}</td><td>{formatEuro(range[0])} – {formatEuro(range[1])}</td><td><button type="button" onClick={() => onLoadVariant(variant)} className="font-semibold text-primary underline">Laden</button></td></tr>; })}</tbody></table></div>}
      </section>
      <section className="rounded-xl border border-accent/30 bg-accent/5 p-5" aria-labelledby="checks-title"><p className="text-xs font-semibold uppercase tracking-[0.18em] text-accent">Vor Angebot und Umsetzung</p><h2 id="checks-title" className="text-xl">Offene Fach- und Prüfpunkte</h2><ul className="mt-4 grid gap-3 text-sm sm:grid-cols-2">{OPEN_CHECKS.map((check) => <li key={check} className="flex gap-3"><span aria-hidden="true" className="font-bold text-accent">□</span><span>{check}</span></li>)}</ul></section>
    </div>
  );
}
