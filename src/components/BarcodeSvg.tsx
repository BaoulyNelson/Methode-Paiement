import React, { useEffect, useRef, useState } from 'react';
import JsBarcode from 'jsbarcode';
import {
  BarcodeFormat,
  getJsBarcodeFormatName,
  normalizeAndValidateBarcode,
} from '../utils/barcode';

interface BarcodeSvgProps {
  value: string;
  format: BarcodeFormat;
  height?: number;
  width?: number;
  displayValue?: boolean;
  fontSize?: number;
  margin?: number;
  lineColor?: string;
  background?: string;
  className?: string;
  svgRefExternal?: React.RefObject<SVGSVGElement | null>;
}

export const BarcodeSvg: React.FC<BarcodeSvgProps> = ({
  value,
  format,
  height = 54,
  width = 1.8,
  displayValue = true,
  fontSize = 13,
  margin = 8,
  lineColor = '#0F172A',
  background = '#FFFFFF',
  className = '',
  svgRefExternal,
}) => {
  const internalRef = useRef<SVGSVGElement | null>(null);
  const targetRef = svgRefExternal ?? internalRef;
  const [renderError, setRenderError] = useState<string | null>(null);

  useEffect(() => {
    const el = targetRef.current;
    if (!el) return;

    const check = normalizeAndValidateBarcode(value, format);
    if (!check.valid) {
      el.innerHTML = '';
      setRenderError(check.error || 'Format de code-barres invalide.');
      return;
    }

    try {
      JsBarcode(el, check.value, {
        format: getJsBarcodeFormatName(format),
        height,
        width,
        displayValue,
        fontSize,
        font: 'IBM Plex Mono, ui-monospace, monospace',
        margin,
        lineColor,
        background,
        valid: (isValid) => {
          if (!isValid) {
            setRenderError(`Valeur incompatible avec le format ${format}.`);
          } else {
            setRenderError(null);
          }
        },
      });
    } catch {
      el.innerHTML = '';
      setRenderError(`Impossible de générer le code-barres (${format}).`);
    }
  }, [value, format, height, width, displayValue, fontSize, margin, lineColor, background, targetRef]);

  if (renderError) {
    return (
      <div className="px-3 py-4 text-xs text-[#B91C1C] bg-[#FEF2F2] border border-[#FECACA] rounded-lg text-center">
        {renderError}
      </div>
    );
  }

  return (
    <svg
      ref={targetRef}
      className={`max-w-full h-auto block ${className}`}
      role="img"
      aria-label={`Code-barres ${format} ${value}`}
    />
  );
};

export function downloadSvgElement(svgEl: SVGSVGElement | null, filename: string): void {
  if (!svgEl) return;
  const serializer = new XMLSerializer();
  const source = serializer.serializeToString(svgEl);
  const blob = new Blob([source], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${filename}.svg`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function downloadSvgAsPng(
  svgEl: SVGSVGElement | null,
  filename: string,
  title?: string,
  priceLabel?: string
): void {
  if (!svgEl) return;
  const serializer = new XMLSerializer();
  const source = serializer.serializeToString(svgEl);
  const svgBlob = new Blob([source], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(svgBlob);
  const img = new Image();
  img.onload = () => {
    const scale = 2;
    const headerHeight = title || priceLabel ? 56 : 16;
    const pad = 24;
    const canvas = document.createElement('canvas');
    const w = Math.max(img.width + pad * 2, 360);
    const h = img.height + headerHeight + pad;
    canvas.width = w * scale;
    canvas.height = h * scale;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.scale(scale, scale);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, w, h);

      if (title) {
        ctx.fillStyle = '#0F172A';
        ctx.font = 'bold 14px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(title.slice(0, 38), w / 2, 26);
      }
      if (priceLabel) {
        ctx.fillStyle = '#1D4ED8';
        ctx.font = 'bold 13px ui-monospace, monospace';
        ctx.textAlign = 'center';
        ctx.fillText(priceLabel, w / 2, 46);
      }

      ctx.drawImage(img, (w - img.width) / 2, headerHeight);
      const pngUrl = canvas.toDataURL('image/png');
      const a = document.createElement('a');
      a.href = pngUrl;
      a.download = `${filename}.png`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    }
    URL.revokeObjectURL(url);
  };
  img.onerror = () => {
    URL.revokeObjectURL(url);
  };
  img.src = url;
}
