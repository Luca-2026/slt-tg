import { detectRasterRooms } from "./contour-analysis";
self.onmessage = (
  event: MessageEvent<{
    pixels: Uint8ClampedArray;
    width: number;
    height: number;
    gap: number;
  }>,
) => {
  try {
    const { pixels, width, height, gap } = event.data;
    self.postMessage({ rooms: detectRasterRooms(pixels, width, height, gap) });
  } catch {
    self.postMessage({ error: "Lokale Konturerkennung fehlgeschlagen." });
  }
};
