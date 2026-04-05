"use client";
import Image from "next/image";

interface ServiceImageProps {
  src: string;
  alt: string;
  className?: string;
  priority?: boolean;
}

export default function ServiceImage({ src, alt, className = "", priority = false }: ServiceImageProps) {
  return (
    <div className={`relative overflow-hidden bg-gray-200 ${className}`}>
      <Image
        src={src}
        alt={alt}
        fill
        sizes="(max-width: 768px) 100vw, (max-width: 1024px) 50vw, 33vw"
        className="object-cover transition-opacity duration-300"
        priority={priority}
        quality={80}
        placeholder="blur"
        blurDataURL="data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAwIiBoZWlnaHQ9IjMwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cmVjdCB3aWR0aD0iMTAwJSIgaGVpZ2h0PSIxMDAlIiBmaWxsPSIjZTVlN2ViIi8+PC9zdmc+"
      />
    </div>
  );
}
