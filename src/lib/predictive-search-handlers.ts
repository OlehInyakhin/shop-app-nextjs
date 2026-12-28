import { createPredictiveSearchServerHandlers, gql } from "@shopify/hydrogen";

/** `GET /api/predictive-search`, registered in `proxy.ts`. */
export const predictiveSearchHandlers = createPredictiveSearchServerHandlers({
  fragments: {
    // Tags let the UI drop free cart-tier gifts.
    product: gql(`
      fragment PredictiveSearchProductFragment on Product {
        tags
      }
    `),
  },
});
