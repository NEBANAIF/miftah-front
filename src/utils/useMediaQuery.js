import { useEffect, useState } from 'react';

/** true while the browser window matches the CSS media query, e.g. useMediaQuery('(max-width: 767px)') for phones. */
export function useMediaQuery(query) {
  const read = () => typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia(query).matches;
  const [matches, setMatches] = useState(read);
  useEffect(() => {
    if (typeof window.matchMedia !== 'function') return undefined;
    const mq = window.matchMedia(query);
    const onChange = () => setMatches(mq.matches);
    onChange();
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, [query]);
  return matches;
}

export const usePhone = () => useMediaQuery('(max-width: 767px)');
