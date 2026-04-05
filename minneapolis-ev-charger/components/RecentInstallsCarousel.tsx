"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";

interface InstallPhoto {
  src: string;
  alt: string;
  caption?: string;
}

interface RecentInstallsCarouselProps {
  photos: InstallPhoto[];
}

const VISIBLE_DESKTOP = 4; // how many cards visible at once on desktop
const AUTO_INTERVAL   = 3500; // ms between auto-advances

export default function RecentInstallsCarousel({ photos }: RecentInstallsCarouselProps) {
  const [current, setCurrent]   = useState(0);
  const [paused,  setPaused]    = useState(false);
  const timerRef                = useRef<ReturnType<typeof setInterval> | null>(null);
  const total                   = photos.length;

  const go = useCallback(
    (dir: 1 | -1) => setCurrent((c) => (c + dir + total) % total),
    [total],
  );

  // Auto-advance
  useEffect(() => {
    if (paused) return;
    timerRef.current = setInterval(() => go(1), AUTO_INTERVAL);
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [paused, go]);

  if (total === 0) return null;

  // Desktop: show VISIBLE_DESKTOP cards in a window
  const desktopIndices = Array.from(
    { length: VISIBLE_DESKTOP },
    (_, i) => (current + i) % total,
  );

  return (
    <div
      className="select-none"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      {/* ── Mobile: snap-scroll ─────────────────────────────────────────── */}
      <div className="md:hidden -mx-4 px-4">
        <div className="flex gap-4 overflow-x-auto snap-x snap-mandatory pb-4 scrollbar-hide pr-[15vw]">
          {photos.map((photo, idx) => (
            <div
              key={idx}
              className="flex-shrink-0 w-[72vw] snap-start rounded-2xl overflow-hidden bg-white"
            >
              <div className="relative aspect-square bg-gray-100">
                <Image
                  src={photo.src}
                  alt={photo.alt}
                  fill
                  className="object-cover"
                  sizes="72vw"
                  priority={idx < 2}
                />
              </div>
              {photo.caption && (
                <div className="px-3 py-2">
                  <p className="text-xs text-gray-500 text-center line-clamp-2">{photo.caption}</p>
                </div>
              )}
            </div>
          ))}
        </div>
        <p className="text-center text-xs text-gray-500 mt-1">Swipe to see more →</p>
      </div>

      {/* ── Desktop: windowed carousel ──────────────────────────────────── */}
      <div className="hidden md:block">
        {/* Top-right arrow controls */}
        <div className="flex justify-end gap-2 mb-4">
          <button
            onClick={() => { go(-1); setPaused(true); }}
            aria-label="Previous installation"
            className="w-9 h-9 rounded-full bg-white border border-gray-200 flex items-center justify-center hover:bg-gray-50 transition-colors"
          >
            <svg className="w-4 h-4 text-gray-600" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5L8.25 12l7.5-7.5" />
            </svg>
          </button>
          <button
            onClick={() => { go(1); setPaused(true); }}
            aria-label="Next installation"
            className="w-9 h-9 rounded-full bg-white border border-gray-200 flex items-center justify-center hover:bg-gray-50 transition-colors"
          >
            <svg className="w-4 h-4 text-gray-600" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 4.5l7.5 7.5-7.5 7.5" />
            </svg>
          </button>
        </div>

        {/* Cards */}
        <div className="grid grid-cols-4 gap-5 overflow-hidden">
          {desktopIndices.map((photoIdx, slot) => {
            const photo = photos[photoIdx];
            return (
              <div
                key={`${slot}-${photoIdx}`}
                className="rounded-2xl overflow-hidden bg-white group transition-all duration-500"
              >
                <div className="relative aspect-square bg-gray-100">
                  <Image
                    src={photo.src}
                    alt={photo.alt}
                    fill
                    className="object-cover group-hover:scale-105 transition-transform duration-500"
                    sizes="25vw"
                    priority={slot < 2}
                  />
                </div>
                {photo.caption && (
                  <div className="px-3 py-2">
                    <p className="text-xs text-gray-500 text-center line-clamp-2">{photo.caption}</p>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Dot indicators */}
        <div className="flex justify-center gap-1.5 mt-6">
          {photos.map((_, idx) => (
            <button
              key={idx}
              onClick={() => { setCurrent(idx); setPaused(true); }}
              aria-label={`Go to installation ${idx + 1}`}
              className={`rounded-full transition-all duration-300 ${
                idx === current
                  ? "w-6 h-2 bg-primary-600"
                  : "w-2 h-2 bg-gray-300 hover:bg-gray-400"
              }`}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
