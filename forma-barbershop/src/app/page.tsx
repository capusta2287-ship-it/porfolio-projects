import Image from "next/image";
import {
  ArrowUpRight,
  ArrowDown,
  MapPin,
  Clock3,
  Phone,
  Navigation as Direction,
  MoveRight,
} from "lucide-react";
import { site, hours, barbers, services, price } from "@/data/content";
import { Gallery, HeroSlider } from "@/components/interactive";
import { Header, Footer } from "@/components/Chrome";
import Testimonials from "@/components/Testimonials";
import Booking from "@/features/Booking";

function Hero() {
  return (
    <section className="hero" aria-label="Барбершоп Forma">
      <div className="wrap stage">
        <div className="copy">
          <div className="label">Барбершоп в Москве</div>
          <h1>
            Мужской стиль
            <br />
            <em>в деталях</em>
          </h1>
          <p>
            Мужские стрижки и уход за бородой
            <br />в самом сердце Москвы, на Петровке.
          </p>
          <div className="actions">
            <a className="primary" href="#booking">
              <span>
                Записаться<span className="online"> онлайн</span>
              </span>{" "}
              <ArrowUpRight />
            </a>
            <a href="#services">
              Услуги и цены <ArrowDown />
            </a>
          </div>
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
        <HeroSlider />
      </div>
    </section>
  );
}
function About() {
  return (
    <section id="about" className="wrap block about">
      <div className="interior">
        <Image
          src="/images/room.jpg"
          fill
          sizes="(max-width:760px) 85vw, 42vw"
          alt="Зеркала с подсветкой и кожаные кресла в зале"
        />
        <Image
          src="/images/chairs.jpg"
          width={320}
          height={420}
          sizes="(max-width:760px) 40vw, 21vw"
          alt="Кресло барбера у рабочего стола"
        />
      </div>
      <div className="aboutCopy">
        <div className="label">О барбершопе</div>
        <h2>
          Пространство <em>Forma</em>
        </h2>
        <p className="lead">
          Хорошая стрижка держит форму и после того, как вы вышли из кресла.
        </p>
        <p>
          Мы начинали с двух кресел на Петровке. С тех пор каждый визит начинаем
          с разговора. Выясняем, как вы носите волосы, сколько времени тратите
          на укладку и что хочется изменить.
        </p>
        <p>
          Подбираем длину с учётом роста волос, а в конце показываем, как
          повторить укладку дома.
        </p>
        <a className="textlink" href="#barbers">
          Познакомиться с мастерами <MoveRight />
        </a>
      </div>
    </section>
  );
}
function Services() {
  return (
    <section className="tint" id="services">
      <div className="wrap block catalog">
        <div>
          <div className="label">Прайс-лист</div>
          <h2>
            Услуги <em>и цены</em>
          </h2>
          <p>Выберите услугу, чтобы перейти к записи.</p>
          <div className="tools">
            <Image
              fill
              sizes="32vw"
              src="/images/tools.jpg"
              alt="Бритва и помазок на столе мастера"
            />
          </div>
        </div>
        <div>
          {services.map((item, i) => (
            <a
              key={item.id}
              className="service"
              href={"?service=" + item.id + "#booking"}
            >
              <small>0{i + 1}</small>
              <div>
                <h3>{item.name}</h3>
                <span>{item.info}</span>
              </div>
              <div className="cost">
                <strong>{price(item.price)}</strong>
                <span>{item.minutes} мин</span>
              </div>
              <ArrowUpRight />
            </a>
          ))}
        </div>
      </div>
    </section>
  );
}
function Barbers() {
  return (
    <section id="barbers" className="wrap block">
      <div className="label">Команда</div>
      <div className="sectionTop">
        <h2>
          Наши <em>мастера</em>
        </h2>
        <p>
          У каждого свой почерк. Выберите мастера по специализации или
          посмотрите <a href="#gallery">наши работы</a>.
        </p>
      </div>
      <div className="team">
        {barbers.map((b) => (
          <article key={b.id}>
            <a href={"?barber=" + b.id + "#booking"}>
              <div className="portrait">
                <Image
                  src={"/images/" + b.image + ".jpg"}
                  alt=""
                  fill
                  sizes="(max-width:660px) 89vw, 29vw"
                />
                <span>Стаж {b.experience} лет</span>
              </div>
              <div className="bio">
                <h3>{b.name}</h3>
                <p>{b.focus}</p>
                <span className="textlink">
                  Выбрать мастера <ArrowUpRight />
                </span>
              </div>
            </a>
          </article>
        ))}
      </div>
    </section>
  );
}
function Contacts() {
  return (
    <section id="contacts" className="wrap block contacts">
      <div>
        <div className="label">Контакты</div>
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
        href={site.map}
        aria-label="FORMA Схема района — показать Петровку, 20 на Яндекс Картах"
        target="_blank"
        rel="noopener noreferrer"
      >
        <Image src="/area.svg" alt="" fill unoptimized />
        <span>
          <Image src="/mark.svg" width={32} height={38} alt="" unoptimized />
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
        <section id="gallery" className="tint">
          <div className="wrap block">
            <div className="label">Галерея</div>
            <Gallery />
          </div>
        </section>
        <Testimonials />
        <section className="tint" id="booking" tabIndex={-1}>
          <div className="wrap block">
            <div className="label">Демонстрационный режим</div>
            <h2>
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
