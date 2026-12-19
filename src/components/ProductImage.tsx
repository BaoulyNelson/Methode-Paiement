import React, { useState } from 'react';
import { Package, Printer, Tag } from 'lucide-react';

interface ProductImageProps {
  src?: string | null;
  alt: string;
  category?: string;
  className?: string;
  aspectClass?: string;
}

export const ProductImage: React.FC<ProductImageProps> = ({
  src,
  alt,
  category = '',
  className = '',
  aspectClass = 'aspect-[4/3]',
}) => {
  const [failed, setFailed] = useState(false);

  const showFallback = !src || failed;

  const isPrinter = alt.toLowerCase().includes('imprimante');
  const isLabel = alt.toLowerCase().includes('étiquette') || alt.toLowerCase().includes('rouleau');

  return (
    <div
      className={`relative overflow-hidden bg-[#F1F5F9] flex items-center justify-center ${aspectClass} ${className}`}
    >
      {!showFallback ? (
        <img
          src={src}
          alt={alt}
          referrerPolicy="no-referrer"
          loading="lazy"
          onError={() => setFailed(true)}
          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
        />
      ) : (
        <div className="w-full h-full flex flex-col items-center justify-center gap-2 p-4 text-center bg-gradient-to-br from-[#F8FAFC] to-[#E2E8F0]">
          <div className="w-12 h-12 rounded-xl bg-white border border-[#E2E8F0] flex items-center justify-center text-[#1D4ED8] shadow-xs">
            {isPrinter ? (
              <Printer className="w-6 h-6" />
            ) : isLabel ? (
              <Tag className="w-6 h-6" />
            ) : (
              <Package className="w-6 h-6" />
            )}
          </div>
          {category && (
            <span className="text-[11px] font-medium text-[#64748B] truncate max-w-full">
              {category}
            </span>
          )}
        </div>
      )}
    </div>
  );
};
