import { createFileRoute, Link } from '@tanstack/react-router'
import { useEffect, useState, type ReactNode } from 'react'

import { Footer, Nav } from '../components/site'
import { formatPrice } from '../data/catalog'
import { getOrderSummary, type OrderSummary } from '../server/orders.functions'

export const Route = createFileRoute('/order/$token')({
  loader: async ({ params }) => {
    try {
      return { order: await getOrderSummary({ data: params.token }) }
    } catch {
      return { order: null }
    }
  },
  head: () => ({
    meta: [{ title: 'Your order | London Koi' }, { name: 'robots', content: 'noindex' }],
  }),
  component: OrderPage,
})

const PRIMARY_BUTTON =
  'inline-block rounded-full bg-amber-400 text-slate-900 font-semibold hover:bg-amber-300 transition-colors shadow-sm px-7 py-3'

function firstName(order: OrderSummary): string {
  return order.buyerName?.split(' ')[0] ?? ''
}

function Delivered({ order, token }: { order: OrderSummary; token: string }) {
  if (order.kind === 'merch') {
    return (
      <>
        <p className="text-slate-700 leading-relaxed mb-4">
          Your Koi Ware order is in. It&rsquo;s packed by hand in Birmingham and most orders
          ship in 5&ndash;10 business days, to the address you gave PayPal.
        </p>
        <p className="text-sm text-slate-500">
          PayPal has emailed your receipt. Keep it handy in case you need to get in touch
          about the order.
        </p>
      </>
    )
  }

  return <MusicDownload order={order} token={token} />
}

/**
 * The single's download. The first time the buyer lands here after paying, the
 * MP3 starts downloading by itself, so it goes straight into the phone's
 * Downloads (Files on iPhone) without another tap. It only starts once per
 * browser, so refreshing or revisiting the page doesn't use up downloads.
 */
function MusicDownload({ order, token }: { order: OrderSummary; token: string }) {
  const href = `/api/download/${token}`
  const [autoStarted, setAutoStarted] = useState(false)

  useEffect(() => {
    if (order.downloadsLeft <= 0) return
    const key = `koi-download-started:${token}`
    try {
      if (window.localStorage.getItem(key)) return
      window.localStorage.setItem(key, '1')
    } catch {
      // Private browsing can refuse storage; the button still works.
      return
    }
    // The endpoint answers with Content-Disposition: attachment, so the browser
    // saves the file and stays on this page.
    const link = document.createElement('a')
    link.href = href
    link.download = ''
    document.body.appendChild(link)
    link.click()
    link.remove()
    setAutoStarted(true)
  }, [href, order.downloadsLeft, token])

  // The automatic download used one up after the page loaded its count.
  const downloadsLeft = Math.max(0, order.downloadsLeft - (autoStarted ? 1 : 0))

  return (
    <>
      <p className="text-slate-700 leading-relaxed mb-6">
        &ldquo;{order.title}&rdquo; is yours to keep.{' '}
        {autoStarted
          ? 'Your download has started — the MP3 is saving to your phone now.'
          : 'Tap below to save the MP3 to your phone.'}{' '}
        Play it on any phone, laptop or car stereo.
      </p>
      {order.downloadsLeft > 0 ? (
        <>
          <a href={href} download className={PRIMARY_BUTTON}>
            {autoStarted ? 'Download again' : 'Download'} &ldquo;{order.title}&rdquo;
          </a>
          <div className="mt-6 rounded-2xl bg-sky-50 border border-sky-200 p-5 text-sm text-slate-700 leading-relaxed">
            <p className="font-semibold text-slate-900 mb-2">Finding it on your phone</p>
            <p className="mb-2">
              <span className="font-semibold">iPhone:</span> if Safari asks, tap{' '}
              <em>Download</em>. The song is saved in the <em>Files</em> app under{' '}
              <em>Downloads</em> — tap it to play.
            </p>
            <p>
              <span className="font-semibold">Android:</span> it&rsquo;s saved to your{' '}
              <em>Downloads</em> folder and plays in any music app.
            </p>
          </div>
          <p className="text-sm text-slate-500 mt-4">
            Bookmark this page — it&rsquo;s your link back to the download.{' '}
            {downloadsLeft} download{downloadsLeft === 1 ? '' : 's'} left.
          </p>
        </>
      ) : (
        <p className="text-slate-700">
          This purchase has been downloaded the maximum number of times. Please get in touch
          if you need another copy.
        </p>
      )}
    </>
  )
}

/**
 * A single's Download button before PayPal has confirmed the payment: shown so
 * the buyer knows where the file will be, but disabled until the order completes.
 */
function LockedDownload({ title }: { title: string }) {
  return (
    <div className="mt-6">
      <button
        type="button"
        disabled
        aria-disabled="true"
        className="inline-block rounded-full bg-slate-200 text-slate-500 font-semibold px-7 py-3 cursor-not-allowed"
      >
        Download &ldquo;{title}&rdquo;
      </button>
      <p className="text-sm text-slate-500 mt-2">
        The Download button activates as soon as your payment is confirmed.
      </p>
    </div>
  )
}

function OrderPage() {
  const { order } = Route.useLoaderData()
  const { token } = Route.useParams()

  let heading: string
  let body: ReactNode

  if (!order) {
    heading = 'Order not found'
    body = (
      <p className="text-slate-700">
        We couldn&rsquo;t find that order. Check the link, or head back to the store.
      </p>
    )
  } else if (order.status === 'completed') {
    heading = `Thank you${firstName(order) ? `, ${firstName(order)}` : ''}!`
    body = <Delivered order={order} token={token} />
  } else if (order.status === 'pending') {
    heading = 'Payment processing'
    body = (
      <p className="text-slate-700 leading-relaxed">
        PayPal is still clearing your payment. Once it goes through, come back to this page
        {order.kind === 'music' ? ' for your download' : ' — your order will ship once it clears'}.
      </p>
    )
  } else if (order.status === 'created') {
    heading = 'Payment not finished'
    body = (
      <p className="text-slate-700 leading-relaxed">
        We haven&rsquo;t confirmed this payment yet. Refresh this page to check again. If PayPal
        shows a charge, keep your receipt and contact us before placing another order.
      </p>
    )
  } else {
    heading = 'Something went wrong'
    body = (
      <p className="text-slate-700 leading-relaxed">
        We couldn&rsquo;t confirm this payment. If PayPal shows you were charged, please get in
        touch with your PayPal receipt and we&rsquo;ll sort it out.
      </p>
    )
  }

  return (
    <main className="bg-sky-50 min-h-screen">
      <Nav />
      <section className="bg-gradient-to-b from-sky-200 via-sky-100 to-sky-50 pt-32 pb-24 px-6">
        <div className="max-w-2xl mx-auto rounded-3xl bg-white border border-sky-200 shadow-sm p-8 sm:p-10">
          <p className="uppercase tracking-[0.3em] text-sky-700 text-sm font-semibold mb-4">
            Your order
          </p>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 mb-6">{heading}</h1>
          {order && (
            <p className="text-sm text-slate-500 mb-6">
              {order.title}
              {order.size ? ` · Size ${order.size}` : ''} · {formatPrice(order.totalCents)}
            </p>
          )}
          {body}
          {order && order.kind === 'music' && ['created', 'pending'].includes(order.status) && (
            <LockedDownload title={order.title} />
          )}
          {order && ['created', 'pending'].includes(order.status) && (
            <button type="button" onClick={() => window.location.reload()} className={`${PRIMARY_BUTTON} mt-6`}>Check payment status</button>
          )}
          <div className="mt-10">
            <Link to="/music" className="text-sm font-semibold text-sky-700 hover:text-slate-900">
              &larr; Back to the store
            </Link>
          </div>
        </div>
      </section>
      <Footer />
    </main>
  )
}
