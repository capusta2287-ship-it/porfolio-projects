import Image from "next/image";
import { ArrowUpRight, ArrowUp } from "lucide-react";
import { nav, site, hours } from "@/data/content";
import { MobileMenu, Share } from "./interactive";
import Wordmark from "./Wordmark";

function Logo() {
  return (
    <a
      className="logo"
      href="#top"
      aria-label="Forma Barbershop — к началу страницы"
    >
      <Image src="/mark.svg" width={41} height={50} alt="" unoptimized />
      <span>
        <Wordmark />
        Barbershop
      </span>
    </a>
  );
}
function Navigation({ label }: { label: string }) {
  return (
    <nav aria-label={label}>
      {Object.entries(nav).map(([id, title]) => (
        <a href={"#" + id} key={id}>
          {title}
        </a>
      ))}
    </nav>
  );
}
export function Header() {
  return (
    <header>
      <div className="wrap">
        <Logo />
        <Navigation label="Основная навигация" />
        <a className="outline" href="#booking">
          Записаться <ArrowUpRight />
        </a>
        <MobileMenu />
      </div>
    </header>
  );
}
export function Footer() {
  return (
    <footer>
      <div className="wrap">
        <div className="footTop">
          <Logo />
          <Navigation label="Разделы сайта" />
          <a className="round" href="#top" aria-label="Наверх">
            <ArrowUp />
          </a>
        </div>
        <div className="footBottom">
          <span>© FORMA · Демо-проект</span>
          <a href="#contacts">
            {site.address} · {hours}
          </a>
          <Share />
        </div>
      </div>
    </footer>
  );
}
