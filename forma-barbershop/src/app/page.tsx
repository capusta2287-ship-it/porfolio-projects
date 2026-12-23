import Image from "next/image";
import {
  ArrowUpRight,
  MapPin,
  Clock3,
  Phone,
  Navigation as Direction,
  MoveRight,
} from "lucide-react";
import { site, hours } from "@/data/content";
import { Gallery, JournalSlider } from "@/components/interactive";
import { Header, Footer } from "@/components/Chrome";
import Testimonials from "@/components/Testimonials";
import Booking from "@/features/Booking";

import { Barbers, Services } from "@/components/Catalog";

import Hero from "@/components/Hero";
function About() {
  const opening =
    "Хорошая стрижка держит форму и после того, как вы вышли из кресла.";
  return (
    <section id="about" className="about wrap block">
      <h2 className="statement">
        {opening.split(" ").map((word, i) => (
          <span key={i} style={{ "--word": i } as React.CSSProperties}>
            {word}{" "}
          </span>
        ))}
      </h2>
      <div className="spread">
        <div className="aboutCopy" data-reveal="copy">
          <h3>
            Форма <em>на каждый день</em>
          </h3>
          <p>
            Мы начинали с двух кресел на Петровке. С тех пор каждый визит
            начинаем с разговора. Выясняем, как вы носите волосы, сколько
            времени тратите на укладку и что хочется изменить.
          </p>
          <p>
            Подбираем длину с учётом роста волос, а в конце показываем, как
            повторить укладку дома.
          </p>
          <a className="textlink" href="#barbers">
            Познакомиться с мастерами <MoveRight />
          </a>
        </div>
        <div className="journal" data-reveal>
          <JournalSlider />
        </div>
      </div>
    </section>
  );
}
function Contacts() {
  return (
    <section id="contacts" className="wrap block contacts">
      <div data-reveal="copy">
        <h2>
          На <em>Петровке</em>
        </h2>
        <address>
          <div>
            <MapPin />
            {site.address}
          </div>
          <div>
            <Clock3 />
            {hours}
          </div>
          <div>
            <Phone />
            {site.phone}
          </div>
        </address>
        <p className="hint">Демо-проект. Адрес и телефон условные.</p>
        <a
          className="textlink"
          href={site.map}
          target="_blank"
          rel="noopener noreferrer"
        >
          Открыть в Яндекс Картах <ArrowUpRight />
        </a>
      </div>
      <a
        className="map"
        data-reveal
        href={site.map}
        aria-label="FORMA Схема района — показать Петровку, 20 на Яндекс Картах"
        target="_blank"
        rel="noopener noreferrer"
      >
        <Image src="/area.svg" alt="" fill unoptimized />
        <span>
          <Image src="/mark.svg" width={50} height={44} alt="" unoptimized />
          FORMA
        </span>
        <small>
          <Direction /> Схема района
        </small>
      </a>
    </section>
  );
}
export default function Page() {
  return (
    <div id="top">
      <a href="#main" className="skip">
        К содержанию
      </a>
      <Header />
      <main id="main">
        <Hero />
        <About />
        <Services />
        <Barbers />
        <section id="gallery" className="folio">
          <div className="wrap block">
            <Gallery />
          </div>
        </section>
        <Testimonials />
        <figure className="panorama" data-reveal>
          <Image
            fill
            src="/images/atelier.webp"
            sizes="(max-width:720px) 170vw, 100vw"
            alt="Интерьер с креслами, тёмным деревом и тёплым светом у зеркал"
            quality={85}
          />
          <figcaption className="wrap">
            Forma <i /> Петровка, 20
          </figcaption>
        </figure>
        <section className="reserve" id="booking" tabIndex={-1}>
          <div className="wrap block">
            <h2 data-reveal="copy">
              Онлайн-<em>запись</em>
            </h2>
            <Booking />
          </div>
        </section>
        <Contacts />
      </main>
      <Footer />
    </div>
  );
}
