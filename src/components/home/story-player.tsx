"use client";

import { Dialog as DialogPrimitive } from "@base-ui/react/dialog";
import { getStandardRoute } from "@shopify/hydrogen";
import {
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useRef, useState, type KeyboardEvent, type ReactNode } from "react";

import { Dialog, DialogPortal, DialogTitle } from "@/components/ui/dialog";
import type { Story } from "@/lib/catalog/content";
import { formatPrice } from "@/lib/money";
import { routeTemplates } from "@/lib/route-templates";
import { cn } from "@/lib/utils";

interface StoryPlayerProps {
  stories: Story[];
  /** The playing story; null when the player is closed. */
  index: number | null;
  onIndexChange: (index: number) => void;
  onClose: () => void;
}

/** Full-screen player: progress bars, tap zones, arrow keys, product link. */
export function StoryPlayer({
  stories,
  index,
  onIndexChange,
  onClose,
}: StoryPlayerProps) {
  const [muted, setMuted] = useState(true);

  function move(target: number) {
    if (target < 0) return;
    if (target >= stories.length) onClose();
    else onIndexChange(target);
  }

  return (
    <Dialog open={index !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogPortal>
        <DialogPrimitive.Popup className="fixed inset-0 z-50 flex items-center justify-center bg-black text-white outline-none sm:bg-black/90">
          {index !== null ? (
            <StoryStage
              // A new story starts with a fresh video, progress and pause state.
              key={stories[index].id}
              story={stories[index]}
              index={index}
              count={stories.length}
              muted={muted}
              onMutedChange={setMuted}
              onMove={move}
              onClose={onClose}
            />
          ) : null}
        </DialogPrimitive.Popup>
      </DialogPortal>
    </Dialog>
  );
}

function StoryStage({
  story,
  index,
  count,
  muted,
  onMutedChange,
  onMove,
  onClose,
}: {
  story: Story;
  index: number;
  count: number;
  muted: boolean;
  onMutedChange: (muted: boolean) => void;
  onMove: (index: number) => void;
  onClose: () => void;
}) {
  const video = useRef<HTMLVideoElement>(null);
  const bar = useRef<HTMLSpanElement>(null);
  const [paused, setPaused] = useState(false);
  const { product } = story;

  function togglePlay() {
    const element = video.current;
    if (!element) return;
    if (element.paused) element.play().catch(() => {});
    else element.pause();
  }

  function onKeyDown(event: KeyboardEvent) {
    if (event.key === "ArrowLeft") onMove(index - 1);
    else if (event.key === "ArrowRight") onMove(index + 1);
  }

  return (
    <div
      onKeyDown={onKeyDown}
      className="relative h-dvh w-full sm:aspect-[9/16] sm:h-[min(92dvh,860px)] sm:w-auto"
    >
      <div className="relative size-full overflow-hidden bg-black sm:rounded-3xl">
        <video
          ref={video}
          src={story.videoUrl}
          poster={story.poster ?? undefined}
          muted={muted}
          autoPlay
          playsInline
          onPlay={() => setPaused(false)}
          onPause={(event) => setPaused(!event.currentTarget.ended)}
          onEnded={() => onMove(index + 1)}
          // Written straight to the DOM: no re-render several times a second.
          onTimeUpdate={(event) => {
            const { currentTime, duration } = event.currentTarget;
            if (bar.current && duration)
              bar.current.style.width = `${(currentTime / duration) * 100}%`;
          }}
          className="size-full object-cover"
        />
        {/* Tap zones for touch and mouse; the labelled buttons do the same. */}
        <div aria-hidden="true" className="absolute inset-0 flex">
          <span className="w-[30%]" onClick={() => onMove(index - 1)} />
          <span className="flex-1" onClick={togglePlay} />
          <span className="w-[30%]" onClick={() => onMove(index + 1)} />
        </div>

        <div className="absolute inset-x-0 top-0 bg-linear-to-b from-black/60 to-transparent p-4 pb-10">
          <div aria-hidden="true" className="flex gap-1">
            {Array.from({ length: count }, (_, position) => (
              <span
                key={position}
                className="h-0.5 flex-1 overflow-hidden rounded-full bg-white/35"
              >
                <span
                  ref={position === index ? bar : undefined}
                  className="block h-full bg-white"
                  style={{ width: position < index ? "100%" : "0%" }}
                />
              </span>
            ))}
          </div>
          <div className="mt-3 flex items-center gap-1">
            <DialogTitle className="min-w-0 flex-1 truncate text-sm font-bold">
              {story.title}
              <span className="sr-only">{`, video ${index + 1} of ${count}`}</span>
            </DialogTitle>
            <PlayerButton
              label={paused ? "Play" : "Pause"}
              onClick={togglePlay}
            >
              {paused ? <Play /> : <Pause />}
            </PlayerButton>
            <PlayerButton
              label={muted ? "Turn sound on" : "Turn sound off"}
              onClick={() => onMutedChange(!muted)}
            >
              {muted ? <VolumeX /> : <Volume2 />}
            </PlayerButton>
            <PlayerButton label="Close video" onClick={onClose}>
              <X />
            </PlayerButton>
          </div>
        </div>

        {product ? (
          <Link
            href={getStandardRoute(routeTemplates, "product", {
              productHandle: product.handle,
            })}
            onClick={onClose}
            className="bg-paper text-espresso focus-visible:ring-ring absolute inset-x-4 bottom-4 flex items-center gap-3 rounded-2xl p-2 pr-4 outline-none focus-visible:ring-2"
          >
            <span className="bg-secondary relative size-14 shrink-0 overflow-hidden rounded-xl">
              {product.featuredImage ? (
                <Image
                  src={product.featuredImage.url}
                  alt=""
                  fill
                  sizes="56px"
                  className="object-cover"
                />
              ) : null}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-bold">
                {product.title}
              </span>
              <span className="text-muted-foreground block text-sm">
                From {formatPrice(product.priceRange.minVariantPrice)}
              </span>
            </span>
            <span className="text-sm font-bold underline underline-offset-4">
              Shop
            </span>
          </Link>
        ) : null}
      </div>
      <PlayerButton
        label="Previous video"
        disabled={index === 0}
        onClick={() => onMove(index - 1)}
        className="absolute top-1/2 -left-16 hidden -translate-y-1/2 bg-white/15 sm:flex"
      >
        <ChevronLeft />
      </PlayerButton>
      <PlayerButton
        label="Next video"
        disabled={index === count - 1}
        onClick={() => onMove(index + 1)}
        className="absolute top-1/2 -right-16 hidden -translate-y-1/2 bg-white/15 sm:flex"
      >
        <ChevronRight />
      </PlayerButton>
    </div>
  );
}

function PlayerButton({
  label,
  disabled,
  onClick,
  className,
  children,
}: {
  label: string;
  disabled?: boolean;
  onClick: () => void;
  className?: string;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className={cn(
        "flex size-11 shrink-0 items-center justify-center rounded-full outline-none hover:bg-white/20 focus-visible:ring-2 focus-visible:ring-white disabled:opacity-30 [&_svg]:size-5",
        className,
      )}
    >
      {children}
    </button>
  );
}
