import * as pdfjs from "pdfjs-dist";
import workerUrl from "pdfjs-dist/build/pdf.worker.min.mjs?url";
import { polygonArea, validOutline } from "./room-geometry";
import type { DetectedRoom } from "./contour-analysis";
import type { Point } from "./planner-types";
pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;
export type ImportPage = {
  rooms: DetectedRoom[];
  image: string;
  width: number;
  height: number;
  pages: number;
  unitScale?: number;
  version?: string;
};

export async function readPdfPage(
  bytes: Uint8Array,
  number: number,
  gap: number,
): Promise<ImportPage> {
  const task = pdfjs.getDocument({
    data: bytes.slice(),
    isEvalSupported: false,
  });
  const doc = await task.promise;
  try {
    if (number < 1 || number > doc.numPages)
      throw new Error("PDF-Seite existiert nicht.");
    const page = await doc.getPage(number);
    const base = page.getViewport({ scale: 1 });
    const viewport = page.getViewport({
      scale: Math.min(2, 1000 / Math.max(base.width, base.height)),
    });
    const canvas = document.createElement("canvas");
    canvas.width = Math.ceil(viewport.width);
    canvas.height = Math.ceil(viewport.height);
    const context = canvas.getContext("2d", { willReadFrequently: true });
    if (!context) throw new Error("Lokale Bildanalyse nicht verfügbar.");
    await page.render({ canvasContext: context, viewport }).promise;
    const ops = await page.getOperatorList();
    const O = pdfjs.OPS;
    let matrix = [1, 0, 0, 1, 0, 0],
      stack: number[][] = [],
      paths: Point[][] = [];
    const found: Point[][] = [];
    const transform = (x: number, y: number) => {
      const p = viewport.convertToViewportPoint(
        matrix[0] * x + matrix[2] * y + matrix[4],
        matrix[1] * x + matrix[3] * y + matrix[5],
      );
      return { x: p[0], y: p[1] };
    };
    for (let i = 0; i < ops.fnArray.length; i++) {
      const op = ops.fnArray[i],
        args = ops.argsArray[i];
      if (op === O.save) stack.push([...matrix]);
      else if (op === O.restore) matrix = stack.pop() ?? matrix;
      else if (op === O.transform) {
        const [a, b, c, d, e, f] = args;
        const m = matrix;
        matrix = [
          m[0] * a + m[2] * b,
          m[1] * a + m[3] * b,
          m[0] * c + m[2] * d,
          m[1] * c + m[3] * d,
          m[0] * e + m[2] * f + m[4],
          m[1] * e + m[3] * f + m[5],
        ];
      } else if (op === O.constructPath) {
        const commands = args[0] as number[],
          coords = args[1] as number[];
        let k = 0;
        let current: Point[] = [];
        for (const command of commands) {
          if (command === O.moveTo) {
            if (current.length) paths.push(current);
            current = [transform(coords[k++], coords[k++])];
          } else if (command === O.lineTo)
            current.push(transform(coords[k++], coords[k++]));
          else if (command === O.rectangle) {
            const x = coords[k++],
              y = coords[k++],
              w = coords[k++],
              h = coords[k++];
            found.push([
              transform(x, y),
              transform(x + w, y),
              transform(x + w, y + h),
              transform(x, y + h),
            ]);
          } else if (command === O.closePath) {
            if (current.length >= 3) found.push(current);
            current = [];
          } else if (command === O.curveTo) {
            k += 6;
            current = [];
          } else if (command === O.curveTo2 || command === O.curveTo3) {
            k += 4;
            current = [];
          }
        }
        if (current.length) paths.push(current);
      } else if (
        op === O.closeStroke ||
        op === O.closeFillStroke ||
        op === O.closeEOFillStroke
      ) {
        found.push(...paths);
        paths = [];
      } else if (
        op === O.stroke ||
        op === O.fill ||
        op === O.eoFill ||
        op === O.endPath
      ) {
        for (const path of paths) {
          if (
            path.length >= 4 &&
            Math.hypot(
              path[0].x - path[path.length - 1].x,
              path[0].y - path[path.length - 1].y,
            ) < 2
          )
            found.push(path.slice(0, -1));
        }
        paths = [];
      }
    }
    const vector = found.filter(
      (p) =>
        validOutline(p) &&
        polygonArea(p) > canvas.width * canvas.height * 0.008 &&
        polygonArea(p) < canvas.width * canvas.height * 0.95,
    );
    const unique = vector.filter(
      (p, i) =>
        vector.findIndex(
          (q) =>
            Math.abs(polygonArea(p) - polygonArea(q)) < 1 &&
            Math.hypot(p[0].x - q[0].x, p[0].y - q[0].y) < 2,
        ) === i,
    );
    let rooms: DetectedRoom[] = unique
      .slice(0, 30)
      .map((points, i) => ({
        id: `vector-${i + 1}`,
        points,
        basis: "vector",
        warning:
          "Geschlossener Vektorpfad; kann auch Möbel oder Zeichnungsrahmen sein. Raumkontur und Maßstab bestätigen.",
      }));
    if (!rooms.length) {
      const worker = new Worker(
        new URL("./contour.worker.ts", import.meta.url),
        { type: "module" },
      );
      const pixels = context.getImageData(
        0,
        0,
        canvas.width,
        canvas.height,
      ).data;
      try {
        rooms = await new Promise((resolve, reject) => {
          const timeout = setTimeout(() => {
            worker.terminate();
            reject(new Error("Bildanalyse-Zeitlimit erreicht."));
          }, 20000);
          worker.onmessage = (e) => {
            clearTimeout(timeout);
            e.data.error
              ? reject(new Error(e.data.error))
              : resolve(e.data.rooms);
          };
          worker.onerror = () => {
            clearTimeout(timeout);
            reject(new Error("Bildanalyse-Worker nicht verfügbar."));
          };
          worker.postMessage(
            { pixels, width: canvas.width, height: canvas.height, gap },
            [pixels.buffer],
          );
        });
      } finally {
        worker.terminate();
      }
    }
    return {
      rooms,
      image: canvas.toDataURL("image/png"),
      width: canvas.width,
      height: canvas.height,
      pages: doc.numPages,
    };
  } finally {
    await doc.destroy();
  }
}
