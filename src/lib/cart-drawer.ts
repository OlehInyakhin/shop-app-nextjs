/**
 * Open/close helpers of the cart drawer (hydrogen-cart-drawer skill). The
 * native <dialog> owns its open state; nothing is mirrored in React.
 */
export const CART_DRAWER_ID = "cart-drawer";

let openCartConfigured = false;
let retryQueued = false;

function getCartDrawer() {
  if (typeof document === "undefined") return null;
  const drawer = document.getElementById(CART_DRAWER_ID);
  return drawer instanceof HTMLDialogElement ? drawer : null;
}

export function openCartDrawer() {
  const drawer = getCartDrawer();
  if (drawer && !drawer.open) drawer.showModal();
}

export function closeCartDrawer() {
  getCartDrawer()?.close();
}

/** Lets any code open the drawer with `window.Shopify.actions.openCart()`. */
function configureOpenCartAction() {
  if (typeof document === "undefined" || openCartConfigured) return;

  const openCart = window.Shopify?.actions?.openCart;
  if (openCart) {
    openCart.configure({ handler: async () => openCartDrawer() });
    openCartConfigured = true;
    return;
  }
  if (retryQueued || document.readyState === "complete") return;

  // The Standard Actions script is async: it has run by the `load` event.
  retryQueued = true;
  window.addEventListener("load", configureOpenCartAction, { once: true });
}

configureOpenCartAction();
