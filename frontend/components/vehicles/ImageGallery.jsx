"use client";

import { useState, useCallback } from "react";
import Image from "next/image";

export default function ImageGallery({ images = [], alt = "", fallback }) {
  const [active, setActive] = useState(0);

  const imgs = images.length ? images : (fallback ? [{ url: fallback }] : []);
  const total = imgs.length;

  const prev = useCallback(() => setActive((i) => (i - 1 + total) % total), [total]);
  const next = useCallback(() => setActive((i) => (i + 1) % total), [total]);

  if (!total) return null;

  const mainSrc = imgs[active]?.url || fallback;

  return (
    <div className="overflow-hidden rounded-lg border border-[var(--hw-border-default)] bg-[var(--hw-bg-card)]">
      {/* Main image */}
      <div className="relative aspect-[16/9] w-full select-none">
        <Image
          key={mainSrc}
          src={mainSrc}
          alt={alt}
          fill
          priority
          sizes="(max-width: 1024px) 100vw, 66vw"
          className="object-cover"
        />

        {/* Prev / Next arrows — only when more than one image */}
        {total > 1 && (
          <>
            <button
              onClick={prev}
              aria-label="Previous image"
              className="absolute left-3 top-1/2 -translate-y-1/2 flex h-9 w-9 items-center justify-center rounded-full bg-black/50 text-white backdrop-blur-sm transition hover:bg-black/75"
            >
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="h-5 w-5">
                <path fillRule="evenodd" d="M12.79 5.23a.75.75 0 01-.02 1.06L8.832 10l3.938 3.71a.75.75 0 11-1.04 1.08l-4.5-4.25a.75.75 0 010-1.08l4.5-4.25a.75.75 0 011.06.02z" clipRule="evenodd" />
              </svg>
            </button>
            <button
              onClick={next}
              aria-label="Next image"
              className="absolute right-3 top-1/2 -translate-y-1/2 flex h-9 w-9 items-center justify-center rounded-full bg-black/50 text-white backdrop-blur-sm transition hover:bg-black/75"
            >
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="h-5 w-5">
                <path fillRule="evenodd" d="M7.21 14.77a.75.75 0 01.02-1.06L11.168 10 7.23 6.29a.75.75 0 111.04-1.08l4.5 4.25a.75.75 0 010 1.08l-4.5 4.25a.75.75 0 01-1.06-.02z" clipRule="evenodd" />
              </svg>
            </button>

            {/* Counter badge */}
            <span className="absolute bottom-3 right-3 rounded-full bg-black/50 px-2.5 py-0.5 text-xs font-bold text-white backdrop-blur-sm">
              {active + 1} / {total}
            </span>
          </>
        )}
      </div>

      {/* Thumbnail strip — only when more than one image */}
      {total > 1 && (
        <div className="grid grid-cols-4 gap-2 border-t border-[var(--hw-border-subtle)] p-3 sm:grid-cols-6 md:grid-cols-8">
          {imgs.map((item, i) => (
            <button
              key={item.publicId || item.url || i}
              onClick={() => setActive(i)}
              className={`relative aspect-[16/10] overflow-hidden rounded-md transition ${
                i === active
                  ? "ring-2 ring-[var(--hw-orange)] ring-offset-1"
                  : "opacity-60 hover:opacity-100"
              }`}
            >
              <Image
                src={item.url}
                alt=""
                fill
                sizes="120px"
                className="object-cover"
              />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
