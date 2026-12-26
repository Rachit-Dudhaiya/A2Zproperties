import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import useEmblaCarousel from "embla-carousel-react";
import Autoplay from "embla-carousel-autoplay";
import { ChevronLeft, ChevronRight, X, ZoomIn, ZoomOut } from "lucide-react";

export interface LightboxImage {
  id: string;
  url: string;
  alt: string;
}

export interface ImageLightboxProps {
  title: string;
  images: LightboxImage[];
  initialIndex: number;
  isOpen: boolean;
  onClose: () => void;
  enableAutoplay?: boolean;
}

const MIN_ZOOM = 1;
const MAX_ZOOM = 3;
const ZOOM_STEP = 0.5;

const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max);

export const ImageLightbox: React.FC<ImageLightboxProps> = ({
  title,
  images,
  initialIndex,
  isOpen,
  onClose,
  enableAutoplay = false,
}) => {
  const safeInitialIndex = useMemo(() => {
    if (!images.length) return 0;
    return clamp(initialIndex, 0, images.length - 1);
  }, [initialIndex, images.length]);

  const [currentIndex, setCurrentIndex] = useState<number>(safeInitialIndex);
  const [zoom, setZoom] = useState<number>(MIN_ZOOM);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isDraggingPan, setIsDraggingPan] = useState<boolean>(false);

  const zoomRef = useRef<number>(MIN_ZOOM);
  zoomRef.current = zoom;

  const panDragStartRef = useRef<{ x: number; y: number; panX: number; panY: number } | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const lastTapRef = useRef<{ time: number; x: number; y: number }>({ time: 0, x: 0, y: 0 });

  const autoplayPlugin = useMemo(
    () =>
      enableAutoplay
        ? [
            Autoplay({
              delay: 3500,
              stopOnInteraction: true,
              stopOnMouseEnter: true,
            }),
          ]
        : [],
    [enableAutoplay]
  );

  const [mainViewportRef, mainApi] = useEmblaCarousel(
    {
      loop: true,
      startIndex: safeInitialIndex,
      watchDrag: () => zoomRef.current === MIN_ZOOM,
    },
    autoplayPlugin
  );

  const [thumbsViewportRef, thumbsApi] = useEmblaCarousel({
    containScroll: "keepSnaps",
    dragFree: true,
  });

  const resetZoom = useCallback(() => {
    setZoom(MIN_ZOOM);
    setPan({ x: 0, y: 0 });
    setIsDraggingPan(false);
    panDragStartRef.current = null;
  }, []);

  // Lock background body scroll while modal is open
  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [isOpen]);

  // Sync initialIndex whenever modal opens or initialIndex changes
  useEffect(() => {
    if (!isOpen) return;
    setCurrentIndex(safeInitialIndex);
    resetZoom();
    if (mainApi) {
      mainApi.scrollTo(safeInitialIndex, true);
    }
    if (thumbsApi) {
      thumbsApi.scrollTo(safeInitialIndex, true);
    }
  }, [isOpen, safeInitialIndex, mainApi, thumbsApi, resetZoom]);

  // Keep currentIndex, thumbnail strip, and zoom state synced with main carousel
  const handleSelect = useCallback(() => {
    if (!mainApi) return;
    const selected = mainApi.selectedScrollSnap();
    setCurrentIndex(selected);
    resetZoom();
    thumbsApi?.scrollTo(selected);
  }, [mainApi, thumbsApi, resetZoom]);

  useEffect(() => {
    if (!mainApi) return;
    mainApi.on("select", handleSelect);
    mainApi.on("reInit", handleSelect);
    return () => {
      mainApi.off("select", handleSelect);
      mainApi.off("reInit", handleSelect);
    };
  }, [mainApi, handleSelect]);

  const scrollPrev = useCallback(() => {
    mainApi?.scrollPrev();
  }, [mainApi]);

  const scrollNext = useCallback(() => {
    mainApi?.scrollNext();
  }, [mainApi]);

  const handleThumbClick = useCallback(
    (index: number) => {
      mainApi?.scrollTo(index);
    },
    [mainApi]
  );

  const handleZoomIn = useCallback(() => {
    setZoom((prev) => clamp(+(prev + ZOOM_STEP).toFixed(2), MIN_ZOOM, MAX_ZOOM));
  }, []);

  const handleZoomOut = useCallback(() => {
    setZoom((prev) => {
      const next = clamp(+(prev - ZOOM_STEP).toFixed(2), MIN_ZOOM, MAX_ZOOM);
      if (next === MIN_ZOOM) {
        setPan({ x: 0, y: 0 });
      }
      return next;
    });
  }, []);

  const toggleDoubleZoom = useCallback(() => {
    setZoom((prev) => {
      if (prev > MIN_ZOOM) {
        setPan({ x: 0, y: 0 });
        return MIN_ZOOM;
      }
      return 2;
    });
  }, []);

  // Desktop keyboard shortcuts: Escape, ArrowLeft, ArrowRight
  useEffect(() => {
    if (!isOpen) return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        scrollPrev();
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        scrollNext();
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, onClose, scrollPrev, scrollNext]);

  // Clamp pan within stage bounds based on current zoom
  const clampPan = useCallback(
    (nextX: number, nextY: number, activeZoom: number) => {
      if (!stageRef.current || activeZoom <= MIN_ZOOM) return { x: 0, y: 0 };
      const rect = stageRef.current.getBoundingClientRect();
      const maxX = Math.max(0, (rect.width * (activeZoom - 1)) / 2);
      const maxY = Math.max(0, (rect.height * (activeZoom - 1)) / 2);
      return {
        x: clamp(nextX, -maxX, maxX),
        y: clamp(nextY, -maxY, maxY),
      };
    },
    []
  );

  // Panning when zoomed > 1x (desktop mouse & mobile single-finger drag)
  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (zoom <= MIN_ZOOM) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    setIsDraggingPan(true);
    panDragStartRef.current = {
      x: e.clientX,
      y: e.clientY,
      panX: pan.x,
      panY: pan.y,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDraggingPan || !panDragStartRef.current || zoom <= MIN_ZOOM) return;
    const dx = e.clientX - panDragStartRef.current.x;
    const dy = e.clientY - panDragStartRef.current.y;
    setPan(clampPan(panDragStartRef.current.panX + dx, panDragStartRef.current.panY + dy, zoom));
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDraggingPan) return;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    setIsDraggingPan(false);
    panDragStartRef.current = null;
  };

  // Mobile double-tap toggle between 1x and 2x
  const handleTouchEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    if (e.changedTouches.length !== 1) return;
    const touch = e.changedTouches[0];
    const now = Date.now();
    const dt = now - lastTapRef.current.time;
    const dist = Math.hypot(touch.clientX - lastTapRef.current.x, touch.clientY - lastTapRef.current.y);

    if (dt > 0 && dt < 300 && dist < 24) {
      e.preventDefault();
      lastTapRef.current = { time: 0, x: 0, y: 0 };
      toggleDoubleZoom();
      return;
    }

    lastTapRef.current = { time: now, x: touch.clientX, y: touch.clientY };
  };

  if (!isOpen || images.length === 0) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex flex-col bg-black/95 text-white select-none backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label={`${title} image gallery`}
    >
      {/* Top Bar */}
      <header className="flex items-center justify-between gap-3 px-3 py-3 sm:px-6 border-b border-white/10 bg-black/60 shrink-0 z-20">
        <div className="flex items-center gap-2.5 min-w-0">
          <h2 className="text-sm sm:text-base font-semibold truncate">{title}</h2>
          <span className="shrink-0 rounded-full bg-white/15 px-2.5 py-0.5 text-xs font-mono font-medium text-white/90">
            {currentIndex + 1} / {images.length}
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {/* Desktop Zoom Controls */}
          <div className="hidden sm:flex items-center gap-1 rounded-full bg-white/10 px-2 py-1 border border-white/10">
            <button
              type="button"
              onClick={handleZoomOut}
              disabled={zoom <= MIN_ZOOM}
              aria-label="Zoom out"
              title="Zoom out"
              className="p-1.5 rounded-full hover:bg-white/15 disabled:opacity-40 disabled:pointer-events-none transition-colors"
            >
              <ZoomOut className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={resetZoom}
              aria-label="Reset zoom to 100%"
              title="Reset zoom (100%)"
              className="min-w-[3.25rem] px-1.5 py-0.5 rounded-full text-xs font-mono font-medium hover:bg-white/15 transition-colors text-center"
            >
              {Math.round(zoom * 100)}%
            </button>

            <button
              type="button"
              onClick={handleZoomIn}
              disabled={zoom >= MAX_ZOOM}
              aria-label="Zoom in"
              title="Zoom in"
              className="p-1.5 rounded-full hover:bg-white/15 disabled:opacity-40 disabled:pointer-events-none transition-colors"
            >
              <ZoomIn className="h-4 w-4" />
            </button>
          </div>

          {/* Close Button (All devices) */}
          <button
            type="button"
            onClick={onClose}
            aria-label="Close gallery"
            title="Close (Esc)"
            className="p-2 rounded-full bg-white/10 hover:bg-white/20 active:scale-95 transition-all focus:outline-none focus:ring-2 focus:ring-white/60"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
      </header>

      {/* Main Image Area (Embla Main Carousel) */}
      <div ref={stageRef} className="relative flex-1 min-h-0 w-full overflow-hidden">
        <div
          ref={mainViewportRef}
          className="h-full w-full overflow-hidden"
          onTouchEnd={handleTouchEnd}
        >
          <div className="flex h-full">
            {images.map((image, index) => {
              const isActive = index === currentIndex;
              return (
                <div
                  key={image.id}
                  className="flex-[0_0_100%] min-w-0 h-full flex items-center justify-center p-0 sm:p-6 overflow-hidden"
                  onDoubleClick={toggleDoubleZoom}
                  onPointerDown={isActive ? handlePointerDown : undefined}
                  onPointerMove={isActive ? handlePointerMove : undefined}
                  onPointerUp={isActive ? handlePointerUp : undefined}
                  onPointerCancel={isActive ? handlePointerUp : undefined}
                  style={{
                    touchAction: isActive && zoom > MIN_ZOOM ? "none" : "pan-y",
                    cursor: isActive && zoom > MIN_ZOOM ? (isDraggingPan ? "grabbing" : "grab") : "default",
                  }}
                >
                  <img
                    src={image.url}
                    alt={image.alt}
                    draggable={false}
                    loading={Math.abs(index - currentIndex) <= 1 ? "eager" : "lazy"}
                    decoding="async"
                    className="object-contain max-h-full max-w-full select-none"
                    style={
                      isActive
                        ? {
                            transform: `translate3d(${pan.x}px, ${pan.y}px, 0) scale(${zoom})`,
                            transition: isDraggingPan ? "none" : "transform 180ms cubic-bezier(0.2, 0, 0.2, 1)",
                          }
                        : undefined
                    }
                  />
                </div>
              );
            })}
          </div>
        </div>

        {/* Desktop Edge Navigation Arrows */}
        {images.length > 1 && (
          <>
            <button
              type="button"
              onClick={scrollPrev}
              aria-label="Previous image"
              title="Previous (Left arrow)"
              className="hidden sm:flex items-center justify-center absolute left-4 top-1/2 -translate-y-1/2 h-11 w-11 rounded-full bg-black/60 hover:bg-black/85 border border-white/20 text-white shadow-lg transition-all active:scale-95 z-20 focus:outline-none focus:ring-2 focus:ring-white/60"
            >
              <ChevronLeft className="h-6 w-6" />
            </button>

            <button
              type="button"
              onClick={scrollNext}
              aria-label="Next image"
              title="Next (Right arrow)"
              className="hidden sm:flex items-center justify-center absolute right-4 top-1/2 -translate-y-1/2 h-11 w-11 rounded-full bg-black/60 hover:bg-black/85 border border-white/20 text-white shadow-lg transition-all active:scale-95 z-20 focus:outline-none focus:ring-2 focus:ring-white/60"
            >
              <ChevronRight className="h-6 w-6" />
            </button>
          </>
        )}
      </div>

      {/* Bottom Thumbnail Strip (Second Embla Carousel) */}
      {images.length > 1 && (
        <div className="shrink-0 border-t border-white/10 bg-black/80 px-3 py-2.5 sm:px-6 z-20">
          <div ref={thumbsViewportRef} className="overflow-hidden w-full">
            <div className="flex gap-2">
              {images.map((image, index) => {
                const isActive = index === currentIndex;
                return (
                  <button
                    key={`thumb-${image.id}`}
                    type="button"
                    onClick={() => handleThumbClick(index)}
                    aria-label={`View image ${index + 1}`}
                    aria-current={isActive ? "true" : undefined}
                    className={`flex-[0_0_auto] h-12 w-16 sm:h-14 sm:w-20 rounded-lg overflow-hidden border-2 transition-all focus:outline-none focus:ring-2 focus:ring-white/70 ${
                      isActive
                        ? "border-white opacity-100"
                        : "border-transparent opacity-50 hover:opacity-80"
                    }`}
                  >
                    <img
                      src={image.url}
                      alt={image.alt}
                      width={80}
                      height={56}
                      draggable={false}
                      loading="lazy"
                      className="h-full w-full object-cover select-none"
                    />
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>,
    document.body
  );
};

export default ImageLightbox;
