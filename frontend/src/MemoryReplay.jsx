import DecodeHeading from './DecodeHeading';
import { useEffect, useRef, useState } from 'react';
import useCenteredReplay from './useCenteredReplay.jsx';
import { EvidenceImage } from './MemoryFlow';
import { reduced } from './atlas/Scene';

// Drive the same local question form that a visitor uses. No model or API calls.
const prompts = [
  'Why did this happen?',
  'What should I check first?',
  'What is a safer fix?',
  'How do I verify it?',
];

export default function MemoryReplay({ incident }) {
  const root = useRef(null);
  const [track, beat, , centered] = useCenteredReplay(prompts.length * 2 - 1);
  const step = Math.floor(beat / 2);
  const complete = beat % 2 === 1;
  const [manual, takeOver] = useState(false);
  useEffect(() => {
    if (manual || !centered) return;
    const panel = root.current;
    const form = panel.querySelector('form.ask');
    const input = form.elements.question;
    const answer = panel.querySelector('[role="status"]');
    const preference = document.querySelector(
      '.field .ambientPreference input',
    );
    const media = matchMedia('(prefers-reduced-motion: reduce)');
    let timer,
      index = step,
      lastValue = '';
    function type(value) {
      input.value = lastValue = value;
      input.scrollLeft = input.scrollWidth;
    }
    function play(finish = false) {
      const text = prompts[index];
      panel.dataset.phase = 'writing';
      let cursor = 0;
      function letter() {
        type(text.slice(0, ++cursor));
        timer = setTimeout(
          cursor < text.length ? letter : ask,
          cursor < text.length ? 58 : 450,
        );
      }
      function ask() {
        panel.dataset.phase = 'press';
        timer = setTimeout(
          () => {
            form.requestSubmit();
            panel.dataset.phase = 'answer';
            index = (index + 1) % prompts.length;
            timer = setTimeout(play, 6200);
          },
          finish ? 0 : 210,
        );
      }
      if (finish) {
        type(text);
        ask();
      } else letter();
    }
    function stop(keepInput = false) {
      clearTimeout(timer);
      if (!keepInput && input.value === lastValue) type('');
      delete panel.dataset.phase;
      answer.removeAttribute('aria-live');
    }
    function sync() {
      stop();
      if (reduced() || preference?.checked || document.hidden) return;
      answer.setAttribute('aria-live', 'off');
      play(complete);
    }
    sync();
    document.addEventListener('visibilitychange', sync);
    media.addEventListener('change', sync);
    preference?.addEventListener('change', sync);
    return () => {
      stop(
        form.contains(document.activeElement) ||
          panel.dataset.phase === 'answer',
      );

      document.removeEventListener('visibilitychange', sync);
      media.removeEventListener('change', sync);
      preference?.removeEventListener('change', sync);
    };
  }, [manual, step, centered, complete]);
  return (
    <div className="centerTrack askTrack" ref={track}>
      <div
        ref={root}
        className="memoryReplay"
        onFocusCapture={() => takeOver(true)}
        onPointerDownCapture={(e) => {
          if (e.target.closest('button,input')) takeOver(true);
        }}
      >
        <MemoryGuide c={incident} />
      </div>
    </div>
  );
}

function MemoryGuide({ c }) {
  const [selected, choose] = useState(null);
  const [expanded, expand] = useState(false);
  const input = useRef(null);
  const topics = [
    [
      prompts[0],
      /why|cause|happen/,
      'All 20 connections were busy when the payment request timed out.',
      c.cause +
        ' The gateway returned HTTP 502 because the API could not borrow a connection before its deadline. Check the pool log alongside the failed request.',
      1,
    ],
    [
      'Explain the log',
      /log|error|message/,
      'The pool reached its configured limit.',
      c.log + '. ' + c.cause,
      0,
    ],
    [
      prompts[1],
      /first|check|debug/,
      'Check for leaks and slow transactions before adding connections.',
      c.check,
      3,
    ],
    [
      prompts[2],
      /fix|safe|alternat|remedi/,
      'Limit concurrency until you know how many connections the database can spare.',
      c.fix + ' ' + c.risk,
      2,
    ],
    [
      prompts[3],
      /verif|test/,
      'Replay peak traffic and compare checkout times.',
      c.verify +
        ' Confirm that requests complete without new 502s and that other clients still have room to connect.',
      4,
    ],
    [
      'What should I monitor?',
      /monitor|prevent/,
      'Watch the queue of requests waiting for connections.',
      c.prevent +
        ' Compare wait time with traffic and transaction duration to catch a saturated pool early.',
      4,
    ],
    [
      'Explain the code',
      /code|snippet/,
      'The JavaScript example changes the pool limit and sets a two-second connection timeout.',
      c.code + ' ' + c.fix + ' ' + c.risk,
      1,
    ],
  ];
  function answer(i) {
    choose(i);
    expand(false);
  }
  const topic = topics[selected];
  return (
    <section className="guide">
      <small>Local · Educational</small>
      <DecodeHeading>Ask about this incident</DecodeHeading>
      <div className="promptRow">
        {topics.map(([q], i) => (
          <button
            key={q}
            aria-pressed={selected === i}
            onClick={() => {
              input.current.value = q;
              answer(i);
            }}
          >
            {q}
          </button>
        ))}
      </div>
      <form
        className="ask"
        onSubmit={(e) => {
          e.preventDefault();
          const text = input.current.value.toLowerCase();
          answer(topics.findIndex(([, match]) => match.test(text)));
        }}
      >
        <input
          aria-label="Ask about the incident"
          ref={input}
          name="question"
          placeholder="What should I check?"
          maxLength={180}
          required
        />
        <button>Ask</button>
      </form>
      <div className="replySpace">
        <p role="status">
          {selected === -1
            ? 'No supported answer in this report. Choose a question above.'
            : topic?.[2]}
        </p>
        {topic && (
          <>
            <button
              type="button"
              className="viewAnswer"
              aria-expanded={expanded}
              onClick={() => expand(!expanded)}
            >
              {expanded ? 'View less' : 'View more'}
            </button>
            {expanded && (
              <div className="answerSlide">
                <div className="evidenceArt" aria-hidden="true">
                  <EvidenceImage index={topic[4]} />
                </div>
                <p>{topic[3]}</p>
              </div>
            )}
          </>
        )}
      </div>
      <small>From this walkthrough · No AI request</small>
    </section>
  );
}
