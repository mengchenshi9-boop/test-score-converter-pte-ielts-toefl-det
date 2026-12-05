/* One responsive photo: the build ships avif/webp variants in
   public/images/derived/ at three widths, with the original jpg as the
   <img> fallback and its intrinsic size so the page never shifts. */
export function ResponsivePhoto({
  base,
  width,
  height,
  alt,
  loading = "lazy",
  sizes = "(max-width: 900px) 92vw, 420px",
}: {
  base: string;
  width: number;
  height: number;
  alt: string;
  loading?: "lazy" | "eager";
  sizes?: string;
}) {
  const srcSet = (ext: string) =>
    [480, 960, 1440]
      .map((w) => `/images/derived/${base}.w${w}.${ext} ${w}w`)
      .join(", ");
  return (
    <picture>
      <source type="image/avif" srcSet={srcSet("avif")} sizes={sizes} />
      <source type="image/webp" srcSet={srcSet("webp")} sizes={sizes} />
      <img
        src={`/images/${base}.jpg`}
        alt={alt}
        width={width}
        height={height}
        loading={loading}
        decoding="async"
      />
    </picture>
  );
}
