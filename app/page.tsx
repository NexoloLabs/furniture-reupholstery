import Image, { getImageProps } from "next/image";
import type { ReactNode } from "react";
import { company, materials, prices, projects, questions, reviews, services, steps } from "./content";
import { MotionDirector } from "./motion-director";
import { MobileMenu, RequestForm } from "./request";
import { Startup } from "./startup";
import { UpholsteryMotion } from "./upholstery-motion";

const navigation = [["Услуги", "#services"], ["Работы", "#work"], ["Цены", "#prices"], ["Материалы", "#materials"]];

function Picture({ name, alt = "", eager = false, sizes = "(max-width: 700px) 90vw, 36vw" }: { name: string; alt?: string; eager?: boolean; sizes?: string }) {
  return <Image src={`/media/${name}.webp`} alt={alt} fill sizes={sizes} fetchPriority={eager ? "high" : "auto"} loading="eager" decoding="async" />;
}

function CriticalPicture({ name, alt = "", sizes, media, quality = 75, sources }: { name: string; alt?: string; sizes: string; media: string; quality?: number; sources?: string }) {
  const { props } = getImageProps({ src: `/media/${name}.webp`, alt, fill: true, sizes, quality, loading: "eager", fetchPriority: "low" });
  const image = <img {...props} />;
  return <>
    <link rel="preload" as="image" media={media} imageSrcSet={sources ?? props.srcSet} imageSizes={sizes} fetchPriority="high" />
    {sources ? <picture><source media={media} srcSet={sources} sizes={sizes} />{image}</picture> : image}
  </>;
}

const mobileChair = [480, 640, 768].map(width => `/media/hero-fit-v15-${width}.webp ${width}w`).join(", ");
const chairSizes = "(max-width: 700px) 81vw, (max-height: 800px) 46vw, (max-width: 1440px) 53vw, 840px";
const swatchSizes = "(max-width: 700px) 34vw, (max-width: 1830px) 22vw, 410px";
const enableStartup = `(() => {
  const nav = performance.getEntriesByType?.("navigation")?.[0];
  if (nav && "type" in nav && nav.type === "reload") {
    if (location.hash) history.replaceState(null, "", location.pathname + location.search);
    if ("scrollRestoration" in history) history.scrollRestoration = "manual";
    window.scrollTo(0, 0);
  }
  if (location.hash && location.hash !== "#top" && location.hash !== "#hero") return;
  const root = document.documentElement;
  root.dataset.startup = "loading";
  if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    root.dataset.motion = "armed";
  }
  const release = () => {
    if (root.dataset.startup !== "loading") return;
    root.dataset.startup = "fallback_ready";
    root.dataset.startupRevealed = "true";
    performance.mark("forma:hero-revealed");
    document.dispatchEvent(new Event("forma:startup"));
  };
  window.setTimeout(release, 8500);
  window.addEventListener("keydown", event => {
    if (event.key === "Escape") release();
  });
})();`;

function Scene({ id, style = "", children }: { id: string; style?: string; children: ReactNode }) {
  return <section id={id} data-section-id={id} aria-labelledby={`${id}-title`} className={style}><div className="wrap" data-layer-id="layout">{children}</div></section>;
}

function requestLink(intent = "Оценка по фото", item = "") {
  const query = new URLSearchParams({ intent });
  if (item) query.set("item", item);
  return `?${query}#request`;
}

function Action({ children, intent, item, variant = "" }: { children: ReactNode; intent?: string; item?: string; variant?: string }) {
  return <a className={`action ${variant}`} href={requestLink(intent, item)}>{children}<span className="arrow" aria-hidden="true">↗</span></a>;
}

export default function Home() {
  return <>
    <script dangerouslySetInnerHTML={{ __html: enableStartup }} />
    <Startup />
    <MotionDirector />
    <a className="skip" href="#main">К основному содержимому</a>
    <header className="masthead" id="top">
      <div className="wrap header-inner">
        <a href="#top" className="brand" aria-label={company.name} data-object-id="wordmark" data-startup-image="/media/brand.webp"><Picture name="brand" eager sizes="(max-width: 1000px) 146px, (max-width: 1640px) 15vw, 247px" /><span className="brand-fallback" aria-hidden="true">{company.name}</span></a>
        <nav className="desktop-nav" aria-label="Основное меню">{navigation.map(([label, url]) => <a key={url} href={url}>{label}</a>)}</nav>
        <a className="header-request" href="#request">Оценить по фото <span aria-hidden="true">↗</span></a>
        <MobileMenu links={navigation} />
      </div>
    </header>
    <main id="main">
      <Scene id="hero" style="hero">
        <div className="hero-set" data-layer-id="studio">
          <div className="hero-floor" data-layer-id="floor" aria-hidden="true" />
          <h1 className="hero-letter" id="hero-title" data-object-id="hero-lettering" data-startup-image="/media/h1.webp"><span className="sr hero-letter-text">Восстановим мебель.</span><CriticalPicture name="h1" media="(min-width: 701px)" sizes="(max-width: 1440px) 90vw, 1340px" /></h1>
          <div className="hero-product" data-layer-id="product-frame">
            <div className="hero-shadow" data-layer-id="cast-shadow" aria-hidden="true" data-startup-image="/media/hero-shadow.webp"><Picture name="hero-shadow" eager sizes="(max-width: 700px) 46vw, 48vw" /></div>
            <div className="hero-contact" data-layer-id="contact-shadow" aria-hidden="true" />
            <div className="hero-chair" data-object-id="hero-chair" data-startup-image="/media/hero.webp">
              <CriticalPicture name="hero" media="(max-width: 700px)" quality={68} sources={mobileChair} alt="Кресло с вариантами обивки" sizes={chairSizes} />
              <span className="chair-fallback">Изображение кресла недоступно</span>
            </div>
          </div>
          <div className="hero-copy" data-layer-id="lead">
            <p>Перетяжка, ремонт<br className="hero-break" /> и реставрация<br className="hero-break" /> мягкой мебели.</p>
            <Action>Оценить по фото</Action>
          </div>
          <aside className="swatch" data-object-id="material-inset">
            <div className="swatch-photo" data-layer-id="macro" data-startup-image="/media/boucle-macro.webp">
              <Picture name="boucle-macro" eager alt="Фактура обивочной ткани крупным планом" sizes={swatchSizes} />
            </div>
            <UpholsteryMotion chairSizes={chairSizes} swatchSizes={swatchSizes} />
            <div className="swatch-caption"><strong>Обивочные ткани</strong><a href="#materials">Выбрать материал</a></div>
          </aside>
        </div>
      </Scene>
      <Scene id="work" style="dark work">
        <div className="work-heading" data-layer-id="header">
          <h2 className="work-letter" id="work-title" data-object-id="work-lettering" data-scrub="work-letter"><span className="sr">Работы до и после</span><Picture name="h2" sizes="(max-width: 700px) 63vw, 440px" /></h2>
          <div className="hatching" aria-hidden="true" data-object-id="olive-hatch" data-scrub="work-hatch" />
        </div>
        {projects.length ? <div className="project-grid" data-layer-id="pairs">{projects.map(project => <article className="project" key={project.title}>
          <div className="project-pair">
            <figure><div><Picture name={project.before} alt={`${project.title} до восстановления`} sizes="(max-width: 700px) 43vw, 35vw" /></div><figcaption>До</figcaption></figure>
            <figure data-scrub="work-wipe"><div><Picture name={project.after} alt={`${project.title} после восстановления`} sizes="(max-width: 700px) 43vw, 35vw" /></div><figcaption>После</figcaption></figure>
          </div>
          <div className="project-copy">
            <h3>{project.title}</h3>
            <p>{project.detail}</p>
            <Action item={project.furniture} variant="inline">Оценить похожую работу</Action>
          </div>
        </article>)}</div> : <p className="work-note">Фотографии работ готовятся к публикации.</p>}
      </Scene>
      <Scene id="services" style="dark services section">
        <div className="section-lead" data-layer-id="heading" data-scrub="lead"><h2 id="services-title">Что восстанавливаем</h2><p>Обновляем обивку и устраняем повреждения, из-за которых мебелью стало неудобно пользоваться.</p></div>
        <div className="catalog" data-layer-id="catalog">
          {services.map((service, index) => <article className="catalog-card" data-object-id={service.image} key={service.image} data-scrub="card" data-scrub-index={index}>
            <div className="card-photo"><Picture name={service.image} alt={service.title} /></div>
            <div className="card-copy"><h3>{service.title}</h3><p>{service.detail}</p><Action item={service.item} variant="inline">Узнать стоимость</Action></div>
          </article>)}
        </div>
        <div className="repairs" data-layer-id="detail">
          <p>Кровати, кухонные уголки и другая мягкая мебель</p>
          <p>Замена наполнителя, ремонт каркаса, пружинных блоков и механизмов</p>
        </div>
      </Scene>
      <Scene id="prices" style="prices section">
        <div className="price-layout">
          <div className="price-intro" data-layer-id="heading" data-scrub="counter-down"><h2 id="prices-title">Сколько стоит перетяжка</h2><p>Цена зависит от размеров, конструкции и состояния мебели. Материалы и доставка могут рассчитываться отдельно.</p><Action>Уточнить по фото</Action></div>
          <dl className="price-list" data-layer-id="rates" data-scrub="line">{prices.map(([label, price, item]) => <div key={label} className="price-row"><dt><a href={requestLink("Оценка по фото", item)}>{label}</a></dt><dd>{price}</dd></div>)}</dl>
        </div>
      </Scene>
      <Scene id="materials" style="dark materials section">
        <div className="section-lead" data-layer-id="heading" data-scrub="lead"><h2 id="materials-title">Выберите обивку</h2><p>Для дивана в гостиной, любимого кресла или стульев, которыми пользуются весь день.</p></div>
        <div className="material-grid" data-layer-id="swatches">
          {materials.map((material, index) => <figure data-object-id={material.image} key={material.image} data-scrub="card" data-scrub-index={index}><div className="material-photo"><Picture name={material.image} alt={material.title} /></div><figcaption><h3>{material.title}</h3><p>{material.detail}</p></figcaption></figure>)}
        </div>
        <Action intent="Подбор обивки" variant="light">Попросить подобрать материал</Action>
      </Scene>
      <Scene id="benefits" style="benefits section">
        <div className="benefit-layout">
          <h2 id="benefits-title" data-layer-id="heading" data-scrub="counter-down">Когда стоит восстановить мебель</h2>
          <div data-layer-id="situations">
            <ul className="benefit-list" data-scrub="line">
              <li><h3>Обивка износилась</h3><p>Потёртости, пятна и повреждения меняют вид мебели. Новый материал подбирают под ваш интерьер и привычки дома.</p></li>
              <li><h3>Сидеть стало неудобно</h3><p>Просевший наполнитель, скрип и люфт можно устранить при ремонте внутренних деталей.</p></li>
              <li><h3>Каркас хорошо сохранился</h3><p>Качественную мебель стоит оценить перед заменой. Восстановление позволяет сохранить подходящие габариты, посадку и форму.</p></li>
            </ul>
            <Action intent="Консультация" variant="inline">Обсудить вашу мебель</Action>
          </div>
        </div>
      </Scene>
      <Scene id="b2b" style="b2b section">
        <div className="business-layout">
          <figure data-layer-id="restaurant-scene">
            <div className="business-photo" role="img" aria-label="Мягкие ресторанные стулья на деревянных каркасах">
              {["rear", "middle", "front"].map(position => <div className={`business-unit ${position}`} data-object-id={`restaurant-chair-${position}`} key={position} data-scrub={`b2b-${position}`}>
                <div className="business-shadow" data-layer-id="contact-shadow" aria-hidden="true" />
                <div className="business-chair" data-layer-id="chair"><Picture name={`b2b-${position}`} sizes="(max-width: 700px) 28vw, 21vw" /></div>
              </div>)}
            </div>
            <figcaption>Иллюстрация</figcaption>
          </figure>
          <div data-layer-id="business-copy" data-scrub="counter-up"><h2 id="b2b-title">Мягкая мебель для бизнеса</h2><p>Восстановление мебели ресторанов, гостиниц и офисов. Для предварительного расчёта укажите количество изделий и пришлите фотографии.</p><Action intent="Заказ для бизнеса">Обсудить объём работ</Action></div>
        </div>
      </Scene>
      <Scene id="process" style="process section">
        <h2 id="process-title" data-layer-id="heading">Как проходит работа</h2>
        <ol className="steps" data-layer-id="steps" data-scrub="steps">{steps.map(([title, detail], index) => <li key={title} data-scrub="step-line" data-scrub-index={index}><span className="step-number" aria-hidden="true">{String(index + 1).padStart(2, "0")}</span><h3>{title}</h3><p>{detail}</p></li>)}</ol>
        <Action intent="Осмотр мастером" variant="inline">Запросить осмотр</Action>
      </Scene>
      <Scene id="reviews" style="dark reviews section">
        <div className="proof-layout"><h2 id="reviews-title" data-layer-id="heading">Отзывы</h2>
          {reviews.length ? <div className="review-grid" data-layer-id="quotes">{reviews.map(({ author, quote, source }) => <figure key={author}><blockquote>{quote}</blockquote><figcaption>{source ? <a href={source}>{author}</a> : author}</figcaption></figure>)}</div> : <p data-layer-id="status">Отзывы клиентов готовятся к публикации.</p>}
        </div>
      </Scene>
      <div className="answers">
        <Scene id="warranty" style="warranty section">
          <h2 id="warranty-title" data-layer-id="heading">Гарантия</h2><p data-layer-id="detail">Уточните применимые условия гарантии при согласовании объёма работ.</p><Action intent="Консультация" variant="inline">Уточнить условия</Action>
        </Scene>
        <Scene id="faq" style="faq section">
          <h2 id="faq-title" data-layer-id="heading">Частые вопросы</h2>
          <div className="faq-list" data-layer-id="questions" data-scrub="line">{questions.map(([question, answer]) => <details key={question}><summary>{question}<span className="plus" aria-hidden="true" /></summary><p>{answer}</p></details>)}</div>
        </Scene>
      </div>
      <Scene id="request" style="dark request section">
        <div className="request-layout">
          <div className="request-copy" data-layer-id="heading" data-scrub="counter-down"><h2 id="request-title">Покажите<br /> вашу мебель.</h2><p>Общий вид и крупные планы повреждений помогут оценить объём работ и стоимость.</p></div>
          <RequestForm />
        </div>
      </Scene>
    </main>
    <footer className="dark footer"><div className="wrap footer-inner"><a href="#top" className="footer-name">{company.name}</a><p>Демонстрационный сайт вымышленной мастерской</p><a href="#top">Наверх <span aria-hidden="true">↑</span></a></div></footer>
  </>;
}
