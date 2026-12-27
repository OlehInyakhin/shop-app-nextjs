"use client";

import { createProductComponents } from "@shopify/hydrogen/react";

import type { ProductFormData } from "@/lib/catalog/products";

// Typed variant-form bindings shared by the buy box components
// (hydrogen-variant-form skill).
export const { ProductProvider, useProduct, useProductForm } =
  createProductComponents<ProductFormData>();
