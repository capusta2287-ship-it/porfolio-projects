import { useState, useEffect, useRef } from 'react'
import { ArrowUpRight, Check, Plus, Maximize } from 'lucide-react'
import { steps, equipment, photos, questions, reviews } from '../data'
import { Photo, Modal, Controls } from './UI'

export function About() {
  return <section className="container block" id="about">
    <div className="split about">
      <div>
        <p className="label">О сервисе</p>
        <h2>Как работает MOTORLAB</h2>
        <p className="body-copy">Начинаем с разговора о том, что изменилось в поведении машины. Затем проверяем ваши наблюдения на подъёмнике и по данным электроники. Показываем, что требует ремонта сейчас, а что можно оставить до следующего ТО.</p>
      </div>
      <div className="benefits">
        <h3>Почему выбирают нас</h3>
        <ul>{['Проверяем электронику современными сканерами', 'Подбираем профильного мастера под задачу', 'Согласуем смету до начала работ', 'Повторно проверяем узлы после ремонта', 'Предлагаем выбрать день визита онлайн'].map(text =>
          <li key={text}><Check />{text}</li>)}</ul>
      </div>
    </div>
    <div className="process">
      <h3>От заявки до выдачи автомобиля</h3>
      <ol>{steps.map(([title, text], i) => <li key={title}>
        <span>0{i + 1}</span><h4>{title}</h4><p>{text}</p>
      </li>)}</ol>
    </div>
  </section>
}

export function Equipment() {
  const [selected, setSelected] = useState(0)
  return <section className="equipment">
    <div className="container split">
      <div className="gear-photo" key={selected}><Photo index={equipment[selected][2]} /></div>
      <div className="gear-list">
        <p className="label">Технологии</p>
        <h2>Оборудование</h2>
        {equipment.map(([title, text], i) => <div key={title}>
          <button aria-expanded={selected === i} aria-controls={'tool' + i} aria-disabled={selected === i}
            onClick={() => setSelected(i)}>{title}<ArrowUpRight /></button>
          <div className="fold" id={'tool' + i} aria-hidden={selected !== i}><div><p>{text}</p></div></div>
        </div>)}
      </div>
    </div>
  </section>
}

export function Gallery({ view }: { view: (index: number) => void }) {
  return <section className="container block" id="gallery">
    <div className="section-head"><h2>Внутри сервиса</h2></div>
    <div className="gallery">{[1, 2, 3, 4, 0].map(index => <button key={index} onClick={() => view(index)}>
      <Photo index={index} /><span><Maximize /></span>
    </button>)}</div>
  </section>
}

export function Lightbox({ initial, close }: { initial: number, close: () => void }) {
  const [index, setIndex] = useState(initial)
  const start = useRef(0)
  useEffect(() => {
    function keyHandler(event: KeyboardEvent) {
      if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
        const delta = event.key === 'ArrowRight' ? 1 : -1
        setIndex(i => (i + delta + photos.length) % photos.length)
      }
    }
    window.addEventListener('keydown', keyHandler)
    return () => window.removeEventListener('keydown', keyHandler)
  }, [])
  return <Modal title="Просмотр фотографий" close={close} className="lightbox">
    <figure onTouchStart={e => { start.current = e.touches[0].clientX }}
      onTouchEnd={e => {
        const distance = start.current - e.changedTouches[0].clientX
        if (Math.abs(distance) > 60) setIndex((index + Math.sign(distance) + photos.length) % photos.length)
      }}>
      <Photo key={index} priority index={index} />
      <figcaption>{photos[index][1]}</figcaption>
    </figure>
    <Controls index={index} length={photos.length} onChange={setIndex} />
  </Modal>
}

export function Reviews() {
  const [index, setIndex] = useState(0)
  const [name, car, quote] = reviews[index]
  return <section className="reviews" id="reviews">
    <div className="container split">
      <div><h2>Отзывы</h2><p>Примеры для демонстрации интерфейса. Все имена и отзывы вымышлены.</p></div>
      <div>
        <blockquote key={index} aria-live="polite">«{quote}»<footer>{name} <span> / {car}</span></footer></blockquote>
        <Controls index={index} length={reviews.length} onChange={setIndex} />
      </div>
    </div>
  </section>
}

export function FAQ() {
  const [open, setOpen] = useState<number | null>(null)
  return <section className="container block split faq" id="faq">
    <div><p className="label">FAQ</p><h2>Частые вопросы</h2></div>
    <div>
      {questions.map(([question, answer], i) => <div key={question}>
        <h3><button aria-controls={'answer' + i} aria-expanded={open === i}
          onClick={() => setOpen(open === i ? null : i)}>{question}<Plus /></button></h3>
        <div className="fold" aria-hidden={open !== i} id={'answer' + i}><div><p>{answer}</p></div></div>
      </div>)}
    </div>
  </section>
}
