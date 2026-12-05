import { site } from '../data/site.js';
import { assetUrl } from '../lib/assetUrl.js';
import { useMediaQuery } from '../lib/useMediaQuery.js';
import PhotoReveal from './PhotoReveal.jsx';
import Reveal from './Reveal.jsx';
import Section from './Section.jsx';
import SectionTitle from './SectionTitle.jsx';

export default function About() {
  const amenitiesWrap = useMediaQuery('(min-width: 768px)');
  return (
    <Section id="about" tone="surface">
      {/* data-portal: the planes this section flies in as through the hero cut (hero/portalPlanes.js): the photo
          first, from deep in the cut, then the title, the text only as it lands. Inert without the cut. */}
      <div className="grid items-center gap-7 lg:grid-cols-[5fr_6fr] lg:gap-14">
        <div>
          <div data-portal="title">
            <SectionTitle>{site.ui.sections.about}</SectionTitle>
          </div>
          <div data-portal="text" className="mt-8 space-y-5 leading-relaxed text-concrete md:text-lg">
            {site.about.map((paragraph) => (
              <Reveal as="p" key={paragraph} className="first:text-text">
                {paragraph}
              </Reveal>
            ))}
          </div>
        </div>
        <div data-portal="photo">
          <PhotoReveal src={assetUrl(site.images.about)} alt={site.ui.alt.about} width={1260} height={944}
            openBy="inView" className="aspect-[3/2] lg:aspect-[4/3]" />
        </div>
      </div>

      {/* Phones: one line to swipe, bleeding to the left edge and fading out on the right (the end padding lets the
          last item clear the fade), instead of seven stacked rows. Wraps from md up. */}
      <div data-portal="text">
        <Reveal
          as="ul"
          tabIndex={amenitiesWrap ? undefined : 0}
          aria-label={site.ui.amenities}
          className="-ml-5 mt-12 flex gap-2 overflow-x-auto pl-5 pr-12 [mask-image:linear-gradient(to_right,#000_80%,transparent)] [scrollbar-width:none] focus-visible:outline-offset-[-2px] focus-visible:[mask-image:none] md:ml-0 md:mt-16 md:flex-wrap md:overflow-visible md:p-0 md:[mask-image:none]"
        >
          {site.amenities.map((amenity) => (
            <li
              key={amenity}
              className="shrink-0 whitespace-nowrap rounded border border-line px-4 py-2 text-xs font-medium uppercase tracking-heading text-concrete"
            >
              {amenity}
            </li>
          ))}
        </Reveal>
      </div>
    </Section>
  );
}
