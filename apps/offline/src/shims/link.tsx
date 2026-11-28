import type { AnchorHTMLAttributes, ReactNode } from "react";

/**
 * Reemplazo de next/link para el cliente sin conexión. Las rutas internas ("/algo") se convierten
 * en rutas hash ("#/algo") porque la app se sirve desde archivos locales.
 */
export default function Link({
  href,
  children,
  ...rest
}: AnchorHTMLAttributes<HTMLAnchorElement> & { href: string; children?: ReactNode }) {
  const to = href.startsWith("/") ? `#${href}` : href;
  return (
    <a href={to} {...rest}>
      {children}
    </a>
  );
}
