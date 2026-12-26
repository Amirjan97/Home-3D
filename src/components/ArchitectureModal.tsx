import React from 'react';
import { X } from 'lucide-react';
import type { HouseBlueprint } from '../game/types';

interface ArchitectureModalProps {
  open: boolean;
  blueprint: HouseBlueprint;
  currentZoneId: string;
  onClose: () => void;
}

export const ArchitectureModal: React.FC<ArchitectureModalProps> = ({
  open,
  blueprint,
  currentZoneId,
  onClose,
}) => {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-4"
      style={{ backgroundColor: 'rgba(12, 13, 16, 0.72)' }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="arch-modal-title"
    >
      <div className="w-full max-w-2xl max-h-[86vh] overflow-y-auto rounded-2xl bg-[#1c1f24] border border-white/12 shadow-2xl p-6 text-[#f4f1ea]">
        <div className="flex items-start justify-between gap-4 mb-5">
          <div>
            <h2 id="arch-modal-title" className="text-lg font-semibold tracking-tight">
              Пайплайн переноса вашего дома без Blender
            </h2>
            <p className="text-xs text-[#b5b0a6] mt-1">
              Как превратить обычные фотографии и план комнат в чистую уютную 3D-диораму
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Закрыть руководство"
            className="p-2 rounded-lg text-[#b5b0a6] hover:text-white hover:bg-white/8 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Live Rooms from Current Blueprint */}
        <div className="mb-6 pb-5 border-b border-white/10">
          <h3 className="text-sm font-semibold text-[#f4f1ea] mb-2.5">
            Комнаты и зоны текущей схемы («{blueprint.name}»)
          </h3>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
            {blueprint.rooms.map((room) => {
              const isCurrent = room.id === currentZoneId;
              return (
                <div
                  key={room.id}
                  className={`rounded-lg p-2.5 border ${
                    isCurrent
                      ? 'bg-[#2a2722] border-[#e59a54]/60'
                      : 'bg-[#22262c] border-white/10'
                  }`}
                >
                  <div className="flex items-center gap-1.5">
                    <span
                      className="w-2.5 h-2.5 rounded-sm border border-white/25 shrink-0"
                      style={{ backgroundColor: room.wallColor }}
                    />
                    <span className="text-xs font-semibold text-[#f4f1ea] truncate">
                      {room.name}
                    </span>
                  </div>
                  <div className="text-[11px] text-[#a8a399] mt-1">
                    {isCurrent ? 'Вы здесь' : room.floorStyle}
                  </div>
                </div>
              );
            })}
            <div
              className={`rounded-lg p-2.5 border ${
                currentZoneId === 'terrace'
                  ? 'bg-[#2a2722] border-[#e59a54]/60'
                  : 'bg-[#22262c] border-white/10'
              }`}
            >
              <div className="text-xs font-semibold text-[#f4f1ea]">Терраса</div>
              <div className="text-[11px] text-[#a8a399] mt-1">
                {currentZoneId === 'terrace' ? 'Вы здесь' : 'Входная зона'}
              </div>
            </div>
            <div
              className={`rounded-lg p-2.5 border ${
                currentZoneId === 'yard'
                  ? 'bg-[#2a2722] border-[#e59a54]/60'
                  : 'bg-[#22262c] border-white/10'
              }`}
            >
              <div className="text-xs font-semibold text-[#f4f1ea]">Двор и сад</div>
              <div className="text-[11px] text-[#a8a399] mt-1">
                {currentZoneId === 'yard' ? 'Вы здесь' : 'Лето / Зима'}
              </div>
            </div>
          </div>
        </div>

        {/* 3-Step No-Blender Pipeline */}
        <div className="space-y-4 text-sm text-[#d4cfc5] leading-relaxed">
          <div>
            <h3 className="text-sm font-semibold text-white mb-1">
              1. Модульная JSON-схема дома (HouseBlueprint)
            </h3>
            <p className="text-xs sm:text-sm text-[#c7c2b8]">
              Весь дом описывается лёгким читаемым файлом:{' '}
              <strong className="text-white">комнаты, цвета стен, тип полов, двери, мебель и рамки для фото</strong>.
              Из этой схемы движок автоматически строит чистые 3D-стены с честным срезом (cutaway),
              коллизии и интерактивные объекты — без артефактов и «поплывших» углов.
            </p>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-white mb-1">
              2. Импорт обычных фото и наброска плана прямо в браузере
            </h3>
            <p className="text-xs sm:text-sm text-[#c7c2b8]">
              Откройте кнопку <strong className="text-white">«Мой дом»</strong> на нижней панели и
              загрузите 1–5 фотографий комнат или набросок планировки. Встроенный ИИ-анализатор
              извлечёт палитру фасада, крыши, стен, покрытий пола и оттенков мебели и сразу обновит
              3D-дом.
            </p>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-white mb-1">
              3. Узнаваемые детали: ваши реальные фото на стенах и за окном
            </h3>
            <p className="text-xs sm:text-sm text-[#c7c2b8]">
              Во вкладке <strong className="text-white">«Фото на стены и окно»</strong> вы можете
              повесить настоящие фотографии в 3D-рамки гостиной и спальни и поставить реальный вид из
              окна вашего участка — так стилизованный дом ощущается по-настоящему вашим, но остаётся
              лёгким и живым со сменой дня, вечера и времён года.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
