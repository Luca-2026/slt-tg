import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { z } from "zod";
import { Upload, Check, RotateCcw } from "lucide-react";
import { applyOutline, polygonPoints } from "./room-geometry";
import { readPdfPage, type ImportPage } from "./pdf-room-import";
import type { DetectedRoom } from "./contour-analysis";
import type { Point, RoomPlan } from "./planner-types";

const dwgResponseSchema = z.object({
  success: z.literal(true),
  rooms: z
    .array(
      z.object({
        points: z
          .array(z.object({ x: z.number().finite(), y: z.number().finite() }))
          .min(3)
          .max(128),
      }),
    )
    .min(1)
    .max(30),
  unitScale: z.number().positive().nullable(),
  version: z.string().regex(/^AC10\d{2}$/),
});
type Props = {
  plan: RoomPlan;
  csrf: string | null;
  dwgEnabled: boolean;
  onPreview: (plan: RoomPlan | null) => void;
  onConfirm: (plan: RoomPlan) => void;
};
export function PlanFileImport({
  plan,
  csrf,
  dwgEnabled,
  onPreview,
  onConfirm,
}: Props) {
  const [file, setFile] = useState<File | null>(null),
    [data, setData] = useState<ImportPage | null>(null),
    [page, setPage] = useState(1),
    [gap, setGap] = useState(2),
    [selected, setSelected] = useState(0),
    [edited, setEdited] = useState<Point[] | null>(null),
    [reference, setReference] = useState<Point[]>([]),
    [distance, setDistance] = useState("5"),
    [height, setHeight] = useState("3"),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [confirmed, setConfirmed] = useState(false);
  const sequence = useRef(0),
    svg = useRef<SVGSVGElement>(null),
    drag = useRef<number | null>(null);
  const room = data?.rooms[selected];
  const points = edited ?? room?.points ?? [];
  const px =
    reference.length === 2
      ? Math.hypot(
          reference[1].x - reference[0].x,
          reference[1].y - reference[0].y,
        )
      : 0;
  const calibrated =
    px > 2 && Number(distance) > 0 ? Number(distance) / px : undefined;
  const scale = calibrated ?? data?.unitScale;
  const bounds = points.length
    ? Math.max(
        Math.max(...points.map((p) => p.x)) -
          Math.min(...points.map((p) => p.x)),
        Math.max(...points.map((p) => p.y)) -
          Math.min(...points.map((p) => p.y)),
      )
    : 1;
  const previewScale = scale ?? 8 / bounds;
  useEffect(() => {
    if (confirmed || !room || !points.length) return;
    try {
      onPreview(applyOutline(plan, points, previewScale, Number(height)));
      setError("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Kontur ungültig.");
    }
  }, [data, selected, edited, previewScale, height, confirmed]);
  useEffect(
    () => () => {
      sequence.current++;
    },
    [],
  );
  async function load(next: File, nextPage = 1, nextGap = gap) {
    const ticket = ++sequence.current;
    setBusy(true);
    setError("");
    setConfirmed(false);
    try {
      if (next.size > 25_000_000) throw new Error("Datei überschreitet 25 MB.");
      const bytes = new Uint8Array(await next.arrayBuffer());
      let result: ImportPage;
      if (new TextDecoder().decode(bytes.slice(0, 5)) === "%PDF-")
        result = await readPdfPage(bytes, nextPage, nextGap);
      else if (
        /^AC10\d{2}$/.test(new TextDecoder().decode(bytes.slice(0, 6)))
      ) {
        if (!dwgEnabled || !csrf)
          throw new Error(
            "Der private DWG-Konverter ist auf diesem Hosting noch nicht aktiviert. PDF bleibt lokal verfügbar.",
          );
        const response = await fetch("/api/room-planner-import.php", {
          method: "POST",
          credentials: "same-origin",
          headers: {
            "Content-Type": "application/octet-stream",
            "X-CSRF-Token": csrf,
          },
          body: bytes,
        });
        const raw: unknown = await response.json();
        if (!response.ok) {
          const failure = z
            .object({ error: z.string().max(500) })
            .safeParse(raw);
          throw new Error(
            failure.success ? failure.data.error : "DWG wurde nicht dekodiert.",
          );
        }
        const body = dwgResponseSchema.parse(raw);
        const rooms: DetectedRoom[] = body.rooms.map(
          (r: { points: Point[] }, i: number) => ({
            id: `dwg-${i + 1}`,
            points: r.points,
            basis: "dwg",
            warning:
              "DWG-Polylinie oder geschlossene Linienkette. Raumzuordnung und Einheiten prüfen.",
          }),
        );
        const all = rooms.flatMap((r) => r.points);
        result = {
          rooms,
          image: "",
          width: Math.max(1, ...all.map((p) => p.x)),
          height: Math.max(1, ...all.map((p) => p.y)),
          pages: 1,
          unitScale: body.unitScale ?? undefined,
          version: body.version,
        };
      } else
        throw new Error(
          "Kein gültiges PDF oder binäres DWG (AC10xx). Umbenannte DXF-Dateien werden nicht akzeptiert.",
        );
      if (ticket !== sequence.current) return;
      if (!result.rooms.length)
        throw new Error(
          "Keine geschlossene Raumkontur erkannt. Andere Seite oder Türlücken-Toleranz prüfen; kein Rechteckersatz erzeugt.",
        );
      setFile(next);
      setData(result);
      setPage(nextPage);
      setSelected(0);
      setEdited(null);
      setReference([]);
    } catch (e) {
      if (ticket === sequence.current)
        setError(
          e instanceof Error ? e.message : "Datei konnte nicht gelesen werden.",
        );
    } finally {
      if (ticket === sequence.current) setBusy(false);
    }
  }
  function point(event: { clientX: number; clientY: number }): Point | null {
    const el = svg.current,
      matrix = el?.getScreenCTM();
    if (!el || !matrix) return null;
    const p = el.createSVGPoint();
    p.x = event.clientX;
    p.y = event.clientY;
    const q = p.matrixTransform(matrix.inverse());
    return { x: q.x, y: q.y };
  }
  function confirm() {
    try {
      if (!scale)
        throw new Error("Zuerst eine Referenzstrecke in Metern kalibrieren.");
      const next = applyOutline(plan, points, scale, Number(height));
      onConfirm(next);
      onPreview(null);
      setConfirmed(true);
      setError("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Kontur nicht bestätigt.");
    }
  }
  return (
    <section className="border-y py-4" aria-labelledby="file-entry-title">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 id="file-entry-title" className="text-lg">
            Raum aus PDF oder DWG
          </h2>
          <p className="mt-1 text-xs text-muted-foreground">
            PDF lokal · DWG nur auf dem eigenen Hosting · keine
            Cloud-Übermittlung
          </p>
        </div>
        <Button asChild variant="outline">
          <label className="cursor-pointer">
            <Upload className="h-4 w-4" />
            {busy ? "Datei wird analysiert …" : "Grundriss auswählen"}
            <input
              aria-label="PDF oder binäre DWG auswählen"
              type="file"
              className="sr-only"
              accept=".pdf,.dwg"
              disabled={busy}
              onChange={(e) => {
                const next = e.target.files?.[0];
                if (next) void load(next);
                e.target.value = "";
              }}
            />
          </label>
        </Button>
      </div>
      {error && (
        <p role="alert" className="mt-3 text-sm text-destructive">
          {error} Vorhandener Plan bleibt erhalten.
        </p>
      )}
      {file && data && (
        <p className="mt-3 break-all text-xs text-muted-foreground">
          {file.name}
          {data.version ? ` · ${data.version}` : ""}
        </p>
      )}
      {data && room && (
        <div className="mt-4 grid gap-4 lg:grid-cols-[minmax(0,1fr)_260px]">
          <svg
            ref={svg}
            viewBox={`-10 -10 ${data.width + 20} ${data.height + 20}`}
            className="max-h-96 w-full touch-none border bg-background"
            aria-label="Erkannte Räume und korrigierbare Kontur"
            onPointerDown={(e) => {
              if (drag.current !== null) return;
              const p = point(e);
              if (p) {
                setReference((r) => (r.length >= 2 ? [p] : [...r, p]));
                setConfirmed(false);
              }
            }}
            onPointerMove={(e) => {
              if (drag.current === null) return;
              const p = point(e);
              if (p) {
                const index = drag.current;
                setEdited(points.map((q, i) => (i === index ? p : q)));
                setConfirmed(false);
              }
            }}
            onPointerUp={(e) => {
              drag.current = null;
              if (e.currentTarget.hasPointerCapture(e.pointerId))
                e.currentTarget.releasePointerCapture(e.pointerId);
            }}
            onPointerCancel={() => {
              drag.current = null;
            }}
          >
            {data.image && (
              <image
                href={data.image}
                width={data.width}
                height={data.height}
                opacity=".65"
              />
            )}
            {data.rooms.map((r, i) => (
              <polygon
                key={r.id}
                points={polygonPoints(i === selected ? points : r.points)}
                className={
                  i === selected
                    ? "fill-primary/10 stroke-primary"
                    : "fill-secondary/10 stroke-muted-foreground"
                }
                strokeWidth={Math.max(data.width / 400, 0.02)}
                onPointerDown={(e) => {
                  e.stopPropagation();
                  if (i !== selected) {
                    setSelected(i);
                    setEdited(null);
                    setConfirmed(false);
                  } else {
                    const p = point(e);
                    if (p) {
                      setReference((q) => (q.length >= 2 ? [p] : [...q, p]));
                      setConfirmed(false);
                    }
                  }
                }}
              />
            ))}
            {points.map((p, i) => (
              <circle
                key={i}
                cx={p.x}
                cy={p.y}
                r={data.width / 120}
                className="fill-accent stroke-background cursor-move"
                strokeWidth={data.width / 500}
                onPointerDown={(e) => {
                  e.stopPropagation();
                  drag.current = i;
                  svg.current?.setPointerCapture(e.pointerId);
                }}
              />
            ))}
            {reference.map((p, i) => (
              <circle
                key={`ref-${i}`}
                cx={p.x}
                cy={p.y}
                r={data.width / 100}
                className="fill-primary pointer-events-none"
              />
            ))}
            {reference.length === 2 && (
              <line
                x1={reference[0].x}
                y1={reference[0].y}
                x2={reference[1].x}
                y2={reference[1].y}
                className="stroke-primary pointer-events-none"
                strokeWidth={data.width / 350}
              />
            )}
          </svg>
          <div className="grid content-start gap-3 text-sm">
            <label className="grid gap-1">
              Seite
              <select
                aria-label="PDF-Seite"
                value={page}
                disabled={busy || data.pages === 1}
                className="rounded-sm border bg-background p-2"
                onChange={(e) => {
                  if (file) void load(file, Number(e.target.value));
                }}
              >
                {Array.from({ length: data.pages }, (_, i) => (
                  <option key={i} value={i + 1}>
                    Seite {i + 1}
                  </option>
                ))}
              </select>
            </label>
            <label className="grid gap-1">
              Raumkontur
              <select
                aria-label="Raumkontur auswählen"
                value={selected}
                className="rounded-sm border bg-background p-2"
                onChange={(e) => {
                  setSelected(Number(e.target.value));
                  setEdited(null);
                  setConfirmed(false);
                }}
              >
                {data.rooms.map((r, i) => (
                  <option key={r.id} value={i}>
                    Raum {i + 1} · {r.points.length} Ecken · {r.basis}
                  </option>
                ))}
              </select>
            </label>
            <p className="text-xs text-muted-foreground">{room.warning}</p>
            <label className="grid gap-1">
              Referenzstrecke / m
              <input
                aria-label="Import-Referenzmaß in Metern"
                type="number"
                min=".1"
                step=".1"
                value={distance}
                onChange={(e) => {
                  setDistance(e.target.value);
                  setConfirmed(false);
                }}
                className="rounded-sm border bg-background p-2"
              />
            </label>
            <p className="text-xs text-muted-foreground">
              {scale
                ? `${(scale * 1000).toFixed(3)} mm / Zeichnungseinheit`
                : `${reference.length}/2 Referenzpunkte · Vorschaugröße angenommen, nicht maßstäblich`}
            </p>
            <label className="grid gap-1">
              Angenommene Raumhöhe / m
              <input
                aria-label="Import-Raumhöhe in Metern"
                type="number"
                min="2.4"
                max="6"
                step=".1"
                value={height}
                onChange={(e) => {
                  setHeight(e.target.value);
                  setConfirmed(false);
                }}
                className="rounded-sm border bg-background p-2"
              />
            </label>
            {room.basis === "raster" && (
              <label className="grid gap-1">
                Türlücken-Toleranz / Pixel
                <input
                  aria-label="Türlücken-Toleranz"
                  type="number"
                  min="0"
                  max="8"
                  value={gap}
                  onChange={(e) => {
                    const n = Math.max(0, Math.min(8, Number(e.target.value)));
                    setGap(n);
                    if (file) void load(file, page, n);
                  }}
                  className="rounded-sm border bg-background p-2"
                />
              </label>
            )}
            <details>
              <summary className="cursor-pointer text-xs text-primary">
                Eckpunkte korrigieren
              </summary>
              <div className="mt-2 max-h-48 space-y-2 overflow-auto">
                {points.map((p, i) => (
                  <div key={i} className="grid grid-cols-2 gap-2">
                    {(["x", "y"] as const).map((axis) => (
                      <input
                        key={axis}
                        aria-label={`Eckpunkt ${i + 1} ${axis}`}
                        type="number"
                        step=".1"
                        value={p[axis]}
                        className="min-w-0 rounded-sm border bg-background p-1"
                        onChange={(e) => {
                          setEdited(
                            points.map((q, j) =>
                              j === i
                                ? { ...q, [axis]: Number(e.target.value) }
                                : q,
                            ),
                          );
                          setConfirmed(false);
                        }}
                      />
                    ))}
                  </div>
                ))}
              </div>
            </details>
            <Button disabled={!scale || busy} onClick={confirm}>
              <Check className="h-4 w-4" />
              {confirmed ? "Kontur bestätigt" : "Kontur und Maßstab bestätigen"}
            </Button>
            <Button
              variant="ghost"
              onClick={() => {
                setEdited(null);
                setReference([]);
                setConfirmed(false);
              }}
            >
              <RotateCcw className="h-4 w-4" />
              Korrekturen zurücksetzen
            </Button>
            <p className="text-xs text-muted-foreground">
              Bestätigt wird nur die Raumgeometrie; eigene Bearbeitung und
              Exporte bleiben bis zur Kontaktanlage gesperrt.
            </p>
          </div>
        </div>
      )}
    </section>
  );
}
