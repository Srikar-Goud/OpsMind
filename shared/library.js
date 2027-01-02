import { scenarios } from './scenarios.js';
import { examples } from './examples.js';
import { featured, normalize } from './featured.js';
const counts = new Map();
// Stable display ordinals within a topic. Persistence always uses id.
export const library = [
  ...featured,
  ...examples.map(normalize),
  ...scenarios,
].map((lesson) => {
  const n = (counts.get(lesson.category) ?? 0) + 1;
  counts.set(lesson.category, n);
  return { ...lesson, duration: 13, number: String(n).padStart(2, '0') };
});
export function rank(q, items = library) {
  // A leading topic scopes symptom searches just like the category picker.
  const topic = q.trim().toLowerCase();
  const categories = new Set(library.map((c) => c.category));
  for (const category of categories) {
    const name = category.toLowerCase();
    const prefix =
      name === 'authentication' && /^auth(?:\s|$)/.test(topic) ? 'auth' : name;
    if (topic === prefix || topic.startsWith(prefix + ' ')) {
      items = items.filter((c) => c.category === category);
      q = topic.slice(prefix.length).trim();
      break;
    }
  }
  const terms =
    q
      .toLowerCase()
      .match(/[a-z0-9]+/g)
      ?.filter(
        (t) =>
          ![
            'why',
            'is',
            'my',
            'a',
            'the',
            'of',
            'after',
            'issue',
            'out',
            'how',
            'to',
          ].includes(t),
      ) || [];
  return items
    .map((item) => {
      const { title, symptom, log, tech, cause, fix, nodes } = item;
      const score = terms.reduce(
        (sum, t) =>
          sum +
          [
            title,
            log,
            tech,
            symptom,
            cause,
            fix,
            ...nodes,
            ...item.keywords,
          ].reduce(
            (s, v, i) =>
              s + (v.toLowerCase().includes(t) ? (i < 3 ? 5 : 1) : 0),
            0,
          ),
        0,
      );
      return {
        item,
        score:
          score + (q && log.toLowerCase().includes(q.toLowerCase()) ? 100 : 0),
      };
    })
    .filter((x) => !terms.length || x.score)
    .sort((a, b) => b.score - a.score)
    .map((x) => x.item);
}
