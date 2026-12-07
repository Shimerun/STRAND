import { useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { site } from '../../data/site.js';
import { assetUrl } from '../../lib/assetUrl.js';
import Img from '../Img.jsx';
import Lightbox from '../works/Lightbox.jsx';
import ProfileWorks from './ProfileWorks.jsx';

export default function BarberWorks({ barber, inProfile = false }) {
  const [index, setIndex] = useState(null);
  const opener = useRef(null);
  const { team, works: labels } = site.ui;
  const portfolio = site.works.filter(work => work.barber === barber.slug);
  const photos = portfolio.length ? portfolio : site.services.flatMap(service => {
    const src = site.images.services[service.id]?.[barber.slug];
    return src ? [{ src, barber: barber.slug, service: service.id, alt: service.name }] : [];
  });
  const title = portfolio.length ? team.works : team.serviceExamples;
  function open(i, button) {
    opener.current = button;
    setIndex(i);
  }

  if (!photos.length) return null;

  return (
    <section aria-label={title} className={inProfile ? 'mt-10' : 'mt-2'}>
      {inProfile ? (
        <ProfileWorks works={photos} title={title} onOpen={open} />
      ) : (
        <>
          <p className="text-xs font-medium tracking-heading text-concrete">{title}</p>
          <div className="mt-1 grid grid-cols-3 gap-1.5">
            {photos.slice(0, 3).map((work, i) => (
              <button key={work.src} type="button" aria-haspopup="dialog"
                onClick={event => open(i, event.currentTarget)}
                className="relative z-10 aspect-[4/5] overflow-hidden rounded bg-surface">
                <span className="sr-only">{`${labels.openPhoto} ${i + 1} / ${photos.length} · ${barber.name}`}</span>
                <Img src={assetUrl(work.thumb ?? work.src)} alt="" className="h-full w-full object-cover" />
                {i === 2 && photos.length > 3 && (
                  <span className="absolute bottom-1 right-1 rounded bg-bg/85 px-1.5 py-0.5 text-xs font-bold text-text">+{photos.length - 3}</span>
                )}
              </button>
            ))}
          </div>
        </>
      )}
      {index !== null && createPortal(
        <Lightbox works={photos} index={index} onIndexChange={setIndex} onClose={() => setIndex(null)}
          opener={opener.current} manageScroll={!inProfile} title={`${title} · ${barber.name}`} />,
        document.body,
      )}
    </section>
  );
}
