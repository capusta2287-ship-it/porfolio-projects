"use client";
import { useState } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { reviews } from "@/data/content";
export default function Testimonials() {
  const [index, set] = useState(0);
  const [quote, author, service] = reviews[index];
  return (
    <section className="wrap block stories" id="reviews">
      <div>
        <div className="label">Отзывы</div>
        <h2>
          Слово <em>гостям</em>
        </h2>
        <p className="hint">Демонстрационные отзывы</p>
      </div>
      <div aria-live="polite" aria-atomic="true">
        <figure key={index}>
          <blockquote>«{quote}»</blockquote>
          <figcaption>
            {author}
            <span>{service}</span>
          </figcaption>
        </figure>
      </div>
      <div className="storyNav">
        <button
          aria-label="Предыдущий отзыв"
          onClick={() => set((index + reviews.length - 1) % reviews.length)}
        >
          <ArrowLeft />
        </button>
        <span>
          0{index + 1} / 0{reviews.length}
        </span>
        <button
          aria-label="Следующий отзыв"
          onClick={() => set((index + 1) % reviews.length)}
        >
          <ArrowRight />
        </button>
      </div>
    </section>
  );
}
