import { useEffect, useState } from "react";
import { CanvasTexture, SRGBColorSpace } from "three";
import logoUrl from "@/assets/slt-logo.png";

/** Keep the existing company logo legible, independent of transparent source margins. */
export function DisplayScreen({ width, height, background }: { width: number; height: number; background: string }) {
  const [texture, setTexture] = useState<CanvasTexture | null>(null);
  useEffect(() => {
    let active = true;
    let map: CanvasTexture | null = null;
    const image = new Image();
    image.onload = () => {
      if (!active) return;
      const source = document.createElement("canvas");
      source.width = image.width; source.height = image.height;
      const ctx = source.getContext("2d");
      if (!ctx) return;
      ctx.drawImage(image, 0, 0);
      const pixels = ctx.getImageData(0, 0, image.width, image.height).data;
      let minX = image.width, minY = image.height, maxX = 0, maxY = 0;
      for (let y = 0; y < image.height; y++) for (let x = 0; x < image.width; x++) {
        if (pixels[(y * image.width + x) * 4 + 3] < 20) continue;
        minX = Math.min(minX, x); minY = Math.min(minY, y); maxX = Math.max(maxX, x); maxY = Math.max(maxY, y);
      }
      const canvas = document.createElement("canvas"); canvas.width = 1024; canvas.height = 576;
      const context = canvas.getContext("2d");
      if (!context || minX >= maxX) return;
      context.fillStyle = background; context.fillRect(0, 0, 1024, 576);
      const scale = Math.min(860 / (maxX - minX + 1), 300 / (maxY - minY + 1));
      const w = (maxX - minX + 1) * scale, h = (maxY - minY + 1) * scale;
      context.drawImage(image, minX, minY, maxX - minX + 1, maxY - minY + 1, (1024 - w) / 2, (576 - h) / 2, w, h);
      map = new CanvasTexture(canvas); map.colorSpace = SRGBColorSpace;
      setTexture(map);
    };
    image.src = logoUrl;
    return () => { active = false; image.onload = null; map?.dispose(); };
  }, [background]);
  return <mesh position-z={0.041} userData={{ label: "Display mit SLT Technology Group Logo" }}><planeGeometry args={[width - 0.045, height - 0.045]} /><meshBasicMaterial key={texture?.uuid ?? "loading"} map={texture} color={background} toneMapped={false} /></mesh>;
}
