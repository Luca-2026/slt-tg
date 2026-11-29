import { Cable } from "lucide-react";
import { cablingRequirements } from "./cabling-requirements";
import type { RoomPlan } from "./planner-types";
export function CablingRequirements({plan,report=false}:{plan:RoomPlan;report?:boolean}) {
  return <section className={report?"mt-6":"border-t py-6"} aria-label="Verkabelungsanforderungen"><h2 className="flex items-center gap-2 text-lg"><Cable className="h-5 w-5 text-primary"/>Verkabelungsanforderungen</h2><dl className="mt-4 grid gap-4">{cablingRequirements(plan).map(r=><div key={r.id} className="break-inside-avoid border-l-2 border-primary/25 pl-4"><dt className="text-sm font-semibold">{r.location}</dt><dd className="mt-1 text-sm">{r.connections}<p className="mt-1 text-xs leading-relaxed text-muted-foreground">{r.check}</p></dd></div>)}</dl></section>;
}
