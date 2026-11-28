import { useEffect, useState } from 'react';

/**
 * Track the most visible section for navigation highlighting.
 * @param {string[]} ids
 * @returns {string}
 */
export function useActiveSection(ids) {
  const [activeId, setActiveId] = useState(ids[0] || '');
  const idsKey = JSON.stringify(ids);

  useEffect(() => {
    if (!('IntersectionObserver' in window)) return undefined;
    const targetIds = JSON.parse(idsKey);
    const elements = targetIds.map((id) => document.getElementById(id)).filter(Boolean);
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((left, right) => right.intersectionRatio - left.intersectionRatio);
        if (visible[0]?.target.id) setActiveId(visible[0].target.id);
      },
      { rootMargin: '-20% 0px -65% 0px', threshold: [0, 0.1, 0.25, 0.5] },
    );
    elements.forEach((element) => observer.observe(element));
    return () => observer.disconnect();
  }, [idsKey]);

  return activeId;
}
