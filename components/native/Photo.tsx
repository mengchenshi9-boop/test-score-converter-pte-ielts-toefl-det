import { imageDerivatives } from "@/lib/images";

type PhotoProps = {
  src: string;
  alt: string;
  caption?: string;
  eager?: boolean;
  sizes?: string;
};

// The site's own raster pictures, served in the AVIF/WebP the prebuild cut,
// falling back to the original. The design cuts photos square (no radius)
// and keeps captions at 13px in the muted tone.
export function Photo({ src, alt, caption, eager, sizes }: PhotoProps) {
  const derived = imageDerivatives(src);
  return (
    <figure className="photo">
      {derived ? (
        <picture>
          {derived.sources.map((source) => (
            <source key={source.type} type={source.type} srcSet={source.srcSet} sizes={sizes ?? "(max-width: 900px) 92vw, 420px"} />
          ))}
          <img
            src={src}
            alt={alt}
            width={derived.width}
            height={derived.height}
            loading={eager ? "eager" : "lazy"}
            decoding="async"
            fetchPriority={eager ? "high" : undefined}
          />
        </picture>
      ) : (
        <img src={src} alt={alt} loading={eager ? "eager" : "lazy"} decoding="async" fetchPriority={eager ? "high" : undefined} />
      )}
      {caption ? <figcaption>{caption}{" "}</figcaption> : null}
    </figure>
  );
}
