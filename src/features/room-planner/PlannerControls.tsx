import { CAMERAS, isFrontSpeaker } from "./device-catalog";
import { clampPoint, microphoneOptions, normalizeForCamera, speakerOptions } from "./planner-engine";
import { resizeRoom, displayPosition, moveDisplay } from "./device-layout";
import type { CameraId, MicrophoneId, RoomPlan, SpeakerId } from "./planner-types";

type Props = { plan: RoomPlan; readOnly: boolean; onChange: (plan: RoomPlan) => void };

export function PlannerControls({ plan, readOnly, onChange }: Props) {
  function updateDimensions(key: "width" | "length" | "height", value: number) {
    onChange(resizeRoom(plan,key,value));
  }

  function updateSpeakers(quantity: number) {
    const speakers = Array.from({ length: quantity }, (_, index) => plan.speakers[index] ?? {
      x: plan.width * ((index % 2) === 0 ? 0.3 : 0.7),
      y: isFrontSpeaker(plan.speakerId) ? 0.3 : plan.length * (0.3 + Math.floor(index / 2) * 0.4),
    });
    onChange({ ...plan, speakers });
  }

  return (
    <section className="planner-controls min-w-0 bg-background p-4" aria-labelledby="parameter-title">
      <div className="mb-4 flex items-center justify-between gap-2 border-b pb-3"><h2 id="parameter-title" className="text-sm font-semibold">Raum und Technik</h2><span className="text-xs text-muted-foreground">{readOnly ? "Demo" : "Bearbeitbar"}</span></div>
      <fieldset disabled={readOnly} className="grid gap-4 disabled:opacity-70">
        <label className="grid gap-2 text-sm font-semibold">Projektbezeichnung<input value={plan.name} maxLength={100} onChange={(event) => onChange({ ...plan, name: event.target.value })} className="rounded-md border bg-background px-3 py-2 font-normal" /></label>
        <div className="grid grid-cols-3 gap-3">
          {([["width", "Breite", 3, 20], ["length", "Länge", 3, 25], ["height", "Höhe", 2.4, 6]] as const).map(([key, label, min, max]) => <label key={key} className="grid gap-2 text-xs font-semibold">{label} / m<span className="flex items-center gap-1 rounded-md border bg-background px-2"><input type="number" aria-label={`${label} in Metern`} min={min} max={max} step="0.1" value={plan[key]} onChange={(event) => updateDimensions(key, Number(event.target.value))} className="w-full bg-transparent py-2" /><span>m</span></span></label>)}
        </div>
        <label className="grid gap-2 text-sm font-semibold">Sitzplätze<span className="flex items-center gap-4"><input aria-label="Anzahl Sitzplätze" type="range" min="2" max="24" value={plan.seatCount} onChange={(event) => onChange({ ...plan, seatCount: Number(event.target.value) })} className="min-w-0 flex-1 accent-accent" /><output className="w-12 rounded-md bg-secondary px-2 py-1 text-center font-bold text-secondary-foreground">{plan.seatCount}</output></span></label>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="grid gap-2 text-sm font-semibold">Tischform<select value={plan.tableShape} onChange={(event) => onChange({ ...plan, tableShape: event.target.value as RoomPlan["tableShape"] })} className="rounded-md border bg-background px-3 py-2 font-normal"><option value="oval">Oval</option><option value="rectangle">Rechteckig</option></select></label>
          <label className="grid gap-2 text-sm font-semibold">Display<select value={plan.displaySize} onChange={(event) => onChange({ ...plan, displaySize: Number(event.target.value) as RoomPlan["displaySize"] })} className="rounded-md border bg-background px-3 py-2 font-normal"><option value="75">75 Zoll</option><option value="86">86 Zoll</option><option value="98">98 Zoll</option></select></label>
        </div>
        <div className="grid grid-cols-2 gap-3">{([['x','Display quer'],['y','Display Tiefe']] as const).map(([key,label])=><label key={key} className="grid gap-2 text-xs font-semibold">{label} / m<input aria-label={`${label} in Metern`} type="number" step="0.1" min="0" max={key==='x'?plan.width:plan.length} value={Number(displayPosition(plan)[key].toFixed(2))} onChange={event=>onChange(moveDisplay(plan,{...displayPosition(plan),[key]:Number(event.target.value)}))} className="rounded-sm border bg-background px-2 py-2"/></label>)}</div>
        <div className="grid gap-3 border-y py-3">{([['touchPanel','Touchpanel am Tisch'],['tableConnection','Tischanschlussfeld']] as const).map(([key,label])=><label key={key} className="flex items-center gap-2 text-sm"><input type="checkbox" className="accent-primary" checked={Boolean(plan[key])} onChange={event=>onChange({...plan,[key]:event.target.checked})}/>{label}</label>)}</div>
        <label className="grid gap-2 text-sm font-semibold">Kamera / Videobar<select value={plan.cameraId} onChange={(event) => onChange(normalizeForCamera(plan, event.target.value as CameraId))} className="rounded-md border bg-background px-3 py-2 font-normal">{CAMERAS.map((camera) => <option key={camera.id} value={camera.id}>{camera.manufacturer} {camera.model} · {camera.horizontalFov}° H / {camera.verticalFov}° V</option>)}</select></label>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="grid gap-2 text-sm font-semibold">Mikrofonierung<select value={plan.microphoneId} onChange={(event) => onChange({ ...plan, microphoneId: event.target.value as MicrophoneId })} className="rounded-md border bg-background px-3 py-2 font-normal">{microphoneOptions(plan).map((option) => <option key={option.id} value={option.id}>{option.label}</option>)}</select></label>
          <label className="grid gap-2 text-sm font-semibold">Wiedergabe<select value={plan.speakerId} onChange={(event) => onChange({ ...plan, speakerId: event.target.value as SpeakerId, speakers: isFrontSpeaker(event.target.value) ? [clampPoint({x: displayPosition(plan).x - plan.displaySize * 0.011 - 0.25, y: displayPosition(plan).y + .2}, plan), clampPoint({x: displayPosition(plan).x + plan.displaySize * 0.011 + 0.25, y: displayPosition(plan).y + .2}, plan)] : plan.speakers })} className="rounded-md border bg-background px-3 py-2 font-normal">{speakerOptions(plan).map((option) => <option key={option.id} value={option.id}>{option.label}</option>)}</select></label>
        </div>
        <label className="grid gap-2 text-sm font-semibold">Kameramontagehöhe<span className="flex items-center gap-1 rounded-md border bg-background px-3"><input aria-label="Kameramontagehöhe in Metern" type="number" min="0.8" max={plan.height} step="0.05" value={plan.cameraHeight} onChange={(event) => onChange({ ...plan, cameraHeight: Number(event.target.value) })} className="w-full bg-transparent py-2 font-normal" /><span>m</span></span></label>
        {(plan.speakerId === "yamaha-vxc4" || isFrontSpeaker(plan.speakerId)) && <label className="grid gap-2 text-sm font-semibold">Lautsprecheranzahl (Planansatz)<input aria-label="Anzahl Lautsprecher" type="number" min="1" max="4" value={plan.speakers.length} onChange={(event) => updateSpeakers(Math.max(1, Math.min(4, Number(event.target.value))))} className="rounded-md border bg-background px-3 py-2 font-normal" /></label>}
      </fieldset>
    </section>
  );
}
