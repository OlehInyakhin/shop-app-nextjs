# План розробки: Next.js 16 + Shopify Headless

> Актуалізовано: 2026-12-28. Правила для коду — у `CLAUDE.md`, тут — стан, рішення й роадмап.

## 1. Стан

| Фаза                                   | Стан                               |
| -------------------------------------- | ---------------------------------- |
| 0–3. Каркас, Hydrogen, дизайн, каталог | ✅ готово                          |
| 1.5. Каталог у сторі                   | ✅ крім порядку в ручних колекціях |
| 4. PDP                                 | ✅ крім gift card і sticky-кнопки  |
| 5. Кошик і checkout                    | ✅ готово                          |
| 5.5. Пошук і службові сторінки         | нова, додана аудитом 2026-12-27    |
| 5.6. Вітрина з досвіду проєктів        | нова, додана 2026-12-28            |
| 6–9. Аналітика, SEO, deploy, QA        | не почато (Vercel уже підключено)  |

Критичний шлях до запуску: пошук → карусель → подарунок і кошик → 5.5 → 5.6 → 7 → 8 → 6 → 9.

### Ключові рішення

- **`@shopify/hydrogen` 2026.10 як бібліотека, не фреймворк.** Дає `gql()`, клієнти, cart handlers, variant form, collection browser, predictive search, analytics, markets, Customer Account. UI, `next/image`, SEO, revalidation і сесії — наші.
- **Без zustand, react-query і власних cart-запитів.** Стан кошика — `CartProvider`, ID — у cookie.
- **Каруселі — Embla** (`embla-carousel-react`), одна спільна обгортка для hero, галереї й лайтбокса. Swiper не беремо.
- **Кошик читає клієнт** (`/api/cart` після гідратації), тому каркас сторінок статичний. Лише `/cart` рендерить кошик на сервері. Попередня схема з `AppShell` + `connection()` у layout скасована.
- **Контент — у metaobjects**, відгуки — без додатка.
- **Рішення 2026-12-28:** ринок один — US; фіксований бандл — після MVP; webhooks і Dev Dashboard app — ближче до запуску (затримка кешу на години прийнятна).
- **Без JS повністю працює лише `/cart`.** Решта сторінок має вміст у HTML, але Next показує стрімлені частини скриптом: без JS видно скелети. Це ціна статичного каркаса; пропозиція — прийняти для MVP (розділ 8).

## 2. Стек

- **Framework:** Next.js 16.5 (App Router, RSC, `cacheComponents`, `partialPrefetching`, `proxy.ts`, Turbopack), React 19.3 + React Compiler
- **Shopify:** `@shopify/hydrogen` 2026.10 (Storefront API `2026-10`), Shopify CLI 5.x для Admin-операцій
- **UI:** Tailwind CSS v4, shadcn/ui (`base-nova` на Base UI), `lucide-react`
- **Якість:** TypeScript strict, ESLint 9, Prettier, Husky, `hydrogen gql check`; Playwright; CI у GitHub Actions
- **Deploy:** Vercel (preview на кожен PR)

## 3. Архітектура

```text
src/
  proxy.ts                     # handleShopifyRoutes: cart, checkout, permalinks, UCP
  app/
    layout.tsx                 # статичний shell: Header, Footer, CartProviders
    page.tsx                   # home із секцій metaobject
    collections/[handle]/      # collection browser
    products/[handle]/         # PDP: статичне прев'ю + вибір варіанта
    robots.ts, not-found.tsx, error.tsx, global-error.tsx
    cart/                      # серверний кошик, fallback для drawer
    api/products/[handle]/     # дані товару для quick add
    collections/, search/      # фаза 5.5
    pages/[handle]/, policies/[handle]/   # фаза 5.5
    sitemap.ts                 # фаза 7
    api/webhooks/shopify/route.ts         # фаза 8
  lib/
    storefront-client.ts       # фабрики клієнтів
    storefront-static.ts       # каталог: private_no_buyer_context
    storefront.ts              # request-scoped: персоналізоване
    catalog/                   # читання з "use cache" + теги
    cart.ts, cart-handlers.ts  # біндинги і серверні обробники кошика
  components/
    ui/ layout/ home/ collection/ product/ cart/ shared/ providers/
e2e/                           # Playwright
```

### Кешування

| Дані                            | Клієнт                     | Кеш                                  | Інвалідація                           |
| ------------------------------- | -------------------------- | ------------------------------------ | ------------------------------------- |
| Товари, колекції, меню, контент | `private_no_buyer_context` | `"use cache"` + `cacheLife("hours")` | webhook → `revalidateTag(tag, "max")` |
| Кошик, Customer                 | request-scoped             | ніколи                               | свіжі дані з відповіді мутації        |

- `product:{handle}` — сторінка товару. `products` — **списки** з товарами (колекції, головна, handles). Зміна одного товару не скидає всі PDP.
- Решта тегів: `collections`, `collection:{handle}`, `menus`, `content`.
- У ключ кешу йдуть лише параметри, що змінюють запит. `utm_*`, `gclid` і вигадані опції відкидаються (`canonicalSearch`, `matchProductOptions`).
- Усе, що не залежить від `searchParams`, рендериться **до** їх читання: потрапляє в статичний HTML, а `notFound()` дає справжній 404 після фонового рендеру.

### Змінні оточення

Перелік і пояснення — `.env.example` і README. Додати: `NEXT_PUBLIC_SITE_URL` (фаза 7), `PUBLIC_STOREFRONT_ID` (фаза 6), змінні Customer Account (після MVP).

## 4. Shopify: що потрібно

| #   | Що                                                   | Статус | Дія                                         |
| --- | ---------------------------------------------------- | ------ | ------------------------------------------- |
| 1   | Dev store, токени Storefront API, Headless channel   | ✅     | —                                           |
| 2   | CLI auth для Admin API                               | ✅     | скоупи в README                             |
| 3   | Каталог, контент, меню, відгуки                      | ✅     | `npm run seed`                              |
| 4   | Фільтри Search & Discovery                           | ✅     | лише через адмінку                          |
| 5   | Ринки US/CA, USD/CAD                                 | ✅     | у MVP вітрина тільки EN-US                  |
| 6   | Dev Dashboard app для webhooks                       | ❌     | відкладено до запуску (розділ 8, питання 1) |
| 7   | Застосунок Shopify Bundles                           | ❌     | після MVP                                   |
| 8   | Політики магазину (refund, privacy, shipping, terms) | ❌     | заповнити в Settings → Policies до фази 5.5 |
| 9   | Налаштування Customer Privacy (банер згоди)          | ❌     | перевірити в адмінці до фази 6              |

## 4.1. Каталог і контент

**Ніша:** specialty coffee + кераміка (рішення 2026-12-23). Обрано з огляду на фото: варіанти кави (вага × помел) не змінюють картинку, а глазурі кераміки перефарбовуються з одного packshot-а для swatches.

**Моделювання даних:**

| Шар          | Що там                                                                                     |
| ------------ | ------------------------------------------------------------------------------------------ |
| Нативні поля | товари, варіанти, опції зі swatches, колекції, зображення, ціни, SEO-поля                  |
| Metafields   | кава: походження, обсмаження, смакові ноти, висота; кераміка: об'єм, матеріал, посудомийка |
| Metaobjects  | секції головної (hero, промо, історії), `cart_reward`                                      |
| Navigation   | header / footer menu                                                                       |
| Код          | тільки структура й UI, без хардкоду текстів і картинок                                     |

**Асортимент:**

- Кава: 6–8 сортів, варіанти «вага × помел» (250 г / 1 кг × зерно / еспресо / фільтр)
- Кераміка: 6–8 позицій (чашки, філіжанки, тарілки, dripper), варіант «глазур» зі swatches
- Сувеніри-подарунки: 3–4 товари під тири
- Колекції: Coffee, Ceramics, Brewing gear, Bestsellers, Gifts (прихована)
- Тестові стани: compare-at ціни, частина варіантів sold-out
- Фото: Unsplash / Pexels / Burst (безкоштовні, комерційне використання дозволене), прогалини — генерація

**Подарунки за тирами** (фаза 5):

- Тири за замовчуванням: $40 — листівки, $75 — шопер, $120 — мініфіліжанка
- Безкоштовність гарантує Shopify, не фронт: автоматична знижка Buy X Get Y («покупка від $X» → подарунок −100%)
- Сама знижка подарунок у кошик **не додає**: gift-лінію додає й прибирає наш код
- Пропозиція для MVP: один поріг; кілька тирів = кілька автоматичних знижок, їхнє поєднання треба окремо перевірити (розділ 8, питання 2)
- Подарункові товари мають реальну ціну й тег `gift`, опубліковані в Headless, приховані з колекцій і пошуку
- Metaobject `cart_reward` (поріг, товар, текст; без товару — безкоштовна доставка) → прогрес-бар і автододавання/видалення gift-лінії в корзині
- У кошику один подарунок: найвищий досягнутий поріг ($40 / $75 / $120) замінює попередній
- Ціна подарунка в поріг знижки не входить: знижка рахує лише товари колекції `all` (перевірено)
- Поріг у `cart_reward` і в автоматичній знижці — два окремі значення; змінювати обидва (`npm run seed -- rewards`)

**Бандли:**

| Тип              | Приклад                                           | Механізм                                                                                          | Коли         |
| ---------------- | ------------------------------------------------- | ------------------------------------------------------------------------------------------------- | ------------ |
| Фіксований набір | Pour-over starter: dripper + 2 чашки + 250 г кави | Shopify Bundles: варіант з `components`, у корзині `ComponentizableCartLine.lineComponents`       | після MVP    |
| Mix & match      | «Збери бокс»: 3 сорти −15%                        | UI в Next + автоматична знижка; злиття в одну лінію — Cart Transform function (Dev Dashboard app) | повна версія |
| Add-ons          | подарункова упаковка, листівка з текстом          | дочірня лінія через `parentRelationship`                                                          | повна версія |

## 4.2. Дизайн

**Рішення (2026-12-23):** структура й UX-патерни з [Vercel Shop](https://github.com/vercel/shop) (MIT), візуальна мова своя, референс — [simak.com.ua](https://simak.com.ua/) (кераміка). Беремо принципи, не копіюємо логотип, фото, тексти й верстку.

| Що              | Як                                                                                                                                                                 |
| --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Палітра         | темний еспресо `#26211A` + кремовий `#EFDFC8`, секції чергуються; колір дають товари                                                                               |
| Шрифт           | Manrope (`next/font`): великі заголовки 800 з щільним трекінгом, текст 400/700                                                                                     |
| Форми           | картки з радіусом ~20px, секції/футер ~40px («аркуші»)                                                                                                             |
| Картки товарів  | кольоровий фон з глазурі (swatch / metafield), не вручну                                                                                                           |
| Секції головної | hero-слайдер (рішення 2026-12-28: кілька слайдів, **без автопрокрутки**, перший — у HTML; **без bento-сітки**), категорії-плитки, підбірки товарів, «Чому ми», FAQ |
| Фільтри         | колір — кольорові чипи; повний каталог з фільтрами тільки на сторінці колекції                                                                                     |

Відмінності від референсу: контраст тексту на темному не нижче WCAG AA (без 65% прозорості); кольоровий фон + skeleton замість порожніх темних карток; без попапу на вході.

## 5. Роадмап MVP

Кожна фаза закінчується зеленими `format:check`, `lint`, `typecheck`, `build`. 🆕 — додано аудитом 2026-12-27.

### Фази 0–3 ✅ (2026-12-23 – 2026-12-24)

- [x] **0. Baseline:** аудит, оновлення пакетів, Storefront API `2026-10`, приватний токен
- [x] **1. Hydrogen:** клієнти, `proxy.ts`, cached reads, `gql check`; старий codegen видалено
- [x] **2. App shell:** токени дизайну, Manrope, Header/Footer з меню Shopify, стани помилок
- [x] **3. Головна й колекції:** секції з metaobjects, фільтри, сортування, пагінація, `ProductCard`, CDN-loader зображень

### Фаза 1.5. Каталог у сторі

- [x] Definitions, товари, залишки, колекції, меню, подарунки, відгуки (`scripts/seed/`)
- [ ] Порядок у ручних колекціях: `collectionReorderProducts`

### Фаза 4. PDP

- [x] Вибір варіанта, URL-синхронізація, галерея, ціна, `Add to cart`, metafields
- [x] Відгуки: `customer_review` + `custom.reviews` + `reviews.rating` / `rating_count`
- [x] 🆕 Статичне прев'ю: фото, назва, ціна, опис і відгуки в пререндереному HTML (раніше там був лише skeleton)
- [ ] Gift card: перевірити на реальному товарі (у сторі його ще немає); selling plans — поза MVP
- [ ] 🆕 Sticky «Add to cart» на мобільному: на 390px кнопка нижче першого екрана
- [ ] 🆕 «You may also like» через `productRecommendations`

### Фаза 5. Кошик і checkout (≈2 дні)

- [x] 🆕 CI (`.github/workflows/ci.yml`): `format:check`, `lint`, `typecheck`, `build`, e2e. Перед першим запуском додати в GitHub змінні з README
- [x] `/cart`: кошик із сервера, працює без JS (skill `hydrogen-cart-ui`)
- [x] Drawer у layout: focus trap, `aria-live` (skill `hydrogen-cart-drawer`)
- [x] Кількість, видалення, код знижки, перехід на `cart.checkoutUrl`
- [x] Quick add на `ProductCard`: один варіант — одразу в кошик, кілька — діалог
- [x] Подарунок за порогом: прогрес-бар, gift-лінія, бейдж (розділ 4.1)
- [x] Смуга безкоштовної доставки разом із прогресом подарунка (з «Після MVP»; референс — hushglow `cart-gift-bar`)
- [ ] Апсели в кошику (з «Після MVP»)
- [x] 🆕 Playwright (`npm run test:e2e`): add to cart → reload → кошик збережено → checkout URL

### Фаза 5.5. Пошук і службові сторінки 🆕

Меню Shopify вже вміє посилатися на ці роути, а вони віддають 404.

- [x] `/policies/[handle]` + посилання у footer (лише заповнені політики)
- [ ] Заповнити в адмінці Shipping, Refund і Terms (Settings > Policies): зараз є лише Privacy
- [x] `/pages/[handle]`
- [x] About, Contact, Shipping і меню `footer-help` записані в стор (`npm run seed -- pages menus`). **Email на Contact — заглушка, перед запуском замінити**
- [x] `/collections` — список колекцій (без порожніх і без `all`)
- [x] `/search` на наявному collection browser + іконка в header; товари з тегом `gift` виключити
- [x] Підказки в пошуку (`hydrogen-predictive-search`; з «Після MVP»)

### Фаза 5.6. Вітрина з досвіду проєктів (2026-12-28)

Джерело — теми в `EcomGrowsProjects`. Кожна секція = metaobject + компонент у `src/components/home/`. Порядок — порядок робіт.

- [x] Галерея товару: на десктопі перше фото велике, решта плиткою; на мобільному карусель; клік відкриває лайтбокс зі свайпом і prev/next
- [x] Hero-слайдер: поле `slides` у `section_hero`
- [x] «Pairs well with» на PDP: комплементарні товари (Search & Discovery), решта місць — related
- [x] Апсели в кошику: 2 товари до доданого останнім, додаються одним кліком
- [x] Shop the look (`section_looks`): фото з точками на товарах → quick add з варіантом із фото
- [x] UGC-відео як stories (`section_stories`, референс — gud-bags `eg-ugc`): 3 стокові відео Mixkit у Shopify Files на 5 історій. Перед запуском замінити справжніми
- [x] Таймер акції (`section_promo`): режим `dates` (старт і стоп) або `daily` (щодня до заданого часу стору, старт і стоп — межі кампанії). Рахує клієнт, бо сторінка кешована. Зараз: `NEWYEAR10`, −10%, 28.12.2026 – 10.01.2027 (ET). Після завершення оновити акцію або прибрати секцію
- [x] Рухомий рядок (`section_marquee`): CSS, пауза кнопкою й наведенням, без руху при `prefers-reduced-motion`
- [x] Нещодавно переглянуті: до 4 товарів унизу PDP і головної; у `localStorage` лише handles, дані свіжі з `/api/product-cards`
- [x] Квіз «Знайди свою каву» (`section_quiz`): смак → спосіб заварювання → млинок → до 3 сортів з потрібним помелом
- [x] Дата доставки на PDP: метаобʼєкт `delivery_settings` (час прийому, робочі дні, свята, терміни). **Терміни демонстраційні — перед запуском замінити справжніми; свята заповнені на 2027 рік**
- [ ] Відкладено 2026-12-29: таблиця порівняння сортів на головній (3-4 сорти, задані в адмінці)
- [ ] Відкладено 2026-12-29: порівняння товарів, які покупець сам позначив на картках
- [ ] Знижка за кількість: автоматична знижка в Shopify + блок на PDP
- [ ] Кроки «Як заварити» на PDP

Не беремо: попап на вході, before/after, таблицю розмірів, блоки в checkout.

### Фаза 6. Аналітика і згода (≈0.5 дня)

- [x] `ShopifyScripts` з навігацією через роутер (замінив окремий `standard-actions.js`)
- [x] Сторінка `data-sharing-opt-out`: власна кнопка відмови, посилання «Your Privacy Choices» у футері
- [x] 🆕 Банер згоди: код готовий (`consent.mode: "default-banner"`)
- [ ] Увімкнути банер в адмінці (Settings > Customer privacy; зараз вимкнений) і перевірити його на сайті. Після цього додати у футер кнопку зміни вибору (`window.privacyBanner.showPreferences()`)
- [x] Події: перегляд сторінки, товару, колекції, пошуку й кошика, зміни кошика. `checkout_started` сайт не надсилає: checkout працює на боці Shopify
- [ ] Після деплою перевірити, що події доходять в аналітику Shopify (з `localhost` їх блокує CORS)
- [x] Vercel Analytics / Speed Insights у коді (лише на Vercel)
- [ ] Увімкнути Web Analytics і Speed Insights у панелі Vercel

### Фаза 7. SEO і помилки (≈1 день)

- [ ] 🆕 `metadataBase` з `NEXT_PUBLIC_SITE_URL`; без нього немає коректних canonical і OG
- [ ] `generateMetadata`: canonical (без варіантів і фільтрів), Open Graph для home / collection / product
- [ ] JSON-LD `Product`, `BreadcrumbList`, `Organization`. **`aggregateRating` не додавати, доки відгуки демонстраційні**
- [ ] `sitemap.ts` (без подарунків) + рядок `Sitemap` у `robots.ts`
- [x] 🆕 404 для неіснуючих товарів: з другого запиту справжній HTTP 404
- [ ] Перший запит на неіснуючий handle досі 200 + `noindex`. Next радить перевірку в `proxy.ts`, але це запит на кожну сторінку. Рекомендація: залишити як є
- [ ] 🆕 Базові security headers (`X-Content-Type-Options`, `Referrer-Policy`, `frame-ancestors`); повна CSP — після MVP

### Фаза 8. Revalidation і deploy (≈1 день)

- [ ] Dev Dashboard app + `shopify.app.toml`: `products/*`, `collections/*`, `metaobjects/*`
- [ ] `/api/webhooks/shopify`: HMAC по сирому тілу, порівняння у сталий час, topic → теги
  - `products/*` → `product:{handle}` + `products` (також `create`: скидає закешований 404)
  - `collections/*` → `collection:{handle}` + `collections`; `metaobjects/*` → `content`
- [ ] 🆕 Залишки: `inventory_levels/update` не містить handle товару. Спершу перевірити, чи достатньо `products/update`
- [ ] 🆕 Меню, сторінки й політики не мають окремого webhook у плані: оновлюються за `cacheLife`; за потреби — захищений ручний endpoint
- [ ] 🆕 Рішення щодо `"use cache: remote"` для фільтрів і варіантів. На serverless звичайний `use cache` між запитами зазвичай не зберігається. Remote платний, тож спершу заміряти на preview
- [x] Vercel project + env Production: https://shop-app-nextjs-two.vercel.app/
- [ ] Env для Preview: перевірити

### Фаза 9. QA (≈1–2 дні)

- [ ] Сценарії: home → collection → PDP → cart → checkout; кількість; видалення; reload; `/cart` без JS
- [ ] Skill `hydrogen-smoke-test`, ширини 320–1440, Lighthouse, консоль
- [ ] 🆕 Перед публічним запуском: прибрати демо-відгуки, зняти пароль стору, тестове замовлення

Початкова оцінка MVP — ≈12–15 робочих днів; пункти 🆕 до неї не входять.

## 6. Після MVP

| Блок          | Що                                                                       | Інструмент                                                                       |
| ------------- | ------------------------------------------------------------------------ | -------------------------------------------------------------------------------- |
| Акаунти       | логін, профіль, замовлення, адреси                                       | `hydrogen-customer-account`                                                      |
| Markets       | US/CA, валюти, локалі, перемикач країни                                  | `hydrogen-markets`                                                               |
| Checkout UX   | Shop Pay на PDP і в кошику                                               | `hydrogen-shop-pay`                                                              |
| AI-агенти     | `/llms.txt`, Markdown-версії сторінок, асистент (UCP і зараз віддається) | орієнтир — Vercel Shop                                                           |
| Кошик+        | нотатки, атрибути, кілька gift-тирів                                     | `hydrogen-cart-metafields`                                                       |
| Бандли+       | фіксований набір, mix & match, упаковка, листівка                        | Shopify Bundles, `lineComponents`, Cart Transform function, `parentRelationship` |
| Підписки      | кава за підпискою                                                        | Shopify Subscriptions app                                                        |
| Контент       | лендинги з metaobjects, draft mode                                       | `draftMode`                                                                      |
| Engagement    | wishlist, форма відгуків, «verified buyer», back-in-stock                | metaobjects + Dev Dashboard app                                                  |
| Observability | Sentry / OpenTelemetry                                                   | `instrumentation.ts`                                                             |
| Безпека       | повна CSP                                                                | `hydrogen-request-handlers`                                                      |
| Тулінг        | ESLint 10, TypeScript 7, `@types/node` під Node 24                       | після сумісності `eslint-config-next`                                            |

## 7. Звірка з актуальними підходами (2026-12-27)

Еталон — [Vercel Shop](https://github.com/vercel/shop): Shopify радить саме його для Next.js в [анонсі Hydrogen 2026-10](https://shopify.dev/changelog/blog/hydrogen-2026-10-is-now-available).

| Підхід                                         | Еталон                 | У нас                     |
| ---------------------------------------------- | ---------------------- | ------------------------- |
| Next 16, React Compiler, Tailwind 4, shadcn/ui | так                    | ✅                        |
| Hydrogen як бібліотека, типізований GraphQL    | так                    | ✅                        |
| Кеш каталогу з тегами, кошик поза кешем        | так                    | ✅                        |
| Кошик через `/api/cart`, оптимістичний         | так                    | ✅                        |
| Статичний каркас + стрімінг                    | так                    | ✅ (PDP виправлено 27.12) |
| Робота без JS                                  | вимога skills Hydrogen | ⚠️ лише `/cart`           |
| Інвалідація через webhooks                     | так                    | ❌ фаза 8                 |
| Пошук, сторінки, політики                      | так                    | ✅ (тексти — фаза 5.5)    |
| JSON-LD, sitemap                               | так                    | ❌ фаза 7                 |
| UCP (`/.well-known/ucp`)                       | так                    | ✅ віддає 200             |
| `/llms.txt`, Markdown для агентів              | так                    | після MVP                 |
| Акаунти, AI-асистент                           | опційно                | після MVP                 |

**Shopify Events** — новіший механізм за webhooks, але за [документацією](https://shopify.dev/docs/apps/build/events-webhooks) потребує API `2027-01`. Webhooks повністю підтримуються, тож у MVP лишаємо їх.

## 8. Відкриті питання

1. **Webhooks (перед запуском):** хто створює app у Dev Dashboard (потрібен доступ до організації `oleg.inyakhin.dev`)?
2. **Подарунки в MVP:** один поріг чи три тири? Рекомендація — один.
3. **Без JS:** чи достатньо, що повністю працює лише `/cart`? Рекомендація — так: вміст решти сторінок усе одно є в HTML для пошуковиків.

## 9. Ризики й обмеження

- Hydrogen 2026.10 — нове покоління SDK. Після оновлення: `npm run skills:sync` і перевірка `src/lib/filter-shapes.ts` (обхід бага `taxonomyMetafield`).
- `headers()` або `cookies()` у каталожному коді робить сторінку динамічною.
- До фази 8 зміни в адмінці видно лише після закінчення кешу (години) або рестарту dev-сервера.
- `/admin` і Shopify URL redirects на 404 йдуть клієнтським редиректом зі стріму, не 30x (обмеження `redirect()`).
- Групи фільтрів, що нічого не звужують, приховані навмисно.
