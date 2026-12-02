import { useEffect, useState } from 'react';
import { assessA4Pixels } from './print-quality';

export default function ProductImageQuality({ src }: { src: string }) {
  const [result, setResult] = useState<ReturnType<typeof assessA4Pixels> | 'unavailable'>(null);
  useEffect(() => {
    let current = true;
    setResult(null);
    const image = new Image();
    image.onload = () => { if (current) setResult(assessA4Pixels(image.naturalWidth, image.naturalHeight) || 'unavailable'); };
    image.onerror = () => { if (current) setResult('unavailable'); };
    image.src = src;
    return () => { current = false; image.onload = null; image.onerror = null; };
  }, [src]);
  if (result === 'unavailable') return <small role="status">Image dimensions unavailable. Check the source before printing.</small>;
  if (!result) return <small>Checking image dimensions…</small>;
  return <small role="status">{result.width} × {result.height} px · A4: up to {result.ppi} pixels per inch. {result.meets300Ppi ? 'Meets a 300 ppi pixel count.' : 'Below 300 ppi for A4; a higher-resolution original may be needed.'} Pixel count alone does not confirm print quality or ownership.</small>;
}
