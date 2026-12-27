import { useLayoutEffect, useRef, type ReactNode } from 'react'
import { ArrowLeft, ArrowRight, X } from 'lucide-react'
import { photos, services } from '../data'

export type Book = (service?: number) => void

export function Logo() {
  return <a className="logo" href="#home" aria-label="MOTORLAB — в начало">
    <img width="46" height="28" src="/mark.svg" alt="" />
    <span>MOTORLAB</span>
  </a>
}

export function Photo({ index, priority = false }: { index: number, priority?: boolean }) {
  const [file, alt] = photos[index]
  return <img src={'/media/' + file + '.webp'} alt={alt} decoding="async"
    srcSet={index === 0 ? '/media/hero-small.webp 900w, /media/hero.webp 1774w' : undefined}
    sizes={index === 0 ? '(max-width: 760px) 100vw, 80vw' : undefined}
    loading={priority ? 'eager' : 'lazy'} fetchPriority={priority ? 'high' : 'auto'} />
}

type ControlsProps = {
  index: number
  length: number
  onChange: (index: number) => void
}

export function Controls({ index, length, onChange }: ControlsProps) {
  return <div className="controls">
    <button className="round" aria-label="Назад" onClick={() => onChange((index + length - 1) % length)}><ArrowLeft /></button>
    <button className="round" aria-label="Вперёд" onClick={() => onChange((index + 1) % length)}><ArrowRight /></button>
    <span className="counter" aria-live="polite">
      <b>{String(index + 1).padStart(2, '0')}</b>
      <span className="track" aria-hidden="true"><i style={{width: (index + 1) / length * 100 + '%'}} /></span>
      <span className="sr">из</span>{String(length).padStart(2, '0')}
    </span>
  </div>
}

export function ServiceOptions() {
  return services.map((s, i) => <option value={i} key={s.title}>{s.title}</option>)
}

interface ModalProps {
  title: string
  close: () => void
  children: ReactNode
  className?: string
}

export function Modal({ title, children, close, className = '' }: ModalProps) {
  const ref = useRef<HTMLDialogElement>(null)
  useLayoutEffect(() => {
    const dialog = ref.current!
    dialog.showModal()
    return () => dialog.close()
  }, [])
  return <dialog ref={ref} aria-label={title} className={className} onCancel={close}
    onClick={event => {
      if (event.target === event.currentTarget) close()
    }}>
    <div className="modal-body">
      <button className="round dismiss" aria-label="Закрыть" onClick={close}><X /></button>
      {children}
    </div>
  </dialog>
}
