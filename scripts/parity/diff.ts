// Runs in a page: decodes two PNGs, counts differing pixels, draws reference | ours | diff side by side
export interface DiffResult {
  width: number;
  height: number;
  pixels: number;
  maxDelta: number;
  montage: string;
}

export function diffInPage([refUrl, oursUrl]: [string, string]): Promise<DiffResult> {
  const load = (src: string) =>
    new Promise<HTMLImageElement>((ok, fail) => {
      const img = new Image();
      img.onload = () => ok(img);
      img.onerror = fail;
      img.src = src;
    });
  return Promise.all([load(refUrl), load(oursUrl)]).then(([a, b]) => {
    const w = Math.max(a.width, b.width);
    const h = Math.max(a.height, b.height);
    const read = (img: HTMLImageElement) => {
      const c = document.createElement("canvas");
      c.width = w;
      c.height = h;
      const g = c.getContext("2d")!;
      g.drawImage(img, 0, 0);
      return g.getImageData(0, 0, w, h);
    };
    const da = read(a);
    const db = read(b);
    const diff = new ImageData(w, h);
    let pixels = 0;
    let maxDelta = 0;
    for (let i = 0; i < da.data.length; i += 4) {
      let d = 0;
      for (let k = 0; k < 4; k++) d = Math.max(d, Math.abs(da.data[i + k] - db.data[i + k]));
      const grey = 255 - Math.round((255 - (da.data[i] + da.data[i + 1] + da.data[i + 2]) / 3) * 0.25);
      if (d > 0) pixels++;
      maxDelta = Math.max(maxDelta, d);
      diff.data.set(d > 0 ? [255, 0, 64, 255] : [grey, grey, grey, 255], i);
    }
    const gap = 8;
    const m = document.createElement("canvas");
    m.width = w * 3 + gap * 2;
    m.height = h;
    const g = m.getContext("2d")!;
    g.fillStyle = "white";
    g.fillRect(0, 0, m.width, m.height);
    const dc = document.createElement("canvas");
    dc.width = w;
    dc.height = h;
    dc.getContext("2d")!.putImageData(diff, 0, 0);
    [a, b, dc].forEach((src, k) => g.drawImage(src, k * (w + gap), 0));
    return { width: w, height: h, pixels, maxDelta, montage: m.toDataURL("image/png") };
  });
}
