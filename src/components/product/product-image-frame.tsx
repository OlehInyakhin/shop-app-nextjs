import Image from "next/image";

interface ProductImageFrameProps {
  image: { url: string; altText: string | null } | null | undefined;
  title: string;
}

/** The main PDP image (LCP), shared by the static preview and the gallery. */
export function ProductImageFrame({ image, title }: ProductImageFrameProps) {
  if (!image) {
    return (
      <div className="bg-secondary rounded-card text-muted-foreground flex aspect-square items-center justify-center text-sm">
        No image
      </div>
    );
  }

  return (
    <div className="bg-secondary rounded-card relative aspect-square overflow-hidden">
      <Image
        key={image.url}
        src={image.url}
        alt={image.altText || title}
        fill
        preload
        loading="eager"
        fetchPriority="high"
        sizes="(min-width: 1280px) 46vw, (min-width: 1024px) 52vw, 100vw"
        className="object-cover"
      />
    </div>
  );
}
