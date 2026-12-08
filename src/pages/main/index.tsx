import { useEffect, useRef, useState } from 'react';
import { Moon, Sun } from 'lucide-react';
import { CloudHero } from '../../components/CloudHero';
import { Logo } from '../../components/Logo';
import { PaletteDifference } from '../../components/PaletteDifference';
import { JaAnimText } from '../../components/JaAnimText';
import { useTheme } from '../../components/ThemeProvider';

const sections = ['Blog', 'About', 'Reach out', 'Theme'] as const;
const paletteSections = [...sections, 'LinkedIn', 'Email'];
type Section = (typeof sections)[number];
const japaneseLabels = {
  Blog: [{ text: 'ブログ', typing: 'burogu' }],
  About: [{ text: 'プロフィール', typing: 'purofi-ru' }],
  'Reach out': [{ text: 'ご連絡', typing: 'gorenraku' }],
};
const themePrompts = {
  dark: [
    { text: 'ダークモード', typing: 'da-kumo-do' },
    { text: 'に', typing: 'ni' },
    { text: '切り替えますか', typing: 'kirikaemasuka' },
  ],
  light: [
    { text: 'ライトモード', typing: 'raitomo-do' },
    { text: 'に', typing: 'ni' },
    { text: '切り替えますか', typing: 'kirikaemasuka' },
  ],
};
// Run the homepage labels at 1.5× the component's natural typing speed.
const japaneseLabelTimings = {
  startDelay: 250 / 1.5,
  keystroke: 95 / 1.5,
  jitter: 30 / 1.5,
  conversionDelay: 280 / 1.5,
  segmentDelay: 160 / 1.5,
};

export function MainPage() {
  const { resolvedTheme, setTheme } = useTheme();
  const nextTheme = resolvedTheme === 'light' ? 'dark' : 'light';
  const navigation = useRef<HTMLElement>(null);
  const reachOut = useRef<HTMLButtonElement>(null);
  const linkedIn = useRef<HTMLAnchorElement>(null);
  const contactLinks = useRef<HTMLDivElement>(null);
  const contactOpenedWithKeyboard = useRef(false);
  const restoringFocus = useRef(false);
  const dismissedPointer = useRef(false);
  const [contactOpen, setContactOpen] = useState(false);
  const [contactActive, setContactActive] = useState<string | null>(null);
  const [hovered, setHovered] = useState<Section | null>(null);
  const [focused, setFocused] = useState<Section | null>(null);
  const active = contactOpen ? 'Reach out' : (focused ?? hovered);
  const activeKey = contactOpen ? 'Contact' : active === 'Theme' ? `Theme-${nextTheme}` : active;
  const [arrowProgress, setArrowProgress] = useState<{ section: Section; count: number } | null>(
    null,
  );
  useEffect(() => {
    setArrowProgress(null);
    if (!active || active === 'Theme' || contactOpen) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setArrowProgress({ section: active, count: 3 });
      return;
    }
    let count = 0;
    let timer: ReturnType<typeof setTimeout>;
    function typeCharacter() {
      setArrowProgress({ section: active!, count: ++count });
      if (count < 3) {
        const delay =
          japaneseLabelTimings.keystroke + (Math.random() * 2 - 1) * japaneseLabelTimings.jitter;
        timer = setTimeout(typeCharacter, delay);
      }
    }
    timer = setTimeout(typeCharacter, 500);
    return () => clearTimeout(timer);
  }, [active, activeKey, contactOpen]);

  function closeContact(restoreFocus = false) {
    dismissedPointer.current = true;
    setContactOpen(false);
    setContactActive(null);
    setHovered(null);
    setFocused(null);
    if (restoreFocus) {
      restoringFocus.current = true;
      // Wait until React removes inert from the original navigation controls.
      requestAnimationFrame(() => {
        reachOut.current?.focus({ preventScroll: true });
        restoringFocus.current = false;
      });
    } else if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
  }
  useEffect(() => {
    if (contactOpen) {
      const initialFocus = contactOpenedWithKeyboard.current
        ? linkedIn.current
        : contactLinks.current;
      initialFocus?.focus({ preventScroll: true });
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key !== 'Escape') return;
      event.preventDefault();
      closeContact(contactOpen);
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [contactOpen]);

  return (
    <>
      <CloudHero exposureScale={active ? (resolvedTheme === 'light' ? 1.2 : 0.8) : 1} />
      <div className="home-composition">
        <div
          className="home-logo"
          data-hidden={Boolean(active) || undefined}
          aria-hidden={Boolean(active) || undefined}
        >
          <Logo />
        </div>
        {active && (
          <JaAnimText
            key={activeKey}
            className="home-japanese-label"
            variant={active === 'Theme' ? 'title' : 'display'}
            data-section={contactOpen ? 'Contact' : active}
            segments={active === 'Theme' ? themePrompts[nextTheme] : japaneseLabels[active]}
            timings={japaneseLabelTimings}
            aria-hidden="true"
          />
        )}
        <PaletteDifference
          target={navigation}
          active={contactOpen ? `Contact-${contactActive ?? ''}` : active}
          sections={paletteSections}
        />
        <nav
          ref={navigation}
          className="home-sections"
          aria-label="Explore yuan.tokyo"
          data-active={active || undefined}
          data-contact-open={contactOpen || undefined}
          onClick={(event) => {
            if (event.target === event.currentTarget) closeContact();
          }}
        >
          {sections.map((label, index) => {
            const text =
              label === 'Theme' ? `${nextTheme === 'dark' ? 'Dark' : 'Light'} mode` : label;
            const content = (
              <>
                {label === 'Theme' &&
                  (nextTheme === 'dark' ? (
                    <Moon
                      className="home-section__icon"
                      strokeWidth={1.5}
                      aria-hidden="true"
                      focusable="false"
                    />
                  ) : (
                    <Sun
                      className="home-section__icon"
                      strokeWidth={1.5}
                      aria-hidden="true"
                      focusable="false"
                    />
                  ))}
                <span className="home-section__label">{text}</span>
                {label !== 'Theme' && active === label && arrowProgress?.section === label && (
                  <span className="home-section__arrow" aria-hidden="true">
                    <svg
                      viewBox="0 0 40 28"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="square"
                      strokeLinejoin="miter"
                      focusable="false"
                    >
                      <path d="M8 3H3V25H8" />
                      {arrowProgress.count >= 2 && <path d="M14 20L26 8M15 8H26V19" />}
                      {arrowProgress.count >= 3 && <path d="M32 3H37V25H32" />}
                    </svg>
                  </span>
                )}
              </>
            );
            const className = `home-section home-section--${index + 1}`;
            const interaction = {
              className,
              inert: contactOpen,
              'aria-hidden': contactOpen || undefined,
              'data-expanded': active === label || undefined,
              onPointerEnter: (event: React.PointerEvent) => {
                if (event.pointerType === 'mouse' && !dismissedPointer.current) setHovered(label);
              },
              onPointerMove: (event: React.PointerEvent) => {
                if (event.pointerType === 'mouse' && (event.movementX || event.movementY)) {
                  dismissedPointer.current = false;
                  setHovered(label);
                }
              },
              onPointerLeave: () => setHovered(null),
              onFocus: (event: React.FocusEvent<HTMLElement>) => {
                if (!restoringFocus.current && event.currentTarget.matches(':focus-visible'))
                  setFocused(label);
              },
              onBlur: () => setFocused(null),
            };
            return label === 'Blog' || label === 'About' ? (
              <a key={label} {...interaction} href={label === 'Blog' ? '/blog' : '/about-me'}>
                {content}
              </a>
            ) : (
              <button
                key={label}
                {...interaction}
                ref={label === 'Reach out' ? reachOut : undefined}
                type="button"
                aria-expanded={label === 'Reach out' ? contactOpen : undefined}
                aria-controls={label === 'Reach out' ? 'home-contact-links' : undefined}
                onClick={(event) => {
                  if (label === 'Theme') {
                    setTheme(nextTheme);
                    setHovered(null);
                    setFocused(null);
                    event.currentTarget.blur();
                    return;
                  }
                  setHovered(null);
                  setFocused(null);
                  setContactActive(null);
                  contactOpenedWithKeyboard.current = event.detail === 0;
                  setContactOpen(true);
                }}
              >
                {content}
              </button>
            );
          })}
          <div
            ref={contactLinks}
            id="home-contact-links"
            className="home-contact-links"
            tabIndex={-1}
            inert={!contactOpen}
            aria-hidden={!contactOpen}
          >
            <a
              ref={linkedIn}
              className="home-section home-contact"
              href="https://www.linkedin.com/in/john-dejia-yuan/"
              target="_blank"
              rel="noopener noreferrer"
              data-expanded={(contactOpen && contactActive === 'LinkedIn') || undefined}
              onPointerEnter={() => setContactActive('LinkedIn')}
              onPointerLeave={() => setContactActive(null)}
              onFocus={() => setContactActive('LinkedIn')}
              onBlur={() => setContactActive(null)}
            >
              <span className="home-section__label">LinkedIn</span>
            </a>
            <a
              className="home-section home-contact"
              href="mailto:jdyuan85@gmail.com"
              data-expanded={(contactOpen && contactActive === 'Email') || undefined}
              onPointerEnter={() => setContactActive('Email')}
              onPointerLeave={() => setContactActive(null)}
              onFocus={() => setContactActive('Email')}
              onBlur={() => setContactActive(null)}
            >
              <span className="home-section__label">Email</span>
            </a>
          </div>
        </nav>
      </div>
    </>
  );
}
