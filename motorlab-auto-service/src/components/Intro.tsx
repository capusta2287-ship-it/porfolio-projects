import { useRef, useState } from 'react'
import { ArrowUpRight, ArrowDown, Clock3, Menu, X, Maximize } from 'lucide-react'
import { navigation } from '../data'
import { Controls, Logo, Photo, type Book } from './UI'

export function Header({ book }: { book: Book }) {
  const [open, setOpen] = useState(false)
  const toggle = useRef<HTMLButtonElement>(null)
  return <header onKeyDown={event => {
    if (event.key === 'Escape' && open) {
      setOpen(false)
      toggle.current?.focus()
    }
  }} onBlur={event => {
    if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false)
  }}>
    <div className="container bar" onClick={e => {
      if ((e.target as Element).closest('a')) setOpen(false)
    }}>
      <Logo />
      <button ref={toggle} className="menu-toggle" onClick={() => setOpen(!open)}
        aria-label={open ? 'Закрыть меню' : 'Открыть меню'} aria-controls="nav" aria-expanded={open}>
        {open ? <X /> : <Menu />}
      </button>
      <nav id="nav" aria-label="Главное меню" className={open ? 'open' : ''}>
        {navigation.map(([id, title]) => <a href={'#' + id} key={id}>{title}</a>)}
      </nav>
      <div className="actions">
        <span className="hours"><Clock3 size={18} />Ежедневно, 9:00–21:00</span>
        <button className="btn compact" onClick={() => { setOpen(false); book() }}>Записаться <ArrowUpRight /></button>
      </div>
    </div>
  </header>
}

const slides = [0, 1, 2]

export function Hero({ book, view }: { book: Book, view: (index: number) => void }) {
  const [slide, setSlide] = useState(0)
  return <section className="hero" aria-label="Автосервис MOTORLAB">
    <div className="hero-art" key={slide}><Photo priority index={slides[slide]} /></div>
    <div className="container hero-inner">
      <div className="pitch">
        <p className="label">Автосервис в Москве</p>
        <h1>Автосервис<br /><span>нового уровня</span></h1>
        <p className="lead">Диагностика, техническое обслуживание и ремонт автомобилей на современном оборудовании.</p>
        <div className="hero-buttons">
          <button className="btn" onClick={() => book(0)}>Записаться на диагностику <ArrowUpRight /></button>
          <a className="btn outline" href="#services">Наши услуги <ArrowDown /></a>
        </div>
      </div>
      <div className="slide-row">
        <Controls index={slide} length={slides.length} onChange={setSlide} />
        <button className="round expand" aria-label="Увеличить фотографию" onClick={() => view(slides[slide])}><Maximize /></button>
      </div>
    </div>
  </section>
}
