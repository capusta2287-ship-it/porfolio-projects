import { useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { ArrowUp } from 'lucide-react'
import '@fontsource-variable/manrope/cyrillic.css'
import '@fontsource-variable/manrope/latin.css'
import './styles/base.css'
import './styles/sections.css'
import './styles/responsive.css'
import { Hero, Header } from './components/Intro'
import { Modal, Logo } from './components/UI'
import { Services, Calculator } from './components/Services'
import { About, Equipment, Gallery, Lightbox, Reviews, FAQ } from './components/Workshop'
import { Contacts, RequestForm } from './components/Forms'

type Overlay = { type: 'booking', service?: number } | { type: 'photo', index: number }

function App() {
  const [overlay, setOverlay] = useState<Overlay | null>(null)
  const book = (service?: number) => setOverlay({ type: 'booking', service })
  const view = (index: number) => setOverlay({ type: 'photo', index })
  const close = () => setOverlay(null)

  useEffect(() => {
    if (!('IntersectionObserver' in window) || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('appear')
          observer.unobserve(entry.target)
        }
      })
    })
    document.querySelectorAll('main section:not(.hero) > *, .catalog article, .process').forEach(el => observer.observe(el))
    return () => observer.disconnect()
  }, [])

  return <div id="home">
    <a className="skip" href="#services">Перейти к услугам</a>
    <Header book={book} />
    <main>
      <Hero book={book} view={view} />
      <Services book={book} />
      <Calculator book={book} />
      <About />
      <Equipment />
      <Gallery view={view} />
      <Reviews />
      <FAQ />
      <Contacts book={book} />
    </main>
    <footer className="bottom dark"><div className="container">
      <Logo /><span>© MOTORLAB · Демонстрационный проект</span><a href="#home">Наверх <ArrowUp /></a>
    </div></footer>
    {overlay?.type === 'booking' && <Modal title="Запись на сервис" close={close}><RequestForm service={overlay.service} close={close} /></Modal>}
    {overlay?.type === 'photo' && <Lightbox initial={overlay.index} close={close} />}
  </div>
}

createRoot(document.getElementById('root')!).render(<App />)
