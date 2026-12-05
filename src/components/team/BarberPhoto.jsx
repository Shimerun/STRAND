import { site } from '../../data/site.js';
import { assetUrl } from '../../lib/assetUrl.js';
import Img from '../Img.jsx';
import { barberPhoto, initials } from './photo.js';

export default function BarberPhoto({ barber, width = 800, height = 1000, fallbackClassName = '', sizes, ...props }) {
  const src = barberPhoto(barber.slug);
  const thumb = site.images.teamThumbs[barber.slug];
  return (
    <Img
      src={src}
      srcSet={src && thumb && sizes ? `${assetUrl(thumb.src)} ${thumb.width}w, ${src} ${thumb.fullWidth}w` : undefined}
      sizes={sizes}
      width={width}
      height={height}
      {...props}
      fallback={
        <span aria-hidden="true" className={`flex w-full items-center justify-center font-extrabold text-concrete ${fallbackClassName}`}>
          {initials(barber.name)}
        </span>
      }
    />
  );
}
