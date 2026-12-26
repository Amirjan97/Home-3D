import React from 'react';

interface PauseModalProps {
  open: boolean;
  zoneName: string;
  onResume: () => void;
  onOpenStudio: () => void;
  onBackToTitle: () => void;
}

export const PauseModal: React.FC<PauseModalProps> = ({
  open,
  zoneName,
  onResume,
  onOpenStudio,
  onBackToTitle,
}) => {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-4"
      style={{ backgroundColor: 'rgba(12, 13, 16, 0.74)' }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="pause-modal-title"
    >
      <div className="w-full max-w-sm rounded-2xl bg-[#1c1f24] border border-white/12 shadow-2xl p-6 text-[#f4f1ea]">
        <h2 id="pause-modal-title" className="text-xl font-semibold tracking-tight">
          Пауза
        </h2>
        <p className="text-xs text-[#b5b0a6] mt-1 mb-5">
          Текущая зона: <span className="text-[#f4f1ea]">{zoneName}</span>
        </p>

        <div className="flex flex-col gap-2.5">
          <button
            type="button"
            onClick={onResume}
            className="w-full py-2.5 px-4 rounded-lg bg-[#d9823b] hover:bg-[#e5924c] text-[#171614] font-semibold text-sm transition-colors cursor-pointer"
          >
            Продолжить прогулку
          </button>
          <button
            type="button"
            onClick={() => {
              onResume();
              onOpenStudio();
            }}
            className="w-full py-2.5 px-4 rounded-lg bg-[#282c33] hover:bg-[#323740] text-[#f4f1ea] font-medium text-sm border border-white/10 transition-colors cursor-pointer"
          >
            Мой дом (фото и схема)
          </button>
          <button
            type="button"
            onClick={onBackToTitle}
            className="w-full py-2.5 px-4 rounded-lg bg-transparent hover:bg-white/6 text-[#c7c2b8] hover:text-white font-medium text-sm border border-white/8 transition-colors cursor-pointer"
          >
            На главный экран
          </button>
        </div>
      </div>
    </div>
  );
};
