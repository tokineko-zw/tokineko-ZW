type Step = 'chart_form_start' | 'chart_result_view' | 'booking_click';

// Use only the site's existing analytics integration. Never attach form values or routes.
export function chartEvent(step: Step) {
  try {
    const w = window as Window & {gtag?: (...args: unknown[]) => void};
    w.gtag?.('event', step, {
      page_location: w.location.origin + '/', page_title: 'Tokineko', page_referrer: '',
    });
  } catch {
    // Analytics must never interrupt chart generation or booking.
  }
}
