/** Brand copy owned by the app. Catalog content comes from Shopify. */
export const site = {
  name: "Kiln & Bean",
  tagline: "Small-batch coffee and stoneware for slow mornings.",
  description:
    "Specialty coffee roasted in small batches and hand-glazed stoneware to drink it from.",
  /** Shop time zone (Settings > General in the admin). */
  timeZone: "America/New_York",
  menus: {
    main: "main-menu",
    footer: "footer",
    footerHelp: "footer-help",
  },
  /**
   * "Your Privacy Choices", created by Shopify. Its form needs a theme script,
   * so the app adds its own control (`DataOptOut`).
   */
  privacyChoicesPage: "data-sharing-opt-out",
  /** Handles of `landing_page` metaobjects (scripts/seed/content.json). */
  landingPages: {
    home: "home",
  },
} as const;
