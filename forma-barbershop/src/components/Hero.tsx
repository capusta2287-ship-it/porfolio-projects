import Image from "next/image";
import { ArrowUpRight, ArrowDown, MapPin, Clock3 } from "lucide-react";
import { site, hours } from "@/data/content";
import Wordmark from "./Wordmark";
import Showcase from "./tools/Showcase";

export default function Hero() {
  return (
    <section className="hero" aria-label="Барбершоп Forma">
      <div className="wrap stage">
        <h1 aria-label="Forma Barbershop" className="masthead">
          <Wordmark />
          <span aria-hidden>®</span>
        </h1>
        <div className="bust">
          <Image
            alt="Чёрный скульптурный портрет с текстурной стрижкой и оформленной бородой"
            src="/images/forma.webp"
            width={1122}
            height={1402}
            unoptimized
            preload
          />
        </div>
        <div className="cover">
          <p>
            Мужские стрижки
            <br />и уход за бородой
          </p>
          <a className="primary" href="#booking">
            Записаться онлайн <ArrowUpRight />
          </a>
        </div>
        <Showcase />
        <a className="meta" href="#contacts">
          <MapPin />
          {site.address}
        </a>
        <a className="down" href="#about" aria-label="О барбершопе">
          <ArrowDown />
        </a>
        <span className="hours">
          <Clock3 />
          {hours}
        </span>
      </div>
    </section>
  );
}
