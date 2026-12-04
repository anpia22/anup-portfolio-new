/* eslint-disable @next/next/no-img-element -- static export, screenshots are already sized and WebP */
/** A screenshot of the live site, linked to it. The text button below it is the accessible link, so this one is skipped by keyboards and screen readers. */
export default function ProjectShot({ src, alt, href }: { src: string; alt: string; href: string }) {
  return (
    <a className="shot" href={href} target="_blank" rel="noopener noreferrer" tabIndex={-1} aria-hidden="true">
      <img src={src} alt={alt} width={880} height={385} loading="lazy" decoding="async" />
    </a>
  );
}
