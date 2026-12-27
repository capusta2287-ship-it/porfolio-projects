import { useState } from 'react'
import { ArrowUpRight, Calculator as CalcIcon, ChevronDown } from 'lucide-react'
import { categories, services, rubles } from '../data'
import { ServiceOptions, type Book } from './UI'

export function Services({ book }: { book: Book }) {
  return <section id="services" className="container block">
    <div className="section-head">
      <h2>Наши услуги</h2>
      <a className="text-link" href="#calculator"><CalcIcon />Рассчитать стоимость <ArrowUpRight /></a>
    </div>
    <div className="catalog">
      {services.map((service, i) => <article key={service.title}>
        <h3>{service.title}</h3>
        <p>{service.text}</p>
        <img src={'/media/part-' + i + '.webp'} alt="" loading="lazy" />
        <div className="price">от {rubles(service.price)}</div>
        <button aria-label={'Записаться — ' + service.title} onClick={() => book(i)}>Записаться <ArrowUpRight /></button>
      </article>)}
    </div>
  </section>
}

export function Calculator({ book }: { book: Book }) {
  const [car, setCar] = useState(0)
  const [index, setIndex] = useState(0)
  const { price } = services[index]
  const { factor } = categories[car]
  return <section id="calculator" className="dark block">
    <div className="container split">
      <div>
        <p className="label">Калькулятор</p>
        <h2>Стоимость работ</h2>
        <div className="choices">
          <label>Категория автомобиля
            <select value={car} onChange={event => setCar(Number(event.target.value))}>
              {categories.map((category, i) => <option value={i} key={category.title}>{category.title}</option>)}
            </select><ChevronDown />
          </label>
          <label>Услуга
            <select value={index} onChange={event => setIndex(Number(event.target.value))}><ServiceOptions /></select><ChevronDown />
          </label>
        </div>
      </div>
      <div className="estimate">
        <p>Предварительная стоимость</p>
        <output aria-live="polite"><strong key={car + '-' + index}>от {rubles(price * factor)}</strong></output>
        <p>Базовая цена {rubles(price)} × {factor.toLocaleString('ru-RU', {minimumFractionDigits: 2})} — коэффициент для выбранной категории автомобиля.</p>
        <button className="btn" onClick={() => book(index)}>Записаться на сервис <ArrowUpRight /></button>
        <small>Цены демонстрационные, без учёта запчастей и расходников. Итоговую стоимость определим после диагностики.</small>
      </div>
    </div>
  </section>
}
