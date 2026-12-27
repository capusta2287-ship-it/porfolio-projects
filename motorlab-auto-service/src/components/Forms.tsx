import { useState, useId, type FormEvent } from 'react'
import { ArrowUpRight, CircleCheck, Clock3, MapPin, Phone } from 'lucide-react'
import { services } from '../data'
import { ServiceOptions, type Book } from './UI'

function today() {
  const d = new Date()
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset())
  return d.toISOString().slice(0, 10)
}

function validate(data: FormData, booking: boolean) {
  const get = (field: string) => String(data.get(field) ?? '').trim()
  const errors: Record<string, string> = {}
  if (!/^[\p{L}][\p{L} .’'-]+$/u.test(get('name')) || !/\p{L}.*\p{L}/u.test(get('name'))) {
    errors.name = 'Укажите имя, минимум две буквы.'
  }
  const phone = get('phone')
  if (!/^\+?[\d\s()\-]+$/.test(phone) || !/^(?:7|8)?\d{10}$/.test(phone.replace(/\D/g, ''))) {
    errors.phone = 'Укажите 10 цифр номера с кодом +7 или без него.'
  }
  if (booking) {
    if (!/\p{L}/u.test(get('car')) || get('car').length < 3) errors.car = 'Укажите марку и модель автомобиля.'
    if (!services.some((_, i) => String(i) === get('service'))) errors.service = 'Выберите услугу.'
    if (!get('date') || get('date') < today()) errors.date = 'Выберите сегодня или более позднюю дату.'
  } else if (get('message').length < 5) errors.message = 'Напишите вопрос, минимум пять символов.'
  return errors
}

export function RequestForm({ service, close }: { service?: number, close?: () => void }) {
  const booking = close !== undefined
  const prefix = useId()
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [complete, setComplete] = useState(false)
  const [summary, setSummary] = useState('')

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = e.currentTarget
    const data = new FormData(form)
    const problems = validate(data, booking)
    setErrors(problems)
    const first = Object.keys(problems)[0]
    if (first) {
      form.querySelector<HTMLElement>('[name="' + first + '"]')?.focus()
      return
    }
    if (booking) {
      setSummary(services[Number(data.get('service'))].title + ' · ' + String(data.get('date')).split('-').reverse().join('.'))
    }
    setComplete(true)
  }

  function field(name: string) {
    return {
      name,
      'aria-invalid': Boolean(errors[name]),
      'aria-describedby': errors[name] ? prefix + name : undefined,
    }
  }
  const error = (name: string) => errors[name] && <span role="alert" id={prefix + name}>{errors[name]}</span>

  if (complete) return <div className="success" role="status">
    <CircleCheck size={44} />
    <h3>Форма успешно проверена</h3>
    {booking && <strong>{summary}</strong>}
    <p>Это демонстрация. Данные не отправлены{booking ? ', время не забронировано' : ''}.</p>
    <button className="btn" onClick={close ?? (() => setComplete(false))}>{booking ? 'Готово' : 'Задать другой вопрос'}</button>
  </div>

  return <form onSubmit={submit} noValidate onChange={event => {
    const { name } = event.target as HTMLInputElement
    if (errors[name]) setErrors({ ...errors, [name]: '' })
  }}>
    <h3>{booking ? 'Запись на сервис' : 'Задать вопрос'}</h3>
    <p className="notice">Демонстрационная форма. Введите тестовые данные, они останутся в браузере до закрытия формы.</p>
    <div className="fields">
      <label>Имя<input {...field('name')} required autoComplete="given-name" placeholder="Алексей" maxLength={70} />{error('name')}</label>
      <label>Телефон<input {...field('phone')} type="tel" required autoComplete="tel" placeholder="+7 (000) 000-00-00" maxLength={25} />{error('phone')}</label>
      {booking && <>
        <label>Марка и модель<input {...field('car')} required placeholder="BMW 3 серии" maxLength={100} />{error('car')}</label>
        <label>Желаемая дата<input {...field('date')} required type="date" min={today()} />{error('date')}</label>
        <label className="full">Услуга
          <select {...field('service')} required defaultValue={service ?? ''}>
            <option value="" disabled>Выберите услугу</option><ServiceOptions />
          </select>{error('service')}
        </label>
      </>}
      <label className="full">{booking ? 'Комментарий (необязательно)' : 'Ваш вопрос'}
        <textarea {...field('message')} rows={3} maxLength={800} required={!booking} placeholder={booking ? 'Что вас беспокоит?' : 'Чем мы можем помочь?'} />{error('message')}
      </label>
    </div>
    <button className="btn" type="submit">{booking ? 'Оформить демозапись' : 'Отправить демовопрос'} <ArrowUpRight /></button>
  </form>
}

export function Contacts({ book }: { book: Book }) {
  return <section className="dark block" id="contacts">
    <div className="container split">
      <div>
        <h2>Контакты</h2>
        <p className="notice">Адрес, телефон и график работы указаны для примера.</p>
        <address>
          <p><MapPin />Москва, ул. Примерная, д. 0, стр. 1</p>
          <p><Phone />+7 (000) 000-00-00</p>
          <p><Clock3 />Ежедневно с 9:00 до 21:00</p>
        </address>
        <button className="map" onClick={() => book()}>
          <svg aria-hidden="true" viewBox="0 0 500 180" preserveAspectRatio="xMidYMid slice">
            <path stroke="#363e49" strokeWidth="30" fill="none" d="M-20 23 530 150 M55 200 102 -20 M285 -20 232 200 M-20 160 500 14 M399 -30 440 200" />
            <path stroke="#697482" strokeWidth="1.5" fill="none" d="M-20 23 530 150 M55 200 102 -20 M285 -20 232 200 M-20 160 500 14 M399 -30 440 200" />
            <path stroke="#3276ff" strokeWidth="6" fill="none" d="M-20 160 269 79 370 102" />
            <circle cx="370" cy="102" r="10" stroke="white" fill="#115aff" strokeWidth="5" />
          </svg>
          <span>Записаться в MOTORLAB <ArrowUpRight /></span><small>Условная схема</small>
        </button>
      </div>
      <RequestForm />
    </div>
  </section>
}
