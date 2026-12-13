import { useEffect, useState } from 'react';
import { fetchReviews } from '../../lib/booking.js';

/**
 * Google reviews for the section `ref` points at, fetched once when it comes into view (every fetch is
 * a paid Places API call, and Google does not allow caching reviews). null until then, or when unavailable.
 */
export function useGoogleReviews(ref) {
  const [reviews, setReviews] = useState(null);

  useEffect(() => {
    const element = ref.current;
    if (!element) return undefined;
    let alive = true;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      fetchReviews()
        .then((result) => {
          if (alive && result) setReviews(result);
        })
        .catch((error) => console.warn('[reviews] could not load Google reviews:', error));
    });
    observer.observe(element);
    return () => {
      alive = false;
      observer.disconnect();
    };
  }, [ref]);

  return reviews;
}
