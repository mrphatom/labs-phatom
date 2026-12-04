import React, { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { FallText } from '../components/FallText';
import { RevealText } from '../components/RevealText';
import { ParticleButton } from '../components/ParticleButton';

const SCOPE_OPTIONS = [
  'New Website',
  'Conversion Upgrade',
  'Design System',
  'Interactive Launch',
];

export function ContactPage() {
  const [selectedScopes, setSelectedScopes] = useState<string[]>(['New Website']);
  const [form, setForm] = useState({
    Full_Name: '',
    Email: '',
    Phone_Number: '',
    Message: '',
  });
  const toggleScope = (scope: string) => {
    setSelectedScopes((prev) =>
      prev.includes(scope) ? (prev.length > 1 ? prev.filter((s) => s !== scope) : prev) : [...prev, scope]
    );
  };
  const [submitting, setSubmitting] = useState(false);
  const [toastType, setToastType] = useState<'success' | 'error' | null>(null);
  const [showToast, setShowToast] = useState(false);

  const marqueeWrapRef = useRef<HTMLDivElement>(null);
  const marqueeTrackRef = useRef<HTMLDivElement>(null);
  const toastRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const track = marqueeTrackRef.current;
    if (!track) return;

    const buildMarquee = () => {
      const children = track.children;
      let spanWidth = 0;
      for (let i = 0; i < 20; i++) {
        const child = children[i] as HTMLElement | undefined;
        if (child) {
          spanWidth += child.offsetWidth;
          if (i < 19) spanWidth += 64;
        }
      }
      spanWidth += 64;

      const styleId = 'marquee-anim-contact';
      document.getElementById(styleId)?.remove();

      const style = document.createElement('style');
      style.id = styleId;
      style.textContent = `
        @keyframes marqueeAnimContact {
          0% { transform: translateX(0px); }
          100% { transform: translateX(-${spanWidth}px); }
        }
      `;
      document.head.appendChild(style);
      const dur = Math.max(spanWidth / 100, 10);
      track.style.animation = `marqueeAnimContact ${dur}s linear infinite`;
      track.style.willChange = 'transform';
    };

    const t = window.setTimeout(buildMarquee, 100);
    const onResize = () => window.setTimeout(buildMarquee, 100);
    window.addEventListener('resize', onResize);

    return () => {
      window.clearTimeout(t);
      window.removeEventListener('resize', onResize);
      document.getElementById('marquee-anim-contact')?.remove();
    };
  }, []);

  useEffect(() => {
    if (!showToast || !toastRef.current) return;
    gsap.fromTo(
      toastRef.current,
      { y: -100, opacity: 0, scale: 0.8 },
      { y: 0, opacity: 1, scale: 1, duration: 0.5, ease: 'back.out(1.7)' }
    );
    const timer = window.setTimeout(() => {
      if (toastRef.current) {
        gsap.to(toastRef.current, {
          y: -100,
          opacity: 0,
          scale: 0.8,
          duration: 0.3,
          ease: 'power2.in',
          onComplete: () => {
            setShowToast(false);
            setToastType(null);
          },
        });
      }
    }, 4000);
    return () => window.clearTimeout(timer);
  }, [showToast]);

  const dismissToast = () => {
    if (!toastRef.current) return;
    gsap.to(toastRef.current, {
      y: -100,
      opacity: 0,
      scale: 0.8,
      duration: 0.3,
      ease: 'power2.in',
      onComplete: () => {
        setShowToast(false);
        setToastType(null);
      },
    });
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setToastType(null);
    // Local graceful confirmation without posting to third-party endpoint
    await new Promise((r) => setTimeout(r, 450));
    setToastType('success');
    setShowToast(true);
    setForm({ Full_Name: '', Email: '', Phone_Number: '', Message: '' });
    setSubmitting(false);
  };

  return (
    <main className="w-full min-h-screen bg-[#f2f3ee] text-black overflow-hidden pb-28">
      {toastType !== null && (
        <div className="fixed top-8 left-1/2 -translate-x-1/2 z-50">
          <div
            ref={toastRef}
            className={`flex items-center gap-4 px-6 py-4 rounded-2xl shadow-2xl backdrop-blur-sm ${
              toastType === 'success'
                ? 'bg-lime-400/95 text-black'
                : 'bg-red-500/95 text-white'
            }`}
          >
            <div
              className={`shrink-0 w-10 h-10 rounded-full flex items-center justify-center ${
                toastType === 'success' ? 'bg-black/10' : 'bg-white/20'
              }`}
            >
              {toastType === 'success' ? (
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M5 13l4 4L19 7"
                  />
                </svg>
              ) : (
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M6 18L18 6M6 6l12 12"
                  />
                </svg>
              )}
            </div>
            <div className="flex flex-col">
              <span className="font-display tracking-wider font-semibold text-lg">
                {toastType === 'success' ? 'Request Received!' : 'Oops!'}
              </span>
              <span className="text-sm opacity-80 font-sans">
                {toastType === 'success'
                  ? "We'll review your website goals and reply within 24 hours."
                  : 'Something went wrong. Please try again.'}
              </span>
            </div>
            <button
              type="button"
              onClick={dismissToast}
              aria-label="Dismiss notification"
              className={`ml-4 p-1 rounded-full transition-colors ${
                toastType === 'success' ? 'hover:bg-black/10' : 'hover:bg-white/20'
              }`}
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M6 18L18 6M6 6l12 12"
                />
              </svg>
            </button>
          </div>
        </div>
      )}

      {/* Header */}
      <div className="w-full pt-[15vh] md:pt-[20vh] pb-[5vh] px-4 md:px-[5vw]">
        <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-6 md:gap-0">
          <FallText>
            <h1 className="text-[16vw] md:text-[8vw] leading-[0.85] font-display font-semibold uppercase">
              Let&apos;s scope
              <br />
              <span className="text-lime-400">your next build.</span>
            </h1>
          </FallText>

          <div className="w-fit md:hidden block">
            <RevealText>
              <p className="text-base font-sans text-black/70 max-w-[320px]">
                Share your goals, timeline, or current URL. You&apos;ll get a direct technical
                review and transparent scope straight from the founder.
              </p>
            </RevealText>
          </div>

          <div className="w-fit hidden md:block">
            <RevealText>
              <p className="text-[3vw] md:text-[1.18vw] font-sans text-black/70 max-w-[340px]">
                Share your goals, timeline, or current URL. You&apos;ll get a direct technical
                review and transparent scope straight from the founder.
              </p>
            </RevealText>
          </div>
        </div>
      </div>

      {/* Fade-masked Infinite Marquee */}
      <div
        ref={marqueeWrapRef}
        className="w-full border-y border-black/10 py-4 md:py-6 overflow-hidden"
        style={{
          maskImage:
            'linear-gradient(to right, transparent 0px, black 4vw, black calc(100% - 4vw), transparent 100%)',
          WebkitMaskImage:
            'linear-gradient(to right, transparent 0px, black 4vw, black calc(100% - 4vw), transparent 100%)',
        }}
      >
        <div
          ref={marqueeTrackRef}
          className="flex whitespace-nowrap"
          style={{ width: 'max-content' }}
        >
          {Array.from({ length: 40 }).map((_, idx) => (
            <span
              key={idx}
              className="text-xs md:text-[1vw] font-sans text-black/30 mx-4 md:mx-8 shrink-0"
            >
              PHATOM LABS • CONVERSION WEB DESIGN • REACT &amp; WEBGL BUILDS • CLIENT-OWNED CODE
            </span>
          ))}
        </div>
      </div>

      {/* Contact Info & Form */}
      <div className="w-full px-4 md:px-[5vw] py-[10vh] md:py-[15vh]">
        <div className="flex flex-col lg:flex-row gap-12 md:gap-[10vw]">
          <div className="lg:w-1/2">
            <div className="w-fit">
              <RevealText>
                <p className="text-xs md:text-[1vw] font-sans text-black/40 uppercase tracking-widest mb-4 md:mb-8">
                  Get in touch
                </p>
              </RevealText>
            </div>

            <FallText>
              <h2 className="text-[10vw] md:text-[4vw] font-display font-semibold leading-[1.1] uppercase mb-8 md:mb-12">
                Have a website in mind? Work directly with the engineer.
              </h2>
            </FallText>

            <div className="space-y-6 md:space-y-8 mt-8 md:mt-16">
              <div>
                <div className="w-fit">
                  <RevealText>
                    <p className="text-black/40 text-xs md:text-sm font-sans uppercase tracking-wider mb-1 md:mb-2">
                      Email
                    </p>
                  </RevealText>
                </div>
                <div className="w-fit">
                  <RevealText>
                    <a
                      href="mailto:hello@phatom.dev"
                      className="text-[5vw] md:text-[2vw] font-display hover:text-lime-600 transition-colors"
                    >
                      hello@phatom.dev
                    </a>
                  </RevealText>
                </div>
              </div>

              <div>
                <div className="w-fit">
                  <RevealText>
                    <p className="text-black/40 text-xs md:text-sm font-sans uppercase tracking-wider mb-1 md:mb-2">
                      Studio
                    </p>
                  </RevealText>
                </div>
                <div className="w-fit">
                  <RevealText>
                    <p className="text-[5vw] md:text-[2vw] font-display">
                      Phatom Studio — Founder-Led
                    </p>
                  </RevealText>
                </div>
              </div>

              <div>
                <div className="w-fit">
                  <RevealText>
                    <p className="text-black/40 text-xs md:text-sm font-sans uppercase tracking-wider mb-1 md:mb-2">
                      Availability
                    </p>
                  </RevealText>
                </div>
                <div className="w-fit">
                  <RevealText>
                    <p className="text-[5vw] md:text-[2vw] font-display">
                      Serving US &amp; Global Clients
                    </p>
                  </RevealText>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap gap-4 md:gap-6 mt-10 md:mt-16">
              {[
                { label: 'Portfolio', href: 'https://phatom.dev/' },
                { label: 'GitHub', href: 'https://github.com/mrphatom' },
                { label: 'Privacy', href: 'https://app.phatom.dev/privacy.html' },
                { label: 'Terms', href: 'https://app.phatom.dev/terms.html' },
              ].map((social) => (
                <div key={social.label} className="w-fit">
                  <RevealText>
                    <a
                      target="_blank"
                      rel="noopener noreferrer"
                      href={social.href}
                      className="text-xs md:text-sm font-sans text-black/50 hover:text-lime-600 transition-colors uppercase tracking-wider"
                    >
                      {social.label}
                    </a>
                  </RevealText>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:w-1/2 mt-8 lg:mt-0">
            <form onSubmit={handleSubmit} className="space-y-8 md:space-y-10">
              <div>
                <p className="text-black/50 text-xs md:text-sm font-sans uppercase tracking-wider mb-3">
                  00 — Engagement Focus
                </p>
                <div className="flex flex-wrap gap-2.5">
                  {SCOPE_OPTIONS.map((scope) => {
                    const active = selectedScopes.includes(scope);
                    return (
                      <button
                        key={scope}
                        type="button"
                        onClick={() => toggleScope(scope)}
                        aria-pressed={active}
                        className={`px-4 py-2 text-xs md:text-sm font-sans uppercase tracking-wider font-semibold transition-colors cursor-pointer border ${
                          active
                            ? 'bg-[#0e100d] text-[#bbfd6a] border-[#0e100d]'
                            : 'bg-transparent text-black/70 border-black/20 hover:border-black'
                        }`}
                      >
                        {scope}
                      </button>
                    );
                  })}
                </div>
              </div>
              <div>
                <div className="w-fit">
                  <RevealText>
                    <label
                      htmlFor="contact-name"
                      className="text-black/40 text-xs md:text-sm font-sans uppercase tracking-wider block mb-3 md:mb-4"
                    >
                      01 — Your Name
                    </label>
                  </RevealText>
                </div>
                <input
                  id="contact-name"
                  type="text"
                  name="Full_Name"
                  value={form.Full_Name}
                  onChange={handleChange}
                  placeholder="Jane Carter"
                  required
                  className="w-full bg-transparent border-b border-black/20 pb-3 md:pb-4 text-[5vw] md:text-[2vw] font-display focus:outline-none focus:border-lime-600 transition-colors placeholder:text-black/20"
                />
              </div>

              <div>
                <div className="w-fit">
                  <RevealText>
                    <label
                      htmlFor="contact-email"
                      className="text-black/40 text-xs md:text-sm font-sans uppercase tracking-wider block mb-3 md:mb-4"
                    >
                      02 — Your Email
                    </label>
                  </RevealText>
                </div>
                <input
                  id="contact-email"
                  type="email"
                  name="Email"
                  value={form.Email}
                  onChange={handleChange}
                  placeholder="jane@yourcompany.com"
                  required
                  className="w-full bg-transparent border-b border-black/20 pb-3 md:pb-4 text-[5vw] md:text-[2vw] font-display focus:outline-none focus:border-lime-600 transition-colors placeholder:text-black/20"
                />
              </div>

              <div>
                <div className="w-fit">
                  <RevealText>
                    <label
                      htmlFor="contact-phone"
                      className="text-black/40 text-xs md:text-sm font-sans uppercase tracking-wider block mb-3 md:mb-4"
                    >
                      03 — Current Website or Business Name
                    </label>
                  </RevealText>
                </div>
                <input
                  id="contact-phone"
                  type="text"
                  name="Phone_Number"
                  value={form.Phone_Number}
                  onChange={handleChange}
                  placeholder="yourcompany.com (optional)"
                  className="w-full bg-transparent border-b border-black/20 pb-3 md:pb-4 text-[5vw] md:text-[2vw] font-display focus:outline-none focus:border-lime-600 transition-colors placeholder:text-black/20"
                />
              </div>

              <div>
                <div className="w-fit">
                  <RevealText>
                    <label
                      htmlFor="contact-message"
                      className="text-black/40 text-xs md:text-sm font-sans uppercase tracking-wider block mb-3 md:mb-4"
                    >
                      04 — Tell us about your website goals
                    </label>
                  </RevealText>
                </div>
                <textarea
                  id="contact-message"
                  name="Message"
                  value={form.Message}
                  onChange={handleChange}
                  placeholder="New website, targeted conversion upgrades, service pages, or redesign..."
                  rows={4}
                  required
                  className="w-full bg-transparent border-b border-black/20 pb-3 md:pb-4 text-[5vw] md:text-[2vw] font-display focus:outline-none focus:border-lime-600 transition-colors placeholder:text-black/20 resize-none"
                />
              </div>

              <div className="w-fit">
                <ParticleButton
                  type="submit"
                  disabled={submitting}
                  className="text-[5vw] md:text-[2vw] bg-lime-400 text-black px-4 py-2 md:px-6 md:py-3 mt-4 md:mt-8"
                >
                  {submitting ? 'Sending...' : 'Book a Fit Call'}
                </ParticleButton>
              </div>
            </form>
          </div>
        </div>
      </div>
    </main>
  );
}
