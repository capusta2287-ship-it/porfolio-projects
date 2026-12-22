"use client";
import { useState } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { reviews } from "@/data/content";
export default function Testimonials() {
  const [index, set] = useState(0);
  return (
    <section className="wrap block stories" id="reviews">
      <h2 className="sr">Отзывы гостей</h2>
      <span aria-hidden>“</span>
      <div aria-live="polite" aria-atomic="true" className="quotes">
        {reviews.map(([quote, author, service], i) => (
          <figure key={author} aria-hidden={index !== i}>
            <blockquote>{quote}</blockquote>
            <figcaption>
              {author}
              <span>{service}</span>
            </figcaption>
          </figure>
        ))}
      </div>
      <div className="storyNav">
        <button
          className="round"
          aria-label="Предыдущий отзыв"
          onClick={() => set((index + reviews.length - 1) % reviews.length)}
        >
          <ArrowLeft />
        </button>
        <span>
          0{index + 1} / 0{reviews.length}
        </span>
        <button
          className="round"
          aria-label="Следующий отзыв"
          onClick={() => set((index + 1) % reviews.length)}
        >
          <ArrowRight />
        </button>
      </div>
      <p className="hint">Демонстрационные отзывы</p>
    </section>
  );
}
