import React from 'react';
import { Camera } from 'lucide-react';

interface TitleScreenProps {
  houseName: string;
  onStart: () => void;
  onOpenStudio: () => void;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  houseName,
  onStart,
  onOpenStudio,
}) => {
  return (
    <div className="fixed inset-0 z-20 pointer-events-none flex flex-col justify-between p-6 sm:p-10">
      {/* Upper-left architectural title lockup over live orbiting 3D diorama */}
      <div
        className="pointer-events-auto max-w-md rounded-2xl px-7 py-6 border border-white/12 shadow-2xl"
        style={{ backgroundColor: 'rgba(20, 22, 25, 0.84)' }}
      >
        <div className="flex items-center gap-4 mb-5">
          <svg
            viewBox="0 0 48 48"
            className="w-11 h-11 shrink-0"
            fill="none"
            aria-hidden="true"
          >
            <path
              d="M6 23L24 8L42 23"
              stroke="#e59a54"
              strokeWidth="2.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d="M11 20V39H37V20"
              stroke="#f4f1ea"
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <rect x="20" y="27" width="8" height="12" rx="1" stroke="#e59a54" strokeWidth="2.2" />
            <path d="M31 12V8.5H35V15.5" stroke="#f4f1ea" strokeWidth="2.2" strokeLinecap="round" />
          </svg>
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#f7f4ed] leading-tight">
              Мой Дом 3D
            </h1>
            <p className="text-sm text-[#c7c2b8] mt-0.5 truncate">{houseName}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            data-start="true"
            onClick={(e) => {
              e.currentTarget.blur();
              onStart();
            }}
            className="px-6 py-2.5 rounded-lg bg-[#d9823b] hover:bg-[#e5924c] active:scale-[0.99] text-[#171614] font-semibold text-sm transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            Войти в дом
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenStudio();
            }}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#2a2d33] hover:bg-[#343840] text-[#f4f1ea] font-medium text-sm border border-white/10 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Camera className="w-4 h-4 text-[#e59a54]" aria-hidden="true" />
            Создать мой дом
          </button>
        </div>
      </div>

      {/* Subtle flat control hint at bottom margin */}
      <div className="flex justify-center">
        <p
          className="text-xs sm:text-sm text-[#f4f1ea] px-4 py-1.5 rounded-lg tracking-wide text-center"
          style={{
            backgroundColor: 'rgba(20, 22, 25, 0.72)',
            textShadow: '0 1px 2px rgba(0,0,0,0.6)',
          }}
        >
          WASD / Клик по полу — ходьба · 1 2 3 — камеры · E — двери и объекты · M — звук
        </p>
      </div>
    </div>
  );
};
