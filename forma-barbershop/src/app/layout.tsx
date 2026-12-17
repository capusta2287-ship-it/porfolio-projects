import "@fontsource-variable/manrope";
import "@fontsource/cormorant-garamond/500.css";
import "@fontsource/cormorant-garamond/500-italic.css";
import "@/styles/base.css";
const title = "FORMA — мужские стрижки и уход за бородой в Москве";
const description =
  "Барбершоп FORMA на Петровке. Услуги, цены, команда и галерея работ. Демонстрационный проект.";
const base = process.env.SITE_URL ? new URL(process.env.SITE_URL) : undefined;
export const metadata = {
  metadataBase: base,
  alternates: base ? { canonical: "/" } : undefined,
  applicationName: "FORMA Barbershop",
  twitter: {
    card: "summary_large_image",
    title,
    description,
    images: base ? ["/images/shave.jpg"] : undefined,
  },
  title,
  description,
  robots: { index: false, follow: false },
  openGraph: {
    siteName: "FORMA Barbershop",
    images: base
      ? [
          {
            url: "/images/shave.jpg",
            width: 1600,
            height: 1067,
            alt: "Оформление бороды в барбершопе FORMA",
          },
        ]
      : undefined,
    title,
    description,
    locale: "ru_RU",
    type: "website",
  },
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ru">
      <body>{children}</body>
    </html>
  );
}
