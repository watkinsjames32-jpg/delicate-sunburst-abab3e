/**
 * Server function wrapper around `storefront.ts`, so the store page can render
 * against what checkout can really do.
 *
 * The availability check reads the environment and calls Shopify with the
 * store's access token, which the browser must never do. A server function
 * keeps that on the server for both entry points: during SSR it runs
 * in-process, and on a client-side navigation to `/music` it is fetched over
 * HTTP — so a Shopify setting added in the Netlify UI, or a
 * product restocked in Shopify, takes effect on the next request either way.
 */

import { createServerFn } from '@tanstack/react-start'

import {
  paypalStorefront,
  outboundStorefronts,
  storeAvailability,
  type StoreAvailability,
} from './storefront'

export const getStoreAvailability = createServerFn().handler(
  async (): Promise<StoreAvailability> => storeAvailability(),
)

/** Shopify availability for the store page's buy buttons. */
export const getOutboundStorefronts = createServerFn().handler(
  async (): Promise<StoreAvailability> => outboundStorefronts(),
)

export const getPaypalStorefront = createServerFn().handler(async (): Promise<StoreAvailability> => paypalStorefront())
