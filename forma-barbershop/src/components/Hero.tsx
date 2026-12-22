import { ArrowUpRight, ArrowDown, MapPin, Clock3 } from "lucide-react";
import { site, hours } from "@/data/content";
import Wordmark from "./Wordmark";
import { HeroSlider } from "./interactive";

export default function Hero() {
  return (
    <section className="hero" aria-label="Барбершоп Forma">
      <HeroSlider />
      <div className="wrap stage">
        <div className="cover">
          <h1 aria-label="Forma Barbershop">
            <Wordmark />
            <span className="subtitle">Barbershop</span>
          </h1>
          <p>
            Мужские стрижки и уход за бородой
            <br />в самом сердце Москвы
          </p>
          <a className="primary" href="#booking">
            Записаться онлайн <ArrowUpRight />
          </a>
        </div>
        <div className="meta">
          <a href="#contacts">
            <MapPin />
            {site.address}
          </a>
          <span>
            <Clock3 />
            {hours}
          </span>
        </div>
        <a className="down" href="#about" aria-label="О барбершопе">
          <ArrowDown />
        </a>
      </div>
    </section>
  );
}
