# План розробки: Next.js 16 + Shopify Headless

> Актуалізовано: 2026-12-23. Поточний код — не еталон: зберігаємо каркас проєкту, data layer і UI переробляємо за цим планом.

## 1. Висновки аудиту

### Стан на старті

| Що                                                                            | Стан                                                   | Рішення                                                   |
| ----------------------------------------------------------------------------- | ------------------------------------------------------ | --------------------------------------------------------- |
| `next` 16.5, React 19.3, `cacheComponents`, React Compiler                    | сучасно                                                | залишаємо                                                 |
| Tailwind v4 + shadcn (`base-nova`, Base UI)                                   | сучасно                                                | залишаємо                                                 |
| ESLint 9 flat config, Prettier, Husky                                         | працює                                                 | залишаємо, мажорні апгрейди — пізніше                     |
| `@shopify/storefront-api-client` + `api-codegen-preset` + ручні `adapters.ts` | застаріло, багато ручного коду                         | **замінити на `@shopify/hydrogen` 2026.10**               |
| Storefront API `2025-10`                                                      | знятий з підтримки (Shopify мовчки віддавав `2026-01`) | підняли до `2026-10`                                      |
| Публічний Storefront-токен на сервері                                         | працює, але це клієнтський токен                       | додати **приватний** токен для серверних запитів          |
| Корзина: серверні функції без Server Actions, `zustand` у планах              | не підключено                                          | cart handlers з Hydrogen + cookie з `cartId`, без zustand |
| UI: дизайн меблевого магазину, тексти російською, `lang="ru"`                 | не відповідає стору (EN, USD/CAD, сноуборди)           | переробити (див. відкриті питання)                        |
| Залишки старого проєкту (axios, react-query, `src/shared`, `src/api`)         | видалені у робочому дереві                             | закомітити видалення                                      |

### З нуля чи оновлювати

**Оновлюємо поточний репозиторій, але не код.** Каркас (Next 16, конфіги, Tailwind/shadcn, husky) вже актуальний, тож починати з `create-next-app` немає сенсу. Data layer (`src/lib/shopify/*`, `generated/`), сторінки й компоненти пишемо заново поверх Hydrogen. Зі старого коду беремо лише ідеї (теги кешу, межі `use cache`).

### Чому `@shopify/hydrogen` 2026.10

Починаючи з 2026.10, `@shopify/hydrogen` — це **framework-agnostic SDK**, а не фреймворк на Remix. Для Next.js App Router є офіційні references. Він закриває те, що ми писали руками:

- типізований `gql()` + TS-плагін + `hydrogen gql check`, тож GraphQL codegen і папка `generated/` не потрібні;
- `createStorefrontClient`: `public` / `private` / `private_no_buyer_context`, buyer IP, i18n-контекст;
- `createCartServerHandlers` + `CartProvider` / `useSuspenseCart`: корзина з cookie, оптимістичний UI, progressive enhancement;
- `createProductComponents`, `getSelectedProductOptions`: variant picker на `selectedOrFirstAvailableVariant` / `adjacentVariants` / `encodedVariantExistence`;
- collection browser (фільтри/сортування у URL), predictive search, analytics із consent, markets, Customer Account API, Shop Pay, `handleShopifyRoutes` для `proxy.ts`;
- **agent skills**: `npx @shopify/hydrogen setup` кладе їх у `.claude/skills`, і Claude Code працює за офіційними інструкціями під встановлену версію.

Чого Hydrogen не дає (відповідальність застосунку): UI, `next/image`, SEO/JSON-LD, сесії Customer Account, revalidation.

## 2. Стек

- **Framework:** Next.js 16.5 (App Router, RSC, `cacheComponents`, `proxy.ts`, Turbopack), React 19.3 + React Compiler
- **Shopify:** `@shopify/hydrogen` 2026.10 (Storefront API `2026-10`), Shopify CLI 5.x для Admin-операцій
- **UI:** Tailwind CSS v4, shadcn/ui (`base-nova` на Base UI), `lucide-react`
- **Якість:** TypeScript strict, ESLint 9, Prettier + `prettier-plugin-tailwindcss`, Husky, `hydrogen gql check`
- **Тести:** Playwright (e2e основних сценаріїв), Hydrogen smoke test
- **Deploy:** Vercel (preview на кожен PR)

## 3. Архітектура (цільова)

```text
src/
  proxy.ts                     # handleShopifyRoutes: cart (+ customer account пізніше), forwarded headers
  app/
    layout.tsx                 # статичний shell; AppShell у <Suspense>
    app-shell.tsx              # connection() + промис корзини → Providers
    providers.tsx              # "use client": CartProvider
    page.tsx                   # home
    collections/[handle]/      # collection browser
    products/[handle]/         # PDP + variant form
    cart/                      # /cart з progressive enhancement
    api/revalidate/route.ts    # Shopify webhook → revalidateTag(tag, "max")
    robots.ts, sitemap.ts
    not-found.tsx, error.tsx, global-error.tsx
  lib/
    env.ts                     # валідація env, тільки server
    i18n.ts                    # defineShopifyI18n (EN-US за замовчуванням)
    storefront.ts              # request-scoped клієнт (cart, персоналізоване)
    storefront-static.ts       # private_no_buyer_context для каталогу
    catalog/                   # cached reads: "use cache" + cacheLife + cacheTag
    cache-tags.ts
    cart.ts                    # cart handlers / CartProvider-фабрики
  components/
    ui/                        # shadcn
    layout/ product/ collection/ cart/
```

### Стратегія кешування

| Дані                             | Клієнт                                | Кеш                                               | Інвалідація                            |
| -------------------------------- | ------------------------------------- | ------------------------------------------------- | -------------------------------------- |
| Товари, колекції, меню, сторінки | `private_no_buyer_context`            | `"use cache"` + `cacheLife("hours")` + `cacheTag` | webhook → `revalidateTag(tag, "max")`  |
| Корзина                          | request-scoped (`private` + buyer IP) | ніколи                                            | після мутації — свіжі дані з відповіді |
| Customer                         | request-scoped                        | ніколи                                            | —                                      |

Теги: `products`, `product:{handle}`, `collections`, `collection:{handle}`, `menus`. Не використовувати route segment `revalidate` і `revalidateTag` з одним аргументом (deprecated). `URLSearchParams` у `use cache` передавати рядком.

### Змінні оточення

```env
NEXT_PUBLIC_STORE_DOMAIN="nextjs-headless-store-bgs2ipvn.myshopify.com"
NEXT_PUBLIC_STOREFRONT_API_TOKEN=""      # публічний токен (Headless channel), для браузерних фіч
PRIVATE_STOREFRONT_API_TOKEN=""          # приватний токен, тільки сервер ✅ використовується
SHOP_ID="80046325909"                    # ShopifyScripts (фаза 6), Customer Account
SHOPIFY_WEBHOOK_SECRET=""                # client secret Dev Dashboard app (HMAC), фаза 8
# Пізніше:
# PUBLIC_STOREFRONT_ID="0"               # analytics, фаза 6
# PUBLIC_CUSTOMER_ACCOUNT_API_CLIENT_ID=""
# CUSTOMER_ACCOUNT_SESSION_SECRET=""
```

Версію Storefront API задає встановлений `@shopify/hydrogen` (2026.10 → `2026-10`), окремої змінної немає.

## 4. Shopify: що потрібно для повноцінної роботи

| #   | Що                                                          | Статус | Як                                                                                                                                |
| --- | ----------------------------------------------------------- | ------ | --------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Dev store (`nextjs-headless-store-bgs2ipvn`, plan Plus dev) | ✅     | —                                                                                                                                 |
| 2   | Storefront API доступ (публічний токен)                     | ✅     | працює з `2026-10`                                                                                                                |
| 3   | Авторизація CLI для Admin API (`shopify store execute`)     | ⚠️     | працює з 11 скоупами; для metaobjects, inventory і discounts потрібна повторна `shopify store auth` (повний список у README)      |
| 4   | Headless channel: **приватний** токен (`shpat_…`)           | ✅     | Admin → Sales channels → Headless → storefront → Private access token                                                             |
| 5   | Товари опубліковані в Headless channel                      | ✅     | 15 товарів приходять через Storefront API                                                                                         |
| 6   | Контент під дизайн (товари, колекції, зображення)           | ❌     | ніша обрана (кава + кераміка, розділ 4.1); сноуборди видалити, каталог залити через CLI                                           |
| 7   | Меню `main-menu` / footer                                   | ⚠️     | є `main-menu` з посиланнями на `*.myshopify.com`; треба мапити на локальні роути                                                  |
| 8   | Dev Dashboard app для webhooks                              | ❌     | legacy custom apps в адмінці з 01.01.2026 створити не можна; app через Dev Dashboard + `shopify.app.toml` з webhook subscriptions |
| 9   | Ринки US/CA, валюти USD/CAD                                 | ✅     | враховуємо у фазі Markets                                                                                                         |
| 10  | Customer Accounts (new)                                     | —      | повна версія                                                                                                                      |
| 11  | Застосунок Shopify Bundles                                  | ❌     | безкоштовний, ставиться в адмінці; потрібен для фіксованих бандлів                                                                |

## 4.1. Каталог і контент

**Ніша:** specialty coffee + кераміка (рішення 2026-12-23). Обрано з огляду на фото: варіанти кави (вага × помел) не змінюють картинку, а глазурі кераміки перефарбовуються з одного packshot-а для swatches.

**Моделювання даних:**

| Шар          | Що там                                                                                     |
| ------------ | ------------------------------------------------------------------------------------------ |
| Нативні поля | товари, варіанти, опції зі swatches, колекції, зображення, ціни, SEO-поля                  |
| Metafields   | кава: походження, обсмаження, смакові ноти, висота; кераміка: об'єм, матеріал, посудомийка |
| Metaobjects  | секції головної (hero, промо, історії), `gift_tier`                                        |
| Navigation   | header / footer menu                                                                       |
| Код          | тільки структура й UI, без хардкоду текстів і картинок                                     |

**Асортимент (чернетка):**

- Кава: 6–8 сортів, варіанти «вага × помел» (250 г / 1 кг × зерно / еспресо / фільтр)
- Кераміка: 6–8 позицій (чашки, філіжанки, тарілки, dripper), варіант «глазур» зі swatches
- Сувеніри-подарунки: 3–4 товари під тири
- Колекції: Coffee, Ceramics, Brewing gear, Bestsellers, Gifts (прихована)
- Тестові стани: compare-at ціни, частина варіантів sold-out
- Фото: Unsplash / Pexels / Burst (безкоштовні, комерційне використання дозволене), прогалини — генерація

**Подарунки за тирами** (фаза 5):

- Тири за замовчуванням: $40 — листівки, $75 — шопер, $120 — мініфіліжанка
- Безкоштовність гарантує Shopify, не фронт: автоматична знижка Buy X Get Y («покупка від $X» → подарунок −100%)
- Подарункові товари мають реальну ціну й тег `gift`, опубліковані в Headless, приховані з колекцій і пошуку
- Metaobject `gift_tier` (поріг, товар, текст) → прогрес-бар і автододавання/видалення gift-лінії в корзині
- Перевірити: чи входить ціна подарунка в поріг знижки

**Бандли:**

| Тип              | Приклад                                           | Механізм                                                                                          | Коли                             |
| ---------------- | ------------------------------------------------- | ------------------------------------------------------------------------------------------------- | -------------------------------- |
| Фіксований набір | Pour-over starter: dripper + 2 чашки + 250 г кави | Shopify Bundles: варіант з `components`, у корзині `ComponentizableCartLine.lineComponents`       | дані з каталогом, UI у фазах 4–5 |
| Mix & match      | «Збери бокс»: 3 сорти −15%                        | UI в Next + автоматична знижка; злиття в одну лінію — Cart Transform function (Dev Dashboard app) | повна версія                     |
| Add-ons          | подарункова упаковка, листівка з текстом          | дочірня лінія через `parentRelationship`                                                          | повна версія                     |

## 4.2. Дизайн

**Рішення (2026-12-23):** структура й UX-патерни з [Vercel Shop](https://github.com/vercel/shop) (MIT), візуальна мова своя, референс — [simak.com.ua](https://simak.com.ua/) (кераміка). Беремо принципи, не копіюємо логотип, фото, тексти й верстку.

| Що              | Як                                                                                                                              |
| --------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| Палітра         | темний еспресо `#26211A` + кремовий `#EFDFC8`, секції чергуються; колір дають товари                                            |
| Шрифт           | Manrope (`next/font`): великі заголовки 800 з щільним трекінгом, текст 400/700                                                  |
| Форми           | картки з радіусом ~20px, секції/футер ~40px («аркуші»)                                                                          |
| Картки товарів  | кольоровий фон з глазурі (swatch / metafield), не вручну                                                                        |
| Секції головної | простий hero (заголовок, підзаголовок, CTA, одне фото; **без bento-сітки**), категорії-плитки, підбірки товарів, «Чому ми», FAQ |
| Фільтри         | колір — кольорові чипи; повний каталог з фільтрами тільки на сторінці колекції                                                  |

Відмінності від референсу: контраст тексту на темному не нижче WCAG AA (без 65% прозорості); кольоровий фон + skeleton замість порожніх темних карток; без попапу на вході.

## 5. Роадмап MVP

Кожна фаза закінчується зеленими `npm run lint`, `typecheck`, `build`.

### Фаза 0. Baseline ✅ (2026-12-23)

- [x] Аудит коду, пакетів, стору
- [x] Апгрейд у межах мажорних версій (Next 16.5.3, React 19.3.1 тощо)
- [x] Storefront API `2025-10` → `2026-10`
- [x] Прибрано зайве: `zustand`, `@graphql-codegen/client-preset`, стартові svg, невикористані компоненти
- [x] Актуалізовано `dev-plan.md`, `CLAUDE.md`, `README.md`
- [x] Закомітити baseline
- [x] Приватний токен
- [ ] Пункти 3, 6 з розділу 4 (CLI auth, рішення по контенту)

### Фаза 1. Міграція на Hydrogen ✅ (2026-12-23)

- [x] `@shopify/hydrogen` 2026.10.5 + skills у `.claude/skills` і `.agents/skills` (`npx @shopify/hydrogen setup` на Windows падає з `spawn npm ENOENT`: ставимо пакет через `npm install`, потім `npx hydrogen skills sync`)
- [x] Env на канонічних іменах; без fallback на mock.shop (реальний стор, відсутній env = помилка)
- [x] `lib/i18n.ts`, `lib/route-templates.ts`, `lib/storefront-client.ts` (фабрики), `lib/storefront.ts` (request-scoped `private` + buyer IP), `lib/storefront-static.ts` (`private_no_buyer_context`)
- [x] `src/proxy.ts`: `handleShopifyRoutes` + cart handlers (`/api/cart`, `/checkout`, permalinks, `/graphiql`); `not-found.tsx` з `handleShopifyRedirects`; `robots.ts`
- [x] TS-плагін `@shopify/hydrogen/ts-plugin`; згенеровані `*-graphql-env.d.ts` у `.gitignore`
- [x] `typecheck` = `tsc --noEmit && hydrogen gql check --fail-on-warn`; `dev` = `hydrogen skills check --mode=warn && next dev`
- [x] Catalog reads у `lib/catalog/*` (`gql()` + `"use cache"` + теги), ціни через `formatMoney` (`lib/money.ts`)
- [x] Сторінки переведені на нові типи, тексти EN, `lang="en"`; помилки GraphQL більше не ковтаються
- [x] Видалено `@shopify/storefront-api-client`, `@shopify/api-codegen-preset`, `@graphql-codegen/cli`, `.graphqlrc.ts`, `src/lib/shopify/`
- [x] `partialPrefetching: true` (Next 16.5 вимагає явного значення разом із `cacheComponents`)
- [x] `.gitignore` переписаний: `.env.example` тепер комітиться (раніше ігнорувався), Playwright, IDE, Claude local settings
- [x] Smoke: `/`, колекції, PDP, `/api/cart`, `/graphiql`, `/admin` → адмінка, `/robots.txt` (public cache)

Відомі обмеження на потім:

- Неіснуючий handle віддає 404-UI з `noindex`, але HTTP 200: `notFound()` викликається всередині `<Suspense>` після старту стріму. Вирішувати у фазі 7.
- `/admin` редиректить клієнтським `NEXT_REDIRECT` зі стріму, не 30x (обмеження `redirect()` у Next).

### Фаза 2. App shell і дизайн-система ✅ (2026-12-23)

- [x] Дизайн-токени у `globals.css` (`@theme`) за розділом 4.2: еспресо / крем / paper, радіуси `rounded-card` (20px) і `rounded-sheet` (40px), утиліта `container-page`; Manrope через `next/font` (`src/lib/fonts.ts`)
- [x] `layout.tsx` як статичний shell: metadata з `src/lib/site.ts`, skip link, єдиний `<main id="main">`
- [x] Header (меню `main-menu` з Shopify → локальні роути через `getStandardRoute`, `src/lib/catalog/menus.ts`), Footer (`footer`-меню), mobile nav на `Sheet`, кнопка корзини (`/cart` з'явиться у фазі 5)
- [x] shadcn: `Sheet`, `Dialog`, `Skeleton`, `Badge`, `Input`, `Select`; розмір кнопки `pill` для CTA
- [x] `loading.tsx` (skeleton сітки), `not-found.tsx`, `error.tsx` (`retry`), `global-error.tsx`
- [x] «Shop all» — smart-колекція `all` у сиді (Storefront не має вбудованої)

Що лишалось на фазу 3 (закрито у фазі 3): головна на старому макеті Funiro; старі картки; заголовок колекції `h2`; LCP-картинка без `loading="eager"`.

### Фаза 1.5. Каталог у сторі (≈1 день)

- [x] Повторна `shopify store auth` з повним списком скоупів
- [x] Видалити демо-сноуборди (зі списком на погодження); Gift Card залишено
- [x] Metafield і metaobject definitions з доступом для Storefront API
- [x] Товари, варіанти, залишки, фото, колекції, публікація в Headless, меню: відтворюваний сид `npm run seed` (`scripts/seed/`)
- [x] Подарункові товари (тег `gift`, прихована колекція `gifts`)
- [x] Доступність у маркетах US/CA: залишки мають бути на «Shop location», бо тільки вона входить у профіль доставки. Крок сиду `stock`.
- [ ] Фіксований бандл (після встановлення Shopify Bundles)
- [ ] Порядок у ручних колекціях не береться з `selections`; виставити через `collectionReorderProducts`

### Фаза 3. Головна і колекції ✅ (2026-12-24)

- [x] Home із секцій на metaobjects: `landing_page` `home` → список секцій (`list.mixed_reference`): hero, плитки колекцій, підбірка товарів з колекції, «Чому ми», FAQ (`<details>`). Власник переставляє/додає секції в адмінці. Сид: крок `content` (`scripts/seed/content.json`), читання: `src/lib/catalog/content.ts`. Старий Funiro і `public/figma` видалено
- [x] `collections/[handle]`: skill `hydrogen-collection-browser`: `CollectionProvider`, GET-форма з `action` (працює без JS), фільтри з `FilterValue.input`, кольорові чипи для swatch-фільтрів, ціна з debounce, чипи активних фільтрів, сортування, курсорна пагінація посиланнями
- [x] `ProductCard`: тонований фон з глазурі (swatch обраного варіанта), «From» для діапазону цін, compare-at, Sold out / Sale, свотчі; `ProductView` для аналітики; LCP: перші 4 картки eager, hero `preload`. `ProductGrid`, empty states (порожня колекція / нічого не знайдено за фільтрами). Заголовок колекції — `h1`
- [x] `generateStaticParams` для колекцій (+ metadata на build), handles товарів без подарунків
- [x] `next/image` через custom loader на CDN Shopify (`width=`), без Next optimizer

Нотатки:

- Фільтри налаштовані в **Shopify Search & Discovery** (2026-12-24, лише через адмінку: Admin API не має мутацій для фільтрів). Порядок: Product type, Color, Roast level, Size, Grind, Price, Availability. «Color» — це category metafield `shopify.color-pattern`, згрупований за кольором таксономії (Blue = Cobalt + Ocean), окремого джерела «Glaze» Search & Discovery не пропонує.
- Баг Hydrogen 2026.10.5: Storefront повертає `taxonomyMetafield: {namespace, key, value}`, а collection-хелпери Hydrogen працюють з `{key: "namespace.key"}`. Адаптер — `src/lib/filter-shapes.ts`; прибрати, коли Hydrogen виправить.
- Групи фільтрів, що нічого не звужують (одне значення або лише нулі), ховаються, якщо не вибрані.
- Partial Prefetching вимагає читати `params` всередині `<Suspense>`, тож невідома колекція й далі віддає 404-UI з HTTP 200 (обмеження фази 1, вирішувати у фазі 7).
- Контент і каталог кешуються на години (`cacheLife("hours")`); зміни в адмінці до фази 8 (webhooks) видно лише після рестарту dev-сервера або закінчення кешу.

### Фаза 4. PDP (≈2 дні)

- [x] Skill `hydrogen-variant-form`: `getSelectedProductOptions`, `selectedOrFirstAvailableVariant`, `adjacentVariants`, синхронізація з URL (`router.replace`, без скролу), опції — GET-посилання (працюють без JS), swatches глазурі, sold out закреслено, але клікабельно
- [x] Галерея на `next/image` (custom loader): зображення обраного варіанта + мініатюри
- [x] Ціна, compare-at, наявність; `Add to cart` через `canAddToCart` (Add to cart / Select options / Sold out), кількість, помилки корзини; `CartProvider` у layout + Standard Actions script; лічильник корзини в header
- [ ] Gift card / selling plans: коректна поведінка (без підписок у MVP). Зараз: товари з тегом `gift` → 404, `isGiftCard` і `requiresSellingPlan` читаються; самого gift card товару в сторі ще немає
- [x] Metafields на PDP (походження, смакові ноти, об'єм тощо) + `descriptionHtml`
- [ ] Фіксований бандл: склад набору на PDP
- [x] Відгуки без додатка (рішення 2026-12-24): metaobject `customer_review` (`product_review` зарезервований Shopify; товар, оцінка, заголовок, текст, автор, дата), модерація — вбудований статус Active/Draft (publishable); товар посилається на відгуки через `custom.reviews`, бо Storefront не фільтрує metaobjects за полем; середня оцінка й кількість — у стандартні `reviews.rating` / `reviews.rating_count`. Зроблено: 18 демо-відгуків для 8 товарів (крок сиду `reviews`), блок на PDP + рейтинг біля заголовка, зірки на картках. Залишилось (не MVP): форма «залишити відгук» — після Dev Dashboard app (Admin-токен, той самий додаток, що для webhooks у фазі 8); «verified buyer» — через Customer Account API

### Фаза 5. Корзина і checkout (≈2 дні)

- [ ] Skill `hydrogen-cart-ui`: `AppShell` + `CartProvider` + `useSuspenseCart`
- [ ] `/cart` з progressive enhancement (працює без JS)
- [ ] Skill `hydrogen-cart-drawer`: drawer у layout, a11y (focus trap, `aria-live`)
- [ ] Quick add (рішення 2026-12-24): кнопка на `ProductCard`. Один варіант → додає одразу й відкриває drawer; кілька варіантів → діалог з тим самим variant form, що на PDP (`ProductView context="dialog"`)
- [ ] Додавання, зміна кількості, видалення, discount code
- [ ] Перехід на `cart.checkoutUrl`
- [ ] Подарунки за тирами: прогрес-бар, автододавання/видалення gift-лінії, бейдж «Gift» (розділ 4.1)
- [ ] Бандл у корзині: розкриття `lineComponents`

### Фаза 6. Runtime scripts і аналітика (≈0.5 дня)

- [ ] Skill `hydrogen-setup` крок 7: `ShopifyScripts` (`SHOP_ID`), хук навігації
- [ ] Skill `hydrogen-analytics`: consent-gated `page_viewed`, `product_viewed`, `product_added_to_cart`, `checkout_started`
- [ ] Vercel Analytics / Speed Insights

### Фаза 7. SEO і помилки (≈1 день)

- [ ] `generateMetadata` для home / collection / product: title, description, canonical, Open Graph
- [ ] JSON-LD `Product`, `BreadcrumbList`, `Organization`
- [ ] `robots.ts` (skill `hydrogen-robots-txt`), `sitemap.ts`
- [ ] Помилки GraphQL → лог + 500; відсутній ресурс → справжній HTTP 404 (див. обмеження фази 1)

### Фаза 8. Revalidation і deploy (≈1 день)

- [ ] Dev Dashboard app + `shopify.app.toml`: webhooks `products/*`, `collections/*`, `inventory_levels/update` → `/api/revalidate`
- [ ] Перевірка HMAC (`X-Shopify-Hmac-Sha256`, `SHOPIFY_WEBHOOK_SECRET`), мапінг topic → теги, `revalidateTag(tag, "max")`
- [ ] Vercel project + env (Preview / Production)
- [ ] CI (GitHub Actions): `format:check`, `lint`, `typecheck` (з `gql check`), `build`

### Фаза 9. QA (≈1–2 дні)

- [ ] Сценарії: home → collection → PDP → add to cart → checkout; зміна кількості; видалення; reload зі збереженою корзиною
- [ ] Playwright e2e для сценаріїв вище; skill `hydrogen-smoke-test`
- [ ] Ширини 320–1440, Lighthouse (performance / a11y / SEO), консоль без помилок

**Оцінка MVP: ≈12–15 робочих днів**, якщо дизайн і контент готові до початку фази 2.

## 6. Повна версія (після MVP)

| Блок          | Що                                                                                | Інструмент                                       |
| ------------- | --------------------------------------------------------------------------------- | ------------------------------------------------ |
| Акаунти       | логін (Customer Account API, OAuth), профіль, історія замовлень, адреси           | skill `hydrogen-customer-account`                |
| Пошук         | predictive search у header, сторінка `/search` з фільтрами                        | `hydrogen-predictive-search`, collection browser |
| Markets       | US/CA, валюти, локалі (`/en-ca`), перемикач країни                                | `hydrogen-markets`                               |
| Checkout UX   | Shop Pay / accelerated checkout на PDP і в корзині                                | `hydrogen-shop-pay`                              |
| Корзина+      | нотатки, атрибути, upsell (`productRecommendations`), free shipping bar           | `hydrogen-cart-metafields`                       |
| Бандли+       | mix & match бокси, add-ons (упаковка, листівка)                                   | Cart Transform function, `parentRelationship`    |
| Підписки      | кава за підпискою (selling plans)                                                 | Shopify Subscriptions app                        |
| Контент       | metaobjects для інших сторінок, draft mode preview                                | Storefront API metaobjects, Next `draftMode`     |
| Engagement    | wishlist, форма відгуків (metaobjects, фаза 4 + Dev Dashboard app), back-in-stock | metaobjects / metafields                         |
| Observability | Sentry / OpenTelemetry через `instrumentation.ts`, логування помилок Shopify      | —                                                |
| Performance   | `experimental.turbopackRustReactCompiler`, partial prefetching, view transitions  | Next 16.5                                        |
| Безпека       | CSP через Hydrogen request handlers                                               | `hydrogen-request-handlers`                      |
| Тулінг        | ESLint 10, TypeScript 7 (native), `@types/node` під Node 24                       | після сумісності з `eslint-config-next`          |

## 7. Відкриті питання

1. ~~Дизайн~~ — вирішено: C на основі Simak (розділ 4.2).
2. ~~Контент vs дизайн~~ — вирішено: міняємо асортимент (розділ 4.1).
3. Мова/ринок: EN, US/CA (UI вже англійською).
4. **Webhook-и.** Хто створює app у Dev Dashboard (потрібен доступ до організації `oleg.inyakhin.dev`).

## 8. Ризики

- Hydrogen 2026.10 — нове покоління SDK: API ще може змінюватися між релізами. Тримати skills синхронними (`hydrogen skills sync`) і зважати на встановлені типи.
- `cacheComponents` + request-scoped клієнт: будь-який `headers()` у каталожному коді робить сторінку динамічною. Каталог — тільки через static client.
- Без приватного токена всі серверні запити ділять один rate-limit бакет публічного токена.
- Без webhook-ів дані оновлюються лише за `cacheLife` (години).
