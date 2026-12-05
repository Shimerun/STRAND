import { site } from '../../data/site.js';
import { bookingEnabled, externalBookingUrl, phoneOnly } from '../../lib/booking.js';
import { BOOKING_ID } from '../../lib/scroll.js';
import { EVENTS } from '../../lib/track.js';
import BookButton from '../BookButton.jsx';
import Button from '../Button.jsx';
import Reveal from '../Reveal.jsx';
import Section from '../Section.jsx';
import SectionTitle from '../SectionTitle.jsx';
import BookingForm from './BookingForm.jsx';
import BookingSummary from './BookingSummary.jsx';
import SuccessState from './SuccessState.jsx';
import Ticket from './Ticket.jsx';
import { useAvailability } from './useAvailability.js';
import { useBookingForm } from './useBookingForm.js';

// No web app configured: a form that cannot send would waste the visitor's time, so offer the phone.
function Unavailable() {
  return (
    <div className="space-y-6">
      <p className="text-lg leading-relaxed">{site.ui.form.unavailable}</p>
      <Button href={`tel:${site.phone}`} track={{ name: EVENTS.callClick, where: 'booking_unavailable' }} data-own-cta className="w-full md:w-auto">
        {site.phoneDisplay}
      </Button>
    </div>
  );
}

// No web app, but the shop's EasyWeek page takes bookings: lead there, with the phone as the other way.
function External() {
  return (
    <div className="space-y-6">
      <p className="text-lg leading-relaxed">{site.ui.form.external}</p>
      <div className="flex flex-col gap-3 md:flex-row">
        <BookButton track={{ where: 'booking_external' }} data-own-cta className="w-full md:w-auto" />
        <Button variant="ghost" href={`tel:${site.phone}`} track={{ name: EVENTS.callClick, where: 'booking_external' }} className="w-full md:w-auto">
          {site.phoneDisplay}
        </Button>
      </div>
    </div>
  );
}

function OnlineBooking() {
  const availability = useAvailability();
  const form = useBookingForm(availability);
  const success = form.status === 'success';
  return (
    <BookingSection online summary={!success && <BookingSummary form={form} className="mt-10 hidden lg:block" />}>
      <div aria-live="polite">{success && <SuccessState />}</div>
      {success ? (
        <>
          <Ticket booked={form.booked} />
          <Button variant="ghost" onClick={form.again} className="mt-6 w-full sm:w-auto">
            {site.ui.cta.bookAgain}
          </Button>
        </>
      ) : (
        <BookingForm form={form} availability={availability} />
      )}
    </BookingSection>
  );
}

function BookingSection({ online, summary, children }) {
  const { cta, form: copy } = site.ui;

  return (
    // The shears fade out as this section comes up, so it needs no gutter for them: the form gets even sides.
    <Section id={BOOKING_ID} gutter={false} data-scissors-end>
      <div className="grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:gap-16">
        <div>
          <div className="lg:sticky lg:top-[calc(theme(spacing.header)+2rem)]">
            <SectionTitle>{phoneOnly ? cta.bookByPhone : copy.title}</SectionTitle>
            {online && (
              <Reveal as="p" className="mt-4 leading-relaxed text-concrete md:text-lg">
                {copy.subtitle}
              </Reveal>
            )}
            {summary}
          </div>
        </div>

        {/* data-own-cta-region: the mobile bar steps aside once the form reaches the middle of the screen. */}
        <div data-own-cta-region={online} className="rounded border border-line bg-surface p-4 sm:p-5 md:p-8">
          {children}
        </div>
      </div>
    </Section>
  );
}

export default function Booking() {
  if (bookingEnabled) return <OnlineBooking />;
  return <BookingSection>{externalBookingUrl ? <External /> : <Unavailable />}</BookingSection>;
}
