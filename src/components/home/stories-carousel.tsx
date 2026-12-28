"use client";

import { Play } from "lucide-react";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";

import { StoryPlayer } from "@/components/home/story-player";
import { CarouselArrows } from "@/components/shared/carousel-arrows";
import { SectionHeading } from "@/components/shared/section-heading";
import { useCarousel } from "@/hooks/use-carousel";
import type { Story } from "@/lib/catalog/content";

interface StoriesCarouselProps {
  stories: Story[];
  headingId: string;
  title: string;
  description: string | null;
}

export function StoriesCarousel({
  stories,
  headingId,
  title,
  description,
}: StoriesCarouselProps) {
  const { ref, index, snapCount, prev, next } = useCarousel({
    align: "start",
    containScroll: "trimSnaps",
  });
  const [open, setOpen] = useState<number | null>(null);

  return (
    <>
      <SectionHeading
        id={headingId}
        title={title}
        description={description}
        action={
          snapCount > 1 ? (
            <CarouselArrows
              index={index}
              count={snapCount}
              onPrev={prev}
              onNext={next}
            />
          ) : null
        }
      />
      <div ref={ref} className="mt-8">
        <ul className="-ml-4 flex touch-pan-y touch-pinch-zoom">
          {stories.map((story, position) => (
            <li
              key={story.id}
              className="min-w-0 shrink-0 grow-0 basis-[62%] pl-4 sm:basis-[36%] lg:basis-[22%]"
            >
              <button
                type="button"
                aria-haspopup="dialog"
                aria-label={`Play video: ${story.title}`}
                onClick={() => setOpen(position)}
                className="group rounded-card bg-espresso focus-visible:ring-ring relative block aspect-[9/16] w-full overflow-hidden text-left outline-none focus-visible:ring-2 focus-visible:ring-offset-2"
              >
                <StoryPreview story={story} />
                <span className="absolute inset-x-0 bottom-0 bg-linear-to-t from-black/70 to-transparent px-4 pt-16 pb-4 text-base font-bold text-white">
                  {story.title}
                </span>
                <span className="bg-paper/90 text-espresso absolute top-3 right-3 flex size-9 items-center justify-center rounded-full transition-transform group-hover:scale-110">
                  <Play aria-hidden="true" className="size-4 fill-current" />
                </span>
              </button>
            </li>
          ))}
        </ul>
      </div>
      <StoryPlayer
        stories={stories}
        index={open}
        onIndexChange={setOpen}
        onClose={() => setOpen(null)}
      />
    </>
  );
}

/** Poster first; the muted clip loads and plays only while on screen. */
function StoryPreview({ story }: { story: Story }) {
  const video = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const element = video.current;
    if (!element) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        // Playback can be refused (battery saver): the poster stays.
        if (entry.isIntersecting) element.play().catch(() => {});
        else element.pause();
      },
      { threshold: 0.4 },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return (
    <>
      {story.poster ? (
        <Image
          src={story.poster}
          alt=""
          fill
          sizes="(min-width: 1024px) 22vw, (min-width: 640px) 36vw, 62vw"
          draggable={false}
          className="object-cover"
        />
      ) : null}
      <video
        ref={video}
        src={story.previewUrl}
        muted
        loop
        playsInline
        preload="none"
        aria-hidden="true"
        tabIndex={-1}
        className="absolute inset-0 size-full object-cover"
      />
    </>
  );
}
