import { site } from '../data/site.js';
import { bookingEnabled, externalBookingUrl, phoneOnly } from '../lib/booking.js';
import { scrollToId } from '../lib/scroll.js';
import BookButton from './BookButton.jsx';
import PhoneLink from './PhoneLink.jsx';
import Section from './Section.jsx';

const { faq, sections, cta } = site.ui;
const serviceNote = id => site.services.find(service => service.id === id)?.note;
const LINK = 'inline-flex min-h-11 items-center rounded text-sm font-semibold text-text underline decoration-accent underline-offset-4 hover:text-accent-light';

function Jump({ id, children }) {
  return <a href={`#${id}`} className={LINK} onClick={event => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    scrollToId(id);
  }}>{children}</a>;
}

const call = <PhoneLink where="faq" className={LINK} />;
const rows = [
  [faq.booking, externalBookingUrl ? faq.external : bookingEnabled ? faq.form : faq.phone,
    <BookButton variant="link" className="!normal-case !tracking-normal" track={{ where: 'faq' }} />],
  [faq.barber, phoneOnly ? faq.phone : faq.barberAnswer, phoneOnly ? call : <Jump id="team">{sections.team}</Jump>],
  [faq.price, faq.priceAnswer, <Jump id="services">{cta.services}</Jump>],
  ...(!phoneOnly ? [[faq.today, faq.todayAnswer, call]] : []),
  [faq.move, faq.moveAnswer, call],
  [faq.kids, serviceNote('kids')],
  [faq.perm, serviceNote('perm'), call],
  [faq.location, site.address, <Jump id="contacts">{site.ui.contacts.hours}</Jump>],
];

export default function Faq() {
  return (
    <Section id="faq" gutter={false} className="border-t border-line !py-16 md:!py-24" aria-labelledby="faq-title">
      <div className="grid gap-6 md:gap-9 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:gap-16">
        <h2 id="faq-title" className="self-start text-[1.75rem] leading-tight [overflow-wrap:anywhere] sm:text-4xl">{sections.faq}</h2>
        <div className="min-w-0 border-y border-line">
          {rows.filter(([, answer]) => answer).map(([question, answer, action]) => (
            <details key={question} className="group border-b border-line last:border-b-0">
              <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 rounded-sm py-3 font-semibold leading-snug hover:text-accent-light [&::-webkit-details-marker]:hidden">
                <span className="min-w-0 [overflow-wrap:anywhere]">{question}</span>
                <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true"
                  className="shrink-0 text-accent-light group-open:rotate-45 motion-safe:transition-transform">
                  <path d="M7 2v10M2 7h10" stroke="currentColor" strokeWidth="1.5" />
                </svg>
              </summary>
              <div className="max-w-prose pb-4 pr-5 text-sm leading-relaxed text-concrete sm:text-base">
                <p>{answer}</p>
                {action && <div className="mt-1">{action}</div>}
              </div>
            </details>
          ))}
        </div>
      </div>
    </Section>
  );
}
