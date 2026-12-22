export const nav = {
  about: "О нас",
  services: "Услуги",
  barbers: "Мастера",
  gallery: "Галерея",
  reviews: "Отзывы",
  contacts: "Контакты",
};
export const site = {
  address: "Москва, ул. Петровка, 20",
  map: "https://yandex.ru/maps/?text=Москва%2C%20Петровка%2020",
  phone: "+7 (000) 555-20-20",
  zone: "Europe/Moscow",
  open: 10,
  close: 22,
};
export const hours = `Ежедневно, ${site.open}:00 – ${site.close}:00`;
export const services = [
  {
    id: "hair",
    name: "Мужская стрижка",
    info: "Подбор формы, мытьё головы, стрижка и укладка",
    minutes: 60,
    price: 250000,
  },
  {
    id: "trim",
    name: "Оформление бороды",
    info: "Моделирование формы, чёткий контур и уход с маслом",
    minutes: 45,
    price: 160000,
  },
  {
    id: "combo",
    name: "Стрижка и борода",
    info: "Комплексный уход за волосами и бородой за один визит",
    minutes: 90,
    price: 360000,
  },
  {
    id: "buzz",
    name: "Стрижка машинкой",
    info: "Короткая длина с плавным переходом и окантовкой",
    minutes: 30,
    price: 150000,
  },
  {
    id: "shave",
    name: "Королевское бритьё",
    info: "Горячее полотенце, гладкое бритьё и успокаивающий бальзам",
    minutes: 60,
    price: 210000,
  },
];
export const price = (minor: number) =>
  new Intl.NumberFormat("ru-RU", {
    style: "currency",
    currency: "RUB",
    maximumFractionDigits: 0,
  }).format(minor / 100);
export const barbers = [
  {
    id: "mark",
    image: "vlasov",
    name: "Марк Власов",
    experience: 9,
    focus: "Классика и королевское бритьё",
    services: services.map((s) => s.id),
  },
  {
    id: "ivan",
    image: "belov",
    name: "Иван Белов",
    experience: 7,
    focus: "Длинные волосы и текстурные стрижки",
    services: ["hair", "combo", "trim"],
  },
  {
    id: "leo",
    image: "orlov",
    name: "Лев Орлов",
    experience: 6,
    focus: "Фейды и моделирование бороды",
    services: ["hair", "combo", "trim", "buzz"],
  },
];
export const photos = [
  {
    id: "low-fade",
    category: "Стрижки",
    title: "Низкий фейд",
    alt: "Барбер машинкой прорабатывает переход у виска",
    focus: "58% 50%",
    wide: true,
  },
  {
    id: "quiff",
    category: "Стрижки",
    title: "Объёмный квифф",
    alt: "Объёмная укладка с приподнятой чёлкой",
    focus: "60% 32%",
  },
  {
    id: "studio",
    category: "Борода",
    title: "Уход за бородой",
    alt: "Барбер оформляет бороду клиента в кресле",
    focus: "50% 30%",
  },
  {
    id: "blade",
    category: "Борода",
    title: "Стрижка бороды",
    alt: "Мастер подравнивает бороду ножницами по расчёске",
    focus: "40% 50%",
  },
  {
    id: "crop",
    category: "Стрижки",
    title: "Высокий фейд",
    alt: "Короткий кроп с плавным переходом и чётким контуром бороды",
    focus: "47% 47%",
  },
  {
    id: "sculpt",
    category: "Борода",
    title: "Моделирование бороды",
    alt: "Мастер выравнивает ножницами контур бороды у шеи",
    focus: "50% 47%",
    wide: true,
  },
];
export const reviews = [
  [
    "Впервые за долгое время мне нравится стрижка и сразу после визита, и через три недели. Марк показал, как уложить волосы дома за пару минут.",
    "Андрей",
    "Мужская стрижка",
  ],
  [
    "Отращивал волосы почти год и переживал за длину. Иван убрал ровно столько, сколько договорились. Теперь пряди ложатся сами.",
    "Никита",
    "Мужская стрижка",
  ],
  [
    "Лев сохранил длину бороды, но изменил линию на скулах. Удивительно, как сильно это меняет весь образ.",
    "Денис",
    "Оформление бороды",
  ],
];
