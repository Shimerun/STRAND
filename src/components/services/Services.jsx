import { site } from '../../data/site.js';
import Reveal from '../Reveal.jsx';
import Section from '../Section.jsx';
import SectionTitle from '../SectionTitle.jsx';
import PriceMenu from './PriceMenu.jsx';
import PriceNotice from './PriceNotice.jsx';

/**
 * Every service as a price menu (name, price range, time on one row; what it is and the booking link when opened),
 * so they compare at a glance on a phone too: the cuts (`featured` in site.js) first, then care and colour.
 */
export default function Services() {
  const { sections, services: labels } = site.ui;
  const groups = [
    { title: labels.main, services: site.services.filter((service) => service.featured) },
    { title: labels.more, services: site.services.filter((service) => !service.featured) },
  ].filter((group) => group.services.length > 0);

  return (
    <Section id="services">
      <SectionTitle>{sections.services}</SectionTitle>
      <Reveal className="mt-4 max-w-prose sm:mt-5">
        <p className="text-sm leading-relaxed text-concrete md:text-base">{labels.priceNote}</p>
        <PriceNotice className="mt-1" />
      </Reveal>

      {groups.map(({ title, services }) => (
        <Reveal key={title} className="mt-8 md:mt-12">
          <h3 className="text-base normal-case leading-snug tracking-normal">{title}</h3>
          <div className="mt-3">
            <PriceMenu services={services} />
          </div>
        </Reveal>
      ))}
    </Section>
  );
}
