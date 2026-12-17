import { useEffect, useRef } from 'react';
import L from 'leaflet';
import { useMap } from 'react-leaflet';

const PAN_STEP_PX = 180;
const NAGPUR_CENTER = [21.1458, 79.0882];
const CITY_ZOOM = 12;

export function MapPanControl() {
  const map = useMap();
  const containerRef = useRef(null);

  useEffect(() => {
    if (!containerRef.current) return;
    L.DomEvent.disableClickPropagation(containerRef.current);
    L.DomEvent.disableScrollPropagation(containerRef.current);
  }, []);

  const btnClass =
    'flex h-7 w-7 items-center justify-center rounded border border-slate-400/70 bg-white/85 text-xs font-bold text-slate-800 shadow-sm backdrop-blur-[1px] hover:bg-white active:bg-slate-200';

  return (
    <div
      ref={containerRef}
      style={{ position: 'absolute', bottom: '26px', right: '10px', zIndex: 1000 }}
      className="pointer-events-auto bg-transparent"
    >
      <div className="grid grid-cols-3 gap-1 bg-transparent">
        <div />
        <button
          type="button"
          title="Move up"
          onClick={() => map.panBy([0, -PAN_STEP_PX])}
          className={btnClass}
        >
          ↑
        </button>
        <div />
        <button
          type="button"
          title="Move left"
          onClick={() => map.panBy([-PAN_STEP_PX, 0])}
          className={btnClass}
        >
          ←
        </button>
        <button
          type="button"
          title="Center on Nagpur city"
          onClick={() => map.setView(NAGPUR_CENTER, CITY_ZOOM)}
          className={btnClass}
        >
          ⌖
        </button>
        <button
          type="button"
          title="Move right"
          onClick={() => map.panBy([PAN_STEP_PX, 0])}
          className={btnClass}
        >
          →
        </button>
        <div />
        <button
          type="button"
          title="Move down"
          onClick={() => map.panBy([0, PAN_STEP_PX])}
          className={btnClass}
        >
          ↓
        </button>
        <div />
      </div>
    </div>
  );
}
