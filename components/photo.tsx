/** Cloudinary hole browser onujayi format (AVIF/WebP) ar thik size-er chobi ane. */
export function photoUrl(src: string, width: number) {
  // Database-e purono placeholder logo save thakle notun logo dekhay
  if (src === "/images/logo.svg") return "/images/logo.webp";
  return src.replace(/^(https:\/\/res\.cloudinary\.com\/[^/]+\/image\/upload\/)(?=v\d+\/)/, `$1f_auto,q_auto,c_limit,w_${width}/`);
}

export function Photo({ src, width, alt = "", className, eager }: {
  src: string; width: number; alt?: string; className?: string; eager?: boolean;
}) {
  if (!src) return null;
  const small = photoUrl(src, width);
  const large = photoUrl(src, width * 2);
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={small} srcSet={large === small ? undefined : `${small} 1x, ${large} 2x`} alt={alt}
      loading={eager ? "eager" : "lazy"} decoding="async" className={className} />
  );
}
