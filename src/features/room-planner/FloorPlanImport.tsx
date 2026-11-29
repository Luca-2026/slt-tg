import { useEffect, useRef, useState } from "react";
import * as pdfjs from "pdfjs-dist";
import workerUrl from "pdfjs-dist/build/pdf.worker.min.mjs?url";
import type { FloorPlanCalibration, RoomPlan } from "./planner-types";

pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;

type Point = { x: number; y: number };
type LoadedPlan = { dataUrl: string; width: number; height: number; label: string };

type Props = {
  plan: RoomPlan;
  onPlanChange: (plan: RoomPlan) => void;
  onCalibration: (calibration: FloorPlanCalibration | null) => void;
};

const MAX_FILE_BYTES = 25_000_000;

function tokenColor(token: string): string {
  const value = getComputedStyle(document.documentElement).getPropertyValue(`--${token}`).trim();
  return value ? `hsl(${value.split(/\s+/).join(", ")})` : "hsl(0, 0%, 50%)";
}

export function FloorPlanImport({ plan, onPlanChange, onCalibration }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [loaded, setLoaded] = useState<LoadedPlan | null>(null);
  const [points, setPoints] = useState<Point[]>([]);
  const [distance, setDistance] = useState("3");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !loaded) return;
    canvas.width = loaded.width;
    canvas.height = loaded.height;
    const context = canvas.getContext("2d");
    if (!context) return;
    const image = new Image();
    image.onload = () => {
      context.drawImage(image, 0, 0);
      points.forEach((point, index) => {
        context.beginPath(); context.arc(point.x, point.y, Math.max(8, loaded.width / 100), 0, Math.PI * 2);
        context.fillStyle = tokenColor("accent"); context.fill();
        context.fillStyle = tokenColor("accent-foreground"); context.font = `bold ${Math.max(16, loaded.width / 55)}px sans-serif`; context.textAlign = "center"; context.textBaseline = "middle"; context.fillText(String(index + 1), point.x, point.y);
      });
      if (points.length === 2) {
        context.strokeStyle = tokenColor("primary"); context.lineWidth = Math.max(3, loaded.width / 300); context.beginPath(); context.moveTo(points[0].x, points[0].y); context.lineTo(points[1].x, points[1].y); context.stroke();
      }
    };
    image.src = loaded.dataUrl;
  }, [loaded, points]);

  async function loadFile(file?: File) {
    if (!file) return;
    setError("");
    if (file.size > MAX_FILE_BYTES) { setError("Der lokale Grundriss darf höchstens 25 MB groß sein. Die Datei wird nicht hochgeladen."); return; }
    if (!/^image\/(png|jpeg|webp)$/.test(file.type) && file.type !== "application/pdf") { setError("Bitte PDF, PNG, JPEG oder WebP wählen. DWG wird nicht als Bildgrundriss interpretiert."); return; }
    setBusy(true);
    try {
      if (file.type === "application/pdf") {
        const task = pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()) });
        const document = await task.promise;
        const page = await document.getPage(1);
        const base = page.getViewport({ scale: 1 });
        const scale = Math.min(2, 1800 / Math.max(base.width, base.height));
        const viewport = page.getViewport({ scale });
        const canvas = window.document.createElement("canvas");
        canvas.width = Math.floor(viewport.width); canvas.height = Math.floor(viewport.height);
        const context = canvas.getContext("2d");
        if (!context) throw new Error("Canvas nicht verfügbar");
        await page.render({ canvasContext: context, viewport }).promise;
        setLoaded({ dataUrl: canvas.toDataURL("image/png"), width: canvas.width, height: canvas.height, label: file.name });
        await document.destroy();
      } else {
        const dataUrl = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader(); reader.onload = () => resolve(String(reader.result)); reader.onerror = () => reject(new Error("Datei konnte nicht gelesen werden")); reader.readAsDataURL(file);
        });
        const image = await new Promise<HTMLImageElement>((resolve, reject) => { const item = new Image(); item.onload = () => resolve(item); item.onerror = () => reject(new Error("Bild konnte nicht gelesen werden")); item.src = dataUrl; });
        if (image.width * image.height > 30_000_000) throw new Error("Das Bild ist für die lokale Darstellung zu groß.");
        setLoaded({ dataUrl, width: image.naturalWidth, height: image.naturalHeight, label: file.name });
      }
      setPoints([]); onCalibration(null);
    } catch (cause) {
      setError(`Der Grundriss konnte nicht lokal gelesen werden: ${cause instanceof Error ? cause.message : "Unbekannter Fehler"}. Bestehende Planung bleibt erhalten.`);
    } finally { setBusy(false); }
  }

  const pixelDistance = points.length === 2 ? Math.hypot(points[1].x - points[0].x, points[1].y - points[0].y) : 0;
  const realDistance = Number(distance.replace(",", "."));
  const metersPerPixel = pixelDistance > 10 && realDistance > 0 ? realDistance / pixelDistance : 0;

  function calibrate() {
    if (!loaded || !metersPerPixel) return;
    onCalibration({ ...loaded, pixelWidth: loaded.width, pixelHeight: loaded.height, metersPerPixel });
  }

  function applyImageBounds() {
    if (!loaded || !metersPerPixel) return;
    const width = Math.min(20, Math.max(3, loaded.width * metersPerPixel));
    const length = Math.min(25, Math.max(3, loaded.height * metersPerPixel));
    onPlanChange({ ...plan, width: Math.round(width * 100) / 100, length: Math.round(length * 100) / 100 });
  }

  return (
    <section className="rounded-xl border bg-card p-5 shadow-card" aria-labelledby="floorplan-title">
      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">Lokal · kein Datei-Upload</p><h2 id="floorplan-title" className="text-xl">PDF- oder Bildgrundriss kalibrieren</h2>
      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">Die erste PDF-Seite oder das Bild wird ausschließlich im Browser gerendert. Zwei bekannte Punkte markieren, deren reale Distanz eintragen und kalibrieren. Grundrissdaten werden weder gespeichert noch übertragen.</p>
      <label className="mt-4 flex min-h-14 cursor-pointer items-center justify-center rounded-lg border border-dashed border-primary/40 bg-secondary/40 px-4 py-3 text-center text-sm font-semibold text-secondary-foreground">{busy ? "Grundriss wird lokal gelesen …" : "PDF oder Bild auswählen"}<input type="file" accept="application/pdf,image/png,image/jpeg,image/webp" className="sr-only" disabled={busy} onChange={(event) => { void loadFile(event.target.files?.[0]); event.target.value = ""; }} /></label>
      {error && <p role="alert" className="mt-3 rounded-md border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">{error}</p>}
      {loaded && <div className="mt-4 grid gap-4">
        <div className="overflow-auto rounded-lg border bg-background"><canvas ref={canvasRef} aria-label="Grundriss: zwei Kalibrierpunkte durch Klick oder Touch setzen" className="block h-auto max-h-[520px] w-full cursor-crosshair touch-none" onPointerDown={(event) => {
          if (event.button !== 0) return;
          const rect = event.currentTarget.getBoundingClientRect();
          const point = { x: (event.clientX - rect.left) * loaded.width / rect.width, y: (event.clientY - rect.top) * loaded.height / rect.height };
          setPoints((current) => current.length >= 2 ? [point] : [...current, point]);
        }} /></div>
        <p className="text-sm text-muted-foreground">{points.length}/2 Punkte gesetzt. Nach zwei Punkten startet der nächste Klick eine neue Messstrecke.</p>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end"><label className="grid flex-1 gap-2 text-sm font-semibold">Reale Distanz der Punkte in Metern<input value={distance} inputMode="decimal" onChange={(event) => setDistance(event.target.value)} className="rounded-md border bg-background px-3 py-2" /></label><button type="button" disabled={!metersPerPixel} onClick={calibrate} className="rounded-md bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground disabled:opacity-40">Maßstab kalibrieren</button></div>
        {metersPerPixel > 0 && <p className="text-sm text-muted-foreground">Pixelstrecke: {Math.round(pixelDistance)} px; Maßstab: {(metersPerPixel * 1000).toFixed(2).replace(".", ",")} mm/px.</p>}
        <button type="button" disabled={!metersPerPixel} onClick={applyImageBounds} className="rounded-md border border-primary px-4 py-3 text-sm font-semibold text-primary disabled:opacity-40">Bildgrenzen als Raumgrenzen übernehmen</button>
        <p className="text-xs text-muted-foreground">Nur verwenden, wenn die Bildgrenzen tatsächlich den Raum begrenzen. Andernfalls Maße in den Parametern einstellen; der kalibrierte Hintergrund wird auf diese Raumgrenzen skaliert.</p>
      </div>}
    </section>
  );
}
