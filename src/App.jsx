import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowRight, Check, ChevronDown, ChevronLeft, ChevronRight, Download,
  ExternalLink, Heart, MapPin, Music2, PenLine, Send, X
} from 'lucide-react';
import { wedding } from './config/wedding.js';
import { galleryImagePath } from './lib/galleryImages.js';
import { createGuestbookEntry, getGuestbookEntries, isGuestbookConfigured } from './lib/guestbook.js';
import { getInvitationBySlug } from './lib/invitations.js';
import { startMusicAutoplay } from './lib/scrollMusic.js';

function getInvitationSlug() {
  const match = window.location.pathname.match(/^\/moi\/([^/]+)\/?$/);
  if (!match) return window.location.pathname === '/' ? null : false;
  return decodeURIComponent(match[1]);
}

function getCountdown(dateString, now) {
  const remaining = Math.max(0, new Date(dateString).getTime() - now);
  const d = Math.floor(remaining / 86_400_000);
  const h = Math.floor((remaining / 3_600_000) % 24);
  const m = Math.floor((remaining / 60_000) % 60);
  const s = Math.floor((remaining / 1_000) % 60);
  return [{ label: 'Ngày', value: d }, { label: 'Giờ', value: h },
  { label: 'Phút', value: m }, { label: 'Giây', value: s }];
}

function getCoverDate(dateString) {
  const [year = '', month = '', day = ''] = dateString.slice(0, 10).split('-');
  return { day, month, year: year.slice(-2), fullYear: year };
}

const snowflakes = [
  ['4%', '2.5s', '10s', '3px', '12px'], ['11%', '-3s', '13s', '5px', '-17px'],
  ['18%', '-7s', '11s', '3px', '20px'], ['26%', '-1s', '15s', '6px', '-12px'],
  ['33%', '-10s', '12s', '4px', '17px'], ['40%', '-5s', '14s', '3px', '-18px'],
  ['47%', '-12s', '11s', '5px', '14px'], ['55%', '-2s', '16s', '3px', '-14px'],
  ['63%', '-8s', '13s', '6px', '19px'], ['70%', '-4s', '10s', '3px', '-20px'],
  ['76%', '-11s', '15s', '5px', '10px'], ['83%', '-6s', '12s', '3px', '-11px'],
  ['90%', '-9s', '14s', '4px', '16px'], ['96%', '-1s', '11s', '3px', '-15px'],
  ['7%', '-8s', '17s', '2px', '-8px'], ['15%', '-13s', '12s', '4px', '13px'],
  ['22%', '-4s', '18s', '3px', '-19px'], ['30%', '-15s', '10s', '5px', '9px'],
  ['37%', '-9s', '16s', '2px', '16px'], ['44%', '-2s', '13s', '4px', '-15px'],
  ['51%', '-14s', '18s', '3px', '20px'], ['59%', '-6s', '12s', '5px', '-9px'],
  ['67%', '-16s', '15s', '2px', '14px'], ['73%', '-3s', '17s', '4px', '-17px'],
  ['80%', '-12s', '11s', '3px', '8px'], ['87%', '-5s', '16s', '5px', '-14px'],
  ['93%', '-15s', '13s', '2px', '18px'], ['99%', '-7s', '17s', '4px', '-10px'],
];

/* Hiệu ứng hoa rơi — tạm tắt, có thể bỏ comment để bật lại.
const fallingPetals = [
  ['3%', '-2s', '13s', '14px', '40px', '12deg'], ['12%', '-8s', '17s', '20px', '-48px', '-28deg'],
  ['21%', '-4s', '15s', '12px', '32px', '22deg'], ['31%', '-11s', '18s', '18px', '-39px', '-18deg'],
  ['42%', '-6s', '14s', '15px', '44px', '35deg'], ['51%', '-13s', '19s', '22px', '-31px', '-36deg'],
  ['61%', '-3s', '16s', '13px', '37px', '18deg'], ['70%', '-9s', '15s', '19px', '-45px', '-22deg'],
  ['79%', '-5s', '18s', '15px', '28px', '31deg'], ['88%', '-12s', '14s', '21px', '-33px', '-16deg'],
  ['96%', '-7s', '17s', '12px', '43px', '26deg'], ['7%', '-14s', '20s', '17px', '-25px', '-32deg'],
];
*/

function CoverSnowfall() {
  return <div className="photo-cover-snow" aria-hidden="true">
    {snowflakes.map(([left, delay, duration, size, drift], index) => (
      <span key={index} style={{ '--snow-left': left, '--snow-delay': delay, '--snow-duration': duration, '--snow-size': size, '--snow-drift': drift }} />
    ))}
  </div>;
}

/*
function PetalFall() {
  return <div className="petal-fall" aria-hidden="true">
    {fallingPetals.map(([left, delay, duration, size, drift, rotate], index) => (
      <span key={index} style={{ '--petal-left': left, '--petal-delay': delay, '--petal-duration': duration, '--petal-size': size, '--petal-drift': drift, '--petal-rotate': rotate }} />
    ))}
  </div>;
}
*/

function FlowerOrnament({ className = '' }) {
  return <div className={`flower-ornament ${className}`} aria-hidden="true">
    <span /><span /><span /><span /><span /><i />
  </div>;
}

function WeddingCalendar({ now }) {
  const dateISO = wedding.calendarDateISO || wedding.dateISO;
  const dateObj = new Date(dateISO);
  const isValid = !Number.isNaN(dateObj.getTime());
  const year = isValid ? dateObj.getFullYear() : 2026;
  const month = isValid ? dateObj.getMonth() : 11;
  const weddingDay = isValid ? dateObj.getDate() : 28;
  const dateLabel = `${year}.${String(month + 1).padStart(2, '0')}.${String(weddingDay).padStart(2, '0')}`;
  const weekdayLabel = new Intl.DateTimeFormat('vi-VN', { weekday: 'long' }).format(dateObj);
  const countdown = getCountdown(dateISO, now);

  const weekDays = [
    { key: 'cn', label: 'CN', isSunday: true },
    { key: 't2', label: 'T2' }, { key: 't3', label: 'T3' },
    { key: 't4', label: 'T4' }, { key: 't5', label: 'T5' },
    { key: 't6', label: 'T6' }, { key: 't7', label: 'T7' },
  ];

  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const firstDay = new Date(year, month, 1).getDay();
  const leadingBlanks = firstDay;

  const cells = [];
  for (let i = 0; i < leadingBlanks; i++) {
    cells.push({ key: `blank-start-${i}`, isBlank: true });
  }
  for (let day = 1; day <= daysInMonth; day++) {
    const dayOfWeek = (leadingBlanks + (day - 1)) % 7;
    const isSunday = dayOfWeek === 0;
    cells.push({
      key: `day-${day}`,
      day,
      isWedding: day === weddingDay,
      isSunday,
    });
  }
  const trailingBlanks = (7 - (cells.length % 7)) % 7;
  for (let i = 0; i < trailingBlanks; i++) {
    cells.push({ key: `blank-end-${i}`, isBlank: true });
  }

  return (
    <div className="ceremony-calendar-card" aria-label={`Lịch ngày cưới: ${dateLabel}`}>
      <img className="calendar-floral" src="/photos/floral-tulip-lily-corner.png" alt="" aria-hidden="true" />
      <div className="ceremony-calendar-header">
        <div>{dateLabel}</div>
        <p>{weekdayLabel} · Lễ thành hôn · {wedding.ceremonyHourLabel}</p>
      </div>

      <div className="ceremony-calendar-grid">
        <div className="ceremony-calendar-weekdays">
          {weekDays.map((w) => (
            <div key={w.key} className={w.isSunday ? 'is-sunday' : ''}>
              {w.label}
            </div>
          ))}
        </div>

        <div className="ceremony-calendar-days">
          {cells.map((cell) => {
            if (cell.isBlank) {
              return <div key={cell.key} aria-hidden="true" />;
            }
            return (
              <div
                key={cell.key}
                className={`${cell.isSunday ? 'is-sunday' : ''} ${cell.isWedding ? 'is-wedding-day' : ''}`}
              >
                <span>{cell.day}</span>
              </div>
            );
          })}
        </div>
      </div>

      <div className="ceremony-calendar-countdown">
        {countdown.map((item) => <div key={item.label}>
          <span>{item.label.toLowerCase()}</span>
          <strong>{String(item.value).padStart(2, '0')}</strong>
        </div>)}
      </div>
      <p className="ceremony-calendar-note">Đếm ngược đến ngày thành hôn của {wedding.groom} &amp; {wedding.bride}.</p>
    </div>
  );
}

function LoveStory() {
  const chapters = wedding.loveStory || [];
  const storyRef = useRef(null);
  const [revealedChapters, setRevealedChapters] = useState(() => new Set());

  useEffect(() => {
    const root = storyRef.current;
    if (!root || !('IntersectionObserver' in window)) {
      setRevealedChapters(new Set(chapters.map((_, index) => index)));
      return undefined;
    }

    const observer = new IntersectionObserver((entries) => {
      setRevealedChapters((current) => {
        const next = new Set(current);
        entries.forEach((entry) => {
          const index = Number(entry.target.dataset.storyIndex);
          if (entry.isIntersecting) next.add(index);
          else next.delete(index);
        });
        return next;
      });
      // Reveal the next milestone just before it reaches the visible phone frame,
      // so the timeline never appears to have an empty gap while scrolling.
    }, { threshold: 0, rootMargin: '120px 0px' });

    const items = root.querySelectorAll('[data-story-index]');
    items.forEach((item) => observer.observe(item));
    return () => {
      observer.disconnect();
    };
  }, [chapters.length]);

  if (!chapters.length) return null;

  return <section className="love-story" ref={storyRef} aria-label="Hành trình tình yêu của chúng mình">
    <img className="love-story-floral" src="/photos/floral-lily-sprig.png" alt="" aria-hidden="true" />
    <div className="love-story-kicker">OUR LOVE STORY</div>
    <div className="love-story-ornament" aria-hidden="true"><span />♥<span /></div>
    <div className="love-story-timeline">
      {chapters.map((chapter, index) => <article data-story-index={index} className={`love-story-chapter ${index % 2 ? 'is-right' : 'is-left'} ${revealedChapters.has(index) ? 'is-revealed' : ''}`} key={`${chapter.year}-${chapter.title}`}>
        <div className="love-story-copy">
          <time>{chapter.year}</time>
          <h3>{chapter.title}</h3>
          <p>{chapter.text}</p>
        </div>
        <div className="love-story-marker" aria-hidden="true">♥</div>
        <div className="love-story-photo">
          <img src={chapter.photo} alt={`${chapter.title} của ${wedding.groom} và ${wedding.bride}`} loading="lazy" />
        </div>
      </article>)}
    </div>
  </section>;
}

function TodayTogether() {
  const details = wedding.todayTogether || {};
  return <section className="today-together" aria-label="Cô dâu và chú rể">
    <img className="today-together-floral" src="/photos/floral-lily-sprig.png" alt="" aria-hidden="true" />
    <p className="today-together-kicker">Và hôm nay</p>
    <h2>Chúng mình chính thức về chung một nhà</h2>
    <div className="today-together-grid">
      <div className="today-together-photo bride-photo">
        <img src={details.bridePhoto || '/photos/khoanhkhac/anh3.jpg'} alt={`Cô dâu ${wedding.bride}`} loading="lazy" />
      </div>
      <div className="today-together-person bride-person">
        <span>Cô dâu</span>
        <strong>{wedding.bride}</strong>
        <div className="today-together-signature">
          {details.brideSignature && <img src={details.brideSignature} alt={`Chữ ký ${wedding.bride}`} />}
        </div>
      </div>
      <div className="today-together-person groom-person">
        <span>Chú rể</span>
        <strong>{wedding.groom}</strong>
        <div className="today-together-signature">
          {details.groomSignature && <img src={details.groomSignature} alt={`Chữ ký ${wedding.groom}`} />}
        </div>
      </div>
      <div className="today-together-photo groom-photo">
        <img src={details.groomPhoto || '/photos/khoanhkhac/anh7.jpg'} alt={`Chú rể ${wedding.groom}`} loading="lazy" />
      </div>
    </div>
  </section>;
}

function WeddingInfo() {
  const info = wedding.familyInfo;
  if (!info) return null;
  const families = [info.groom, info.bride];

  return <section className="wedding-info" id="wedding-info" aria-label="Thông tin lễ cưới">
    <img className="wedding-info-floral" src="/photos/floral-lily-sprig.png" alt="" aria-hidden="true" />
    <div className="wedding-info-inner">
      <div className="wedding-info-kicker">WEDDING INFO</div>
      <h2>Thông tin lễ cưới</h2>

      <div className="family-info-grid">
        {families.map((family, index) => <div className="family-info-item" key={index}>
          <div className="family-info-side">{index === 0 ? 'NHÀ TRAI' : 'NHÀ GÁI'}</div>
          <div className="family-info-title">{family.title}</div>
          <div className="family-info-names">
            {family.names.map((name) => <strong key={name}>{name}</strong>)}
          </div>
          <p>{family.address}</p>
        </div>)}
      </div>

      <div className="wedding-announcement">
        <p>Trân trọng báo tin</p>
        <p>Lễ thành hôn của con chúng tôi</p>
      </div>

      <div className="couple-announcement">
        <div>
          <strong>{info.groomFullName}</strong>
          <span>{info.groomRole}</span>
        </div>
        <i>&amp;</i>
        <div>
          <strong>{info.brideFullName}</strong>
          <span>{info.brideRole}</span>
        </div>
      </div>
    </div>
  </section>;
}

function VenueMap({ house, label }) {
  if (!house) return null;
  const title = house.title || label;
  const query = house.mapQuery || house.address || title;
  const mapUrl = `https://www.google.com/maps?q=${encodeURIComponent(query)}&z=17&output=embed`;

  return <article className="venue-map-card">
    <div className="venue-map-heading">
      <span>{label}</span>
      <h4>{title}</h4>
      {house.host && <p className="venue-map-host">{house.host}</p>}
      {house.address && <p className="venue-map-address"><MapPin size={17} />{house.address}</p>}
    </div>
    <div className="venue-map-frame">
      <iframe title={`Bản đồ ${title}`} src={mapUrl} loading="lazy" referrerPolicy="no-referrer-when-downgrade" />
    </div>
    {house.mapsUrl && <a className="btn btn-primary btn-venue-map" target="_blank" rel="noreferrer noopener" href={house.mapsUrl}>
      <MapPin size={16} /> Mở chỉ đường đến {label.toLowerCase()} <ExternalLink size={14} />
    </a>}
  </article>;
}

function scrollThumbnailStrip(strip, index, smooth) {
  if (!strip) return;

  const thumbnail = index == null ? null : strip.children[index]?.getBoundingClientRect();
  const left = thumbnail
    ? strip.scrollLeft + thumbnail.left - strip.getBoundingClientRect().left
    - strip.clientLeft + (thumbnail.width - strip.clientWidth) / 2
    : 0;

  if (smooth && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    strip.scrollTo({ left, behavior: 'smooth' });
  } else {
    strip.scrollLeft = left;
  }
}

function MomentsCarousel() {
  const photos = wedding.momentPhotos || [];
  const [activeIndex, setActiveIndex] = useState(0);
  const [isAutoplayPaused, setIsAutoplayPaused] = useState(false);
  const [isLightboxOpen, setIsLightboxOpen] = useState(false);
  const [loadedDetailPhoto, setLoadedDetailPhoto] = useState(null);
  const [thumbnailScroll, setThumbnailScroll] = useState({ left: 0, max: 0, viewport: 1, content: 1 });
  const thumbnailsRef = useRef(null);
  const lightboxThumbnailsRef = useRef(null);
  const lightboxStripPositionedRef = useRef(false);
  const touchStartXRef = useRef(null);
  const didSwipeRef = useRef(false);
  const scrollbarDragRef = useRef(null);
  const autoplayResumeTimerRef = useRef(null);

  const updateThumbnailScroll = () => {
    const element = thumbnailsRef.current;
    if (!element) return;
    setThumbnailScroll({
      left: element.scrollLeft,
      max: Math.max(0, element.scrollWidth - element.clientWidth),
      viewport: element.clientWidth,
      content: element.scrollWidth,
    });
  };

  useEffect(() => {
    const element = thumbnailsRef.current;
    if (!element) return undefined;
    const update = () => updateThumbnailScroll();
    const frame = window.requestAnimationFrame(update);
    const observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(update) : null;
    observer?.observe(element);
    window.addEventListener('resize', update);
    return () => {
      window.cancelAnimationFrame(frame);
      observer?.disconnect();
      window.removeEventListener('resize', update);
    };
  }, [photos.length]);

  useEffect(() => {
    if (photos.length < 2 || isAutoplayPaused || isLightboxOpen) return undefined;
    const timer = window.setInterval(() => {
      setActiveIndex((current) => (current + 1) % photos.length);
    }, 3_000);
    return () => window.clearInterval(timer);
  }, [photos.length, isAutoplayPaused, isLightboxOpen]);

  useEffect(() => () => {
    if (autoplayResumeTimerRef.current) window.clearTimeout(autoplayResumeTimerRef.current);
  }, []);

  useLayoutEffect(() => {
    // Keep the initial row in place for photos 1–3, including after the loop wraps.
    scrollThumbnailStrip(thumbnailsRef.current, activeIndex < 3 ? null : activeIndex, true);
  }, [activeIndex]);

  useLayoutEffect(() => {
    if (!isLightboxOpen) {
      lightboxStripPositionedRef.current = false;
      return;
    }

    scrollThumbnailStrip(lightboxThumbnailsRef.current, activeIndex, lightboxStripPositionedRef.current);
    lightboxStripPositionedRef.current = true;
  }, [activeIndex, isLightboxOpen]);

  useEffect(() => {
    if (!isLightboxOpen) return undefined;
    const previousOverflow = document.body.style.overflow;
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setIsLightboxOpen(false);
        setIsAutoplayPaused(false);
      }
      if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
        event.preventDefault();
        const step = event.key === 'ArrowLeft' ? -1 : 1;
        setActiveIndex((current) => (current + step + photos.length) % photos.length);
      }
    };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isLightboxOpen, photos.length]);

  if (!photos.length) return null;

  const activePhoto = photos[activeIndex];
  const previewPhoto = galleryImagePath(activePhoto, 'preview');
  const detailPhoto = isLightboxOpen ? galleryImagePath(activePhoto, 'detail') : null;

  // Keep a manually selected photo for six seconds, then continue the loop.
  const pauseAutoplay = () => {
    if (isLightboxOpen) return;
    setIsAutoplayPaused(true);
    if (autoplayResumeTimerRef.current) window.clearTimeout(autoplayResumeTimerRef.current);
    autoplayResumeTimerRef.current = window.setTimeout(() => {
      setActiveIndex((current) => (current + 1) % photos.length);
      setIsAutoplayPaused(false);
      autoplayResumeTimerRef.current = null;
    }, 6000);
  };

  const movePhoto = (step) => {
    pauseAutoplay();
    setActiveIndex((current) => (current + step + photos.length) % photos.length);
  };
  const moveLightboxPhoto = (step) => {
    setActiveIndex((current) => (current + step + photos.length) % photos.length);
  };
  const choosePhoto = (index) => {
    pauseAutoplay();
    if (index === activeIndex && index >= 3) scrollThumbnailStrip(thumbnailsRef.current, index, true);
    setActiveIndex(index);
  };
  const chooseLightboxPhoto = (index) => {
    if (index === activeIndex) scrollThumbnailStrip(lightboxThumbnailsRef.current, index, true);
    setActiveIndex(index);
  };

  const scrollThumbnails = (direction) => {
    pauseAutoplay();
    const element = thumbnailsRef.current;
    if (!element) return;
    element.scrollBy({ left: direction * Math.max(120, element.clientWidth * .72), behavior: 'smooth' });
  };

  const seekThumbnailScroll = (event) => {
    const element = thumbnailsRef.current;
    if (!element || thumbnailScroll.max <= 0) return;
    const bounds = event.currentTarget.getBoundingClientRect();
    const ratio = Math.min(1, Math.max(0, (event.clientX - bounds.left) / bounds.width));
    element.scrollTo({ left: ratio * thumbnailScroll.max, behavior: 'smooth' });
    pauseAutoplay();
  };

  const startScrollbarDrag = (event) => {
    event.preventDefault();
    event.stopPropagation();
    pauseAutoplay();
    const track = event.currentTarget.parentElement;
    scrollbarDragRef.current = {
      startX: event.clientX,
      startScroll: thumbnailScroll.left,
      travel: Math.max(1, track.clientWidth - event.currentTarget.offsetWidth),
    };
    event.currentTarget.setPointerCapture?.(event.pointerId);
  };

  const moveScrollbarDrag = (event) => {
    const drag = scrollbarDragRef.current;
    const element = thumbnailsRef.current;
    if (!drag || !element || thumbnailScroll.max <= 0) return;
    element.scrollLeft = drag.startScroll + ((event.clientX - drag.startX) / drag.travel) * thumbnailScroll.max;
  };

  const stopScrollbarDrag = (event) => {
    scrollbarDragRef.current = null;
    event.currentTarget.releasePointerCapture?.(event.pointerId);
  };

  const handleTouchStart = (event) => {
    touchStartXRef.current = event.touches[0]?.clientX ?? null;
    didSwipeRef.current = false;
    pauseAutoplay();
  };

  const handleTouchEnd = (event) => {
    if (touchStartXRef.current == null) return;
    const endX = event.changedTouches[0]?.clientX ?? touchStartXRef.current;
    const distance = endX - touchStartXRef.current;
    touchStartXRef.current = null;
    if (Math.abs(distance) < 42) return;
    didSwipeRef.current = true;
    if (isLightboxOpen) moveLightboxPhoto(distance < 0 ? 1 : -1);
    else movePhoto(distance < 0 ? 1 : -1);
  };

  const openLightbox = () => {
    if (didSwipeRef.current) {
      didSwipeRef.current = false;
      return;
    }
    if (autoplayResumeTimerRef.current) {
      window.clearTimeout(autoplayResumeTimerRef.current);
      autoplayResumeTimerRef.current = null;
    }
    setIsAutoplayPaused(true);
    setIsLightboxOpen(true);
  };

  const closeLightbox = () => {
    setIsLightboxOpen(false);
    setIsAutoplayPaused(false);
  };

  const thumbWidthPercent = Math.min(100, Math.max(18, (thumbnailScroll.viewport / thumbnailScroll.content) * 100));
  const thumbLeftPercent = thumbnailScroll.max > 0
    ? (thumbnailScroll.left / thumbnailScroll.max) * (100 - thumbWidthPercent)
    : 0;

  return <section className="moments-carousel section-block" aria-label="Khoảnh khắc của chúng mình">
    <img className="moments-floral" src="/photos/floral-lily-sprig.png" alt="" aria-hidden="true" />
    <div className="eyebrow">OUR MOMENTS</div>
    <h2>Khoảnh khắc của chúng mình</h2>
    <p className="moments-intro">Những khoảnh khắc đẹp trên hành trình yêu thương</p>
    <div className="carousel-shell">
      <button className="carousel-featured" type="button" onClick={openLightbox} onTouchStart={handleTouchStart} onTouchEnd={handleTouchEnd} aria-label="Mở ảnh toàn màn hình">
        <img className="carousel-featured-image" src={previewPhoto} alt={`Khoảnh khắc của ${wedding.groom} và ${wedding.bride} ${activeIndex + 1}`} loading="lazy" decoding="async" />
      </button>
    </div>
    <div
      className="carousel-thumbnails"
      ref={thumbnailsRef}
      aria-label="Chọn ảnh"
      data-following={activeIndex >= 3}
      onPointerDown={pauseAutoplay}
      onScroll={updateThumbnailScroll}
    >
      {photos.map((photo, index) => <button
        type="button"
        key={photo}
        className={`carousel-thumbnail ${index === activeIndex ? 'is-active' : ''}`}
        onClick={() => choosePhoto(index)}
        aria-label={`Xem ảnh ${index + 1}`}
        aria-current={index === activeIndex ? 'true' : undefined}
      >
        <img src={galleryImagePath(photo, 'thumb')} alt="" loading="lazy" decoding="async" />
      </button>)}
    </div>
    <div className="carousel-scrollbar" aria-label="Cuộn danh sách ảnh">
      <button type="button" onClick={() => scrollThumbnails(-1)} disabled={thumbnailScroll.left <= 1} aria-label="Cuộn ảnh sang trái"><ChevronLeft size={19} /></button>
      <div className="carousel-scroll-track" onClick={seekThumbnailScroll}>
        <span
          className="carousel-scroll-thumb"
          role="scrollbar"
          tabIndex="0"
          aria-label="Vị trí danh sách ảnh"
          aria-valuemin="0"
          aria-valuemax={Math.round(thumbnailScroll.max)}
          aria-valuenow={Math.round(thumbnailScroll.left)}
          style={{ width: `${thumbWidthPercent}%`, left: `${thumbLeftPercent}%` }}
          onClick={(event) => event.stopPropagation()}
          onPointerDown={startScrollbarDrag}
          onPointerMove={moveScrollbarDrag}
          onPointerUp={stopScrollbarDrag}
          onPointerCancel={stopScrollbarDrag}
        />
      </div>
      <button type="button" onClick={() => scrollThumbnails(1)} disabled={thumbnailScroll.left >= thumbnailScroll.max - 1} aria-label="Cuộn ảnh sang phải"><ChevronRight size={19} /></button>
    </div>
    {isLightboxOpen && createPortal(<div className="gallery-lightbox" role="dialog" aria-modal="true" aria-label="Xem ảnh cưới toàn màn hình">
      <button className="gallery-lightbox-backdrop" type="button" aria-label="Đóng ảnh" onClick={closeLightbox} />
      <button className="gallery-lightbox-close" type="button" aria-label="Đóng" onClick={closeLightbox}><X size={27} /></button>
      {photos.length > 1 && <button className="gallery-lightbox-nav is-prev" type="button" aria-label="Ảnh trước" onClick={() => moveLightboxPhoto(-1)}><ChevronLeft size={28} /></button>}
      <figure className="gallery-lightbox-figure" onTouchStart={handleTouchStart} onTouchEnd={handleTouchEnd}>
        <div className="gallery-lightbox-image">
          <img src={previewPhoto} alt={`Khoảnh khắc ${activeIndex + 1} của ${wedding.groom} và ${wedding.bride}`} decoding="async" />
          <img
            key={detailPhoto}
            className="gallery-lightbox-image-detail"
            src={detailPhoto}
            alt=""
            aria-hidden="true"
            decoding="async"
            fetchPriority="high"
            data-loaded={loadedDetailPhoto === detailPhoto}
            onLoad={() => setLoadedDetailPhoto(detailPhoto)}
          />
        </div>
        <div className="gallery-lightbox-thumbnails" ref={lightboxThumbnailsRef} aria-label="Chọn ảnh chi tiết" onTouchStart={(event) => event.stopPropagation()} onTouchEnd={(event) => event.stopPropagation()}>
          {photos.map((photo, index) => <button
            type="button"
            key={photo}
            className={index === activeIndex ? 'is-active' : ''}
            onClick={() => chooseLightboxPhoto(index)}
            aria-label={`Xem ảnh ${index + 1}`}
            aria-current={index === activeIndex ? 'true' : undefined}
          ><img src={galleryImagePath(photo, 'thumb')} alt="" decoding="async" /></button>)}
        </div>
      </figure>
      {photos.length > 1 && <button className="gallery-lightbox-nav is-next" type="button" aria-label="Ảnh tiếp theo" onClick={() => moveLightboxPhoto(1)}><ChevronRight size={28} /></button>}
    </div>, document.body)}
  </section>;
}

function WeddingEvents() {
  return <section className="event-section section-block" id="thong-tin">
    <img className="event-section-floral" src="/photos/floral-lily-sprig.png" alt="" aria-hidden="true" />
    <div className="eyebrow">WEDDING INVITATION</div>
    <h2>Trân trọng kính mời</h2>
    <div className="event-card event-card-invitation">
      <div className="corner-motif">✿</div>
      <div className="wedding-invitation-events">
        <InvitationEvent
          title="TIỆC MỜI KHÁCH"
          dateISO={wedding.dateISO}
          time={wedding.partyHourLabel}
          note="Trân trọng kính mời quý khách đến dự tiệc và chung vui cùng hai gia đình"
        />
        <div className="invitation-event-divider" aria-hidden="true" />
        <InvitationEvent
          title="LỄ THÀNH HÔN & ĐÓN DÂU"
          dateISO={wedding.calendarDateISO || wedding.dateISO}
          time={wedding.ceremonyHourLabel}
          note="Nghi lễ thành hôn và đón dâu của hai gia đình"
        />
      </div>

    </div>
  </section>;
}

function WeddingVenues() {
  return <section className="event-section section-block wedding-venues" id="dia-diem">
    <img className="venues-floral" src="/photos/floral-tulip-lily-corner.png" alt="" aria-hidden="true" />
    <div className="event-card event-card-venues">
      <div className="event-label">LOCATION</div>
      <h3 className="venues-title">Địa điểm tổ chức</h3>
      {/* <p className="venues-guide">Quý khách vui lòng chọn địa điểm nhà trai hoặc nhà gái phù hợp để xem chỉ đường.</p> */}
      <div className="venues-grid">
        <VenueMap house={wedding.groomHouse} label="Nhà trai" />
        <VenueMap house={wedding.brideHouse} label="Nhà gái" />
      </div>
    </div>
  </section>;
}

function WeddingGift() {
  const [isOpen, setIsOpen] = useState(false);
  const qrCodes = [
    { label: 'Chú rể Đức Huy', src: '/photos/maqr/maqrnhatrai.jpg', download: 'ma-qr-chu-re-duc-huy.jpg' },
    { label: 'Cô dâu Bùi Yến', src: '/photos/maqr/maqrnhagai.jpg', download: 'ma-qr-co-dau-bui-yen.jpg' },
  ];

  return <section className="wedding-gift section-block" aria-labelledby="wedding-gift-title">
    <div className="eyebrow">GIFT OF LOVE</div>
    <h2 id="wedding-gift-title">Chút quà gửi thương</h2>
    <p className="wedding-gift-intro">Sự hiện diện của bạn đã là món quà quý giá nhất. Nếu muốn gửi thêm một chút yêu thương, chúng mình xin trân trọng đón nhận.</p>
    <button
      className={`gift-box-toggle ${isOpen ? 'is-open' : ''}`}
      type="button"
      aria-expanded={isOpen}
      aria-controls="wedding-gift-qr"
      onClick={() => setIsOpen((current) => !current)}
    >
      <span className="gift-line-box" aria-hidden="true">
        <i className="gift-box-body" />
        <i className="gift-box-lid" />
        <i className="gift-box-ribbon" />
        <i className="gift-box-bow gift-box-bow-left" />
        <i className="gift-box-bow gift-box-bow-right" />
      </span>
      <strong>{isOpen ? 'Khép hộp quà' : 'Mở hộp quà'}</strong>
    </button>

    {isOpen && <div className="gift-qr-grid" id="wedding-gift-qr">
      {qrCodes.map((qr) => <article className="gift-qr-card" key={qr.label}>
        <h3>{qr.label}</h3>
        <img src={qr.src} alt={`Mã QR mừng cưới ${qr.label.toLowerCase()}`} />
        <a className="gift-qr-download" href={qr.src} download={qr.download} target="_blank" rel="noreferrer">
          <Download size={15} aria-hidden="true" /> Tải mã QR
        </a>
      </article>)}
    </div>}
  </section>;
}

function getGuestbookPreview(message, limit = 100) {
  return message.length > limit ? `${message.slice(0, limit).trimEnd()}…` : message;
}

function formatGuestbookTimestamp(value) {
  const date = new Date(value);
  return `${date.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit', hour12: false })} · ${date.toLocaleDateString('vi-VN')}`;
}

function Guestbook({ guest }) {
  const [entries, setEntries] = useState([]);
  const [dialog, setDialog] = useState(null);
  const [name, setName] = useState('');
  const [message, setMessage] = useState('');
  const [latestEntryId, setLatestEntryId] = useState(null);
  const [selectedEntry, setSelectedEntry] = useState(null);
  const [saving, setSaving] = useState(false);
  const [guestbookError, setGuestbookError] = useState('');
  const [guestbookLoadError, setGuestbookLoadError] = useState('');
  const [guestbookSuccess, setGuestbookSuccess] = useState('');
  const guestbookScrollPositionRef = useRef(0);
  const guestbookSuccessTimerRef = useRef(null);

  useEffect(() => {
    if (!isGuestbookConfigured) return undefined;
    let active = true;
    const loadEntries = async () => {
      try {
        const loadedEntries = await getGuestbookEntries();
        if (active) {
          setEntries(loadedEntries);
          setGuestbookLoadError('');
        }
      } catch (error) {
        console.error('Không thể tải sổ lưu bút:', error);
        if (active) setGuestbookLoadError('Chưa thể tải lời chúc. Vui lòng kiểm tra kết nối và thử lại sau.');
      }
    };

    loadEntries();
    const pollId = window.setInterval(loadEntries, 15000);
    return () => {
      active = false;
      window.clearInterval(pollId);
    };
  }, []);

  useEffect(() => () => {
    if (guestbookSuccessTimerRef.current) window.clearTimeout(guestbookSuccessTimerRef.current);
  }, []);

  function openWriter() {
    guestbookScrollPositionRef.current = window.scrollY;
    setName('');
    setMessage('');
    setGuestbookError('');
    setDialog('write');
  }

  function restoreGuestbookScrollPosition() {
    const top = guestbookScrollPositionRef.current;
    window.requestAnimationFrame(() => {
      window.scrollTo({ top, behavior: 'auto' });
      window.setTimeout(() => window.scrollTo({ top, behavior: 'auto' }), 120);
    });
  }

  async function submitEntry(event) {
    event.preventDefault();
    const trimmedName = name.trim();
    const trimmedMessage = message.trim();
    if (!trimmedName || !trimmedMessage) return;

    setGuestbookError('');
    if (!isGuestbookConfigured) {
      setGuestbookError('Sổ lưu bút hiện chưa sẵn sàng. Vui lòng thử lại sau ít phút.');
      return;
    }
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      setGuestbookError('Bạn đang ngoại tuyến. Hãy kiểm tra kết nối mạng rồi gửi lại nhé.');
      return;
    }

    setSaving(true);
    try {
      const entry = await createGuestbookEntry({
        name: trimmedName,
        message: trimmedMessage,
        invitationId: guest?.id,
        invitationSlug: guest?.slug,
        invitationRecipient: guest?.name,
        invitationPath: `${window.location.pathname}${window.location.search}`,
        invitationUrl: window.location.href,
      });
      setEntries((current) => [entry, ...current.filter((currentEntry) => currentEntry.id !== entry.id)]);
      setLatestEntryId(entry.id);
      setDialog(null);
      restoreGuestbookScrollPosition();
      setGuestbookSuccess(`Cảm ơn ${entry.name}! Lời chúc của bạn đã được gửi.`);
      if (guestbookSuccessTimerRef.current) window.clearTimeout(guestbookSuccessTimerRef.current);
      guestbookSuccessTimerRef.current = window.setTimeout(() => {
        setGuestbookSuccess('');
        guestbookSuccessTimerRef.current = null;
      }, 4500);
    } catch (error) {
      console.error('Không thể gửi lời chúc:', error);
      const isOffline = typeof navigator !== 'undefined' && !navigator.onLine;
      setGuestbookError(isOffline
        ? 'Bạn đang ngoại tuyến. Hãy kiểm tra kết nối mạng rồi gửi lại nhé.'
        : 'Chưa thể gửi lời chúc. Vui lòng kiểm tra kết nối mạng và thử lại sau ít phút.');
    } finally {
      setSaving(false);
    }
  }

  function openEntry(entry) {
    setSelectedEntry(entry);
    setDialog('detail');
  }

  return <section className="guestbook section-block" aria-label="Sổ lưu bút">
    <img className="guestbook-floral" src="/photos/floral-lily-sprig.png" alt="" aria-hidden="true" />
    <div className="eyebrow">GUESTBOOK</div>
    <h2>Lời chúc gửi chúng mình</h2>
    <p className="guestbook-intro">Mỗi lời chúc là một kỷ niệm đẹp mà chúng mình luôn trân quý.</p>
    <div className="guestbook-card">
      {guestbookLoadError && <p className="guestbook-load-error" role="status">{guestbookLoadError}</p>}
      {entries.length > 0 ? <div className="guestbook-preview-list" aria-label="Những lời chúc mới nhất">
        {entries.slice(0, 3).map((entry) => <button type="button" key={entry.id} className={`guestbook-preview-entry ${latestEntryId === entry.id ? 'is-new' : ''} ${entry.name.length > 24 ? 'has-long-name' : ''}`} onClick={() => openEntry(entry)} aria-label={`Xem đầy đủ lời chúc của ${entry.name}`}>
          <div><strong>{entry.name}</strong><time>{formatGuestbookTimestamp(entry.createdAt)}</time></div>
          <p>{getGuestbookPreview(entry.message, 150)}</p>
        </button>)}
      </div> : <p className="guestbook-empty-note">Chưa có lời chúc nào. Hãy gửi lời chúc đầu tiên dành cho Huy &amp; Yến nhé.</p>}
      <div className="guestbook-links">
        <button className="guestbook-write-button" type="button" onClick={openWriter}>Gửi lời chúc đến Huy &amp; Yến</button>
        {entries.length > 3 && <button className="guestbook-view-all-button" type="button" onClick={() => setDialog('all')}>Xem tất cả lời chúc ({entries.length})</button>}
      </div>
    </div>

    {guestbookSuccess && <div className="guestbook-success-toast" role="status" aria-live="polite"><Check size={18} aria-hidden="true" />{guestbookSuccess}</div>}

    {dialog && createPortal(<div className="guestbook-dialog" role="presentation">
      <button className="guestbook-backdrop" type="button" aria-label="Đóng sổ lưu bút" onClick={() => setDialog(null)} />
      <div className="guestbook-dialog-panel" role="dialog" aria-modal="true" aria-labelledby="guestbook-dialog-title">
        <div className="guestbook-dialog-head">
          <div className="guestbook-dialog-icon"><PenLine size={25} /></div>
          <h3 id="guestbook-dialog-title">{dialog === 'write' ? 'Viết lưu bút' : dialog === 'detail' ? 'Lời chúc gửi đến chúng mình' : 'Xem tất cả lời chúc'}</h3>
          <button className="guestbook-close" type="button" aria-label="Đóng" onClick={() => setDialog(null)}><X size={28} /></button>
        </div>

        {dialog === 'write' ? <form className="guestbook-form" onSubmit={submitEntry}>
          <label>Họ tên
            <input value={name} onChange={(event) => setName(event.target.value)} placeholder="Nhập họ tên" maxLength={80} autoFocus required />
          </label>
          <label>Nội dung
            <textarea value={message} onChange={(event) => setMessage(event.target.value)} placeholder="Gửi lời chúc đến Đức Huy & Bùi Yến" maxLength={500} required />
          </label>
          {guestbookError && <p className="guestbook-form-error" role="alert">{guestbookError}</p>}
          <div className="guestbook-form-footer"><span>{message.length}/500</span><button className="btn btn-primary" type="submit" disabled={saving}><Send size={16} /> {saving ? 'Đang gửi...' : 'Hoàn tất'}</button></div>
        </form> : dialog === 'detail' && selectedEntry ? <article className="guestbook-detail">
          <Heart size={25} fill="currentColor" strokeWidth={1.2} aria-hidden="true" />
          <p>{selectedEntry.message}</p>
          <div><strong>— {selectedEntry.name} —</strong><time>{formatGuestbookTimestamp(selectedEntry.createdAt)}</time></div>
        </article> : <div className="guestbook-entries">
          {entries.length ? entries.map((entry) => <article key={entry.id} className="guestbook-entry">
            <div><strong>{entry.name}</strong><time>{formatGuestbookTimestamp(entry.createdAt)}</time></div>
            <p>{entry.message}</p>
          </article>) : <div className="guestbook-empty"><p>Chưa có lời chúc nào.</p><button className="btn btn-outline" type="button" onClick={openWriter}>Viết lưu bút</button></div>}
        </div>}
      </div>
    </div>, document.body)}
  </section>;
}

function InvitationEvent({ title, dateISO, time, note }) {
  const [year = '2026', month = '12', day = '28'] = dateISO.slice(0, 10).split('-');
  const weekDays = ['CHỦ NHẬT', 'THỨ HAI', 'THỨ BA', 'THỨ TƯ', 'THỨ NĂM', 'THỨ SÁU', 'THỨ BẢY'];
  const weekDay = weekDays[new Date(Number(year), Number(month) - 1, Number(day)).getDay()];

  return <article className="invitation-event">
    <div className="invitation-event-title">{title}</div>
    <div className={`invitation-event-time ${time.length > 8 ? 'is-text' : ''}`}>{time}</div>
    <div className="invitation-event-date">
      <span>{weekDay}</span>
      <strong>{day}</strong>
      <span>THÁNG <i className="invitation-month-number">{month}</i></span>
    </div>
    <div className="invitation-event-year">{year}</div>
    <p>{note}</p>
  </article>;
}

function PaperInvitationCover() {
  return <section className="paper-invitation-cover" id="thiep-moi" aria-label="Trang bìa thiệp mời">
    <img
      className="paper-invitation-cover-floral"
      src="/photos/bouquet-tulip-panel.png"
      alt=""
      aria-hidden="true"
    />
    <div className="paper-invitation-cover-content">
      <p className="paper-invitation-cover-kicker">WEDDING INVITATION</p>
      <h2>
        <span>{wedding.groom}</span>
        <em>và</em>
        <span>{wedding.bride}</span>
      </h2>
      <p className="paper-invitation-cover-message">
        Trân trọng kính mời bạn đến chung vui<br />
        trong ngày trọng đại của chúng mình.
      </p>
      <div className="paper-invitation-cover-events">
        <p><strong>CHỦ NHẬT · 27.12.2026</strong><span>{wedding.partyHourLabel} · Tiệc cưới</span></p>
        <p><strong>THỨ HAI · 28.12.2026</strong><span>{wedding.ceremonyHourLabel} · Lễ thành hôn</span></p>
      </div>
      <p className="paper-invitation-cover-place">Vĩnh Tường, Vĩnh Phúc</p>
      <i className="paper-invitation-cover-signoff">Hẹn gặp bạn!</i>
    </div>
  </section>;
}

const gateHearts = [
  ['8%', '18%', '0s', '9s', '13px', '10px'],
  ['22%', '74%', '-3s', '11s', '16px', '-14px'],
  ['36%', '26%', '-6s', '10s', '11px', '12px'],
  ['52%', '14%', '-2s', '12s', '12px', '-8px'],
  ['68%', '82%', '-5s', '10.5s', '15px', '14px'],
  ['84%', '28%', '-1.5s', '11.5s', '13px', '-12px'],
  ['90%', '72%', '-4s', '9.5s', '17px', '10px'],
  ['14%', '52%', '-7s', '12.5s', '11px', '8px'],
];

function InvitationGate({ guest, isClosing, onOpen }) {
  const coverDate = getCoverDate(wedding.calendarDateISO || wedding.dateISO);
  const displayDay = Number(coverDate.day) || coverDate.day;
  const displayMonth = Number(coverDate.month) || coverDate.month;

  return createPortal(
    <div className={`invitation-gate ${isClosing ? 'is-closing' : ''}`}>
      <div className="invitation-gate-hearts" aria-hidden="true">
        {gateHearts.map(([left, top, delay, duration, size, drift], index) => (
          <span
            key={index}
            style={{
              '--heart-left': left,
              '--heart-top': top,
              '--heart-delay': delay,
              '--heart-duration': duration,
              '--heart-size': size,
              '--heart-drift': drift,
            }}
          >
            ♥
          </span>
        ))}
      </div>
      <div className="invitation-gate-card" role="dialog" aria-modal="true" aria-label="Mở thiệp mời đám cưới">
        <img className="invitation-gate-floral is-top-left" src="/photos/floral-tulip-lily-corner.png" alt="" aria-hidden="true" />
        <img className="invitation-gate-floral is-bottom-right" src="/photos/floral-tulip-lily-corner.png" alt="" aria-hidden="true" />

        <div className="invitation-gate-seal" aria-hidden="true">
          <Heart size={25} fill="currentColor" strokeWidth={1.4} />
        </div>

        <h1 className="invitation-gate-names">
          <span>{wedding.groom}</span>
          <em>&amp;</em>
          <span>{wedding.bride}</span>
        </h1>

        <div className="invitation-gate-divider" aria-hidden="true">
          <span />
          <Heart size={12} fill="currentColor" strokeWidth={1.4} />
          <span />
        </div>

        <p className="invitation-gate-date">{displayDay} tháng {displayMonth}, {coverDate.fullYear}</p>

        <div className="invitation-gate-invite">
          <span>Thân Mời</span>
          {guest?.name && <strong>{guest.name}</strong>}
        </div>

        <button className="invitation-gate-button" type="button" onClick={onOpen}>
          <span>Mở thiệp</span>
        </button>
      </div>
    </div>,
    document.body
  );
}

export default function App() {
  const invitationSlug = getInvitationSlug();
  const [guest, setGuest] = useState(() => invitationSlug ? undefined : null);
  const [now, setNow] = useState(Date.now());
  const [playing, setPlaying] = useState(false);
  const [showMusicHint, setShowMusicHint] = useState(false);
  const [autoScrollEnabled, setAutoScrollEnabled] = useState(false);
  const [invitationOpened, setInvitationOpened] = useState(false);
  const [invitationClosing, setInvitationClosing] = useState(false);
  const audioRef = useRef(null);
  const stopMusicAutoplayRef = useRef(null);
  const gateCloseTimerRef = useRef(null);

  useEffect(() => {
    if (!invitationSlug) {
      setGuest(null);
      return undefined;
    }
    let active = true;
    setGuest(undefined);
    getInvitationBySlug(invitationSlug)
      .then((invitation) => { if (active) setGuest(invitation || false); })
      .catch((error) => {
        console.error('Không thể tải thông tin khách mời:', error);
        if (active) setGuest(false);
      });
    return () => { active = false; };
  }, [invitationSlug]);

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    if (invitationOpened) return undefined;
    const prevHtmlOverflow = document.documentElement.style.overflow;
    const prevBodyOverflow = document.body.style.overflow;
    document.documentElement.style.overflow = 'hidden';
    document.body.style.overflow = 'hidden';
    return () => {
      document.documentElement.style.overflow = prevHtmlOverflow;
      document.body.style.overflow = prevBodyOverflow;
    };
  }, [invitationOpened]);

  useEffect(() => () => {
    if (gateCloseTimerRef.current) window.clearTimeout(gateCloseTimerRef.current);
  }, []);

  useEffect(() => {
    if (!autoScrollEnabled || !invitationOpened) return undefined;

    let autoScrollTimerId = null;
    let resumeTimerId = null;
    let lastAutomaticScrollAt = 0;
    let pendingScrollPixels = 0;
    let isPointerHeld = false;
    const autoScrollIntervalMs = 50;
    const autoScrollSpeed = 48;
    const resumeDelayMs = 15_000;

    const isTyping = () => {
      const activeElement = document.activeElement;
      return activeElement instanceof HTMLInputElement
        || activeElement instanceof HTMLTextAreaElement
        || activeElement instanceof HTMLSelectElement
        || activeElement?.getAttribute?.('contenteditable') === 'true';
    };

    const canScrollAutomatically = () => {
      const scrollingElement = document.scrollingElement || document.documentElement;
      const maxScrollTop = scrollingElement.scrollHeight - window.innerHeight;
      return !isTyping()
        && !document.querySelector('.guestbook-dialog')
        && !document.querySelector('.gallery-lightbox')
        && scrollingElement.scrollTop < maxScrollTop - 2;
    };

    const stopAutoScroll = () => {
      if (autoScrollTimerId) window.clearInterval(autoScrollTimerId);
      autoScrollTimerId = null;
      pendingScrollPixels = 0;
    };

    const autoScroll = () => {
      if (!canScrollAutomatically()) {
        stopAutoScroll();
        return;
      }
      // A small fixed timer is more dependable than requestAnimationFrame in
      // mobile Chrome/Coc Coc and social-app browsers. Speed is set to 48 px/s.
      pendingScrollPixels += (autoScrollIntervalMs / 1000) * autoScrollSpeed;
      const scrollStep = Math.floor(pendingScrollPixels);
      if (scrollStep > 0) {
        pendingScrollPixels -= scrollStep;
        const scrollingElement = document.scrollingElement || document.documentElement;
        const maxScrollTop = scrollingElement.scrollHeight - window.innerHeight;
        const nextScrollTop = Math.min(scrollingElement.scrollTop + scrollStep, maxScrollTop);
        lastAutomaticScrollAt = Date.now();
        window.scrollTo(0, nextScrollTop);
        // Some embedded mobile browsers expose the correct scrolling element
        // but ignore window.scrollTo; keep this as a synchronous fallback.
        if (Math.abs(scrollingElement.scrollTop - nextScrollTop) > 0.5) {
          scrollingElement.scrollTop = nextScrollTop;
        }
      }
    };

    const startAutoScroll = () => {
      window.clearTimeout(resumeTimerId);
      // The guestbook list continues normally; only its open detail/write
      // dialog pauses automatic scrolling via canScrollAutomatically().
      if (!isPointerHeld && !autoScrollTimerId && canScrollAutomatically()) {
        autoScrollTimerId = window.setInterval(autoScroll, autoScrollIntervalMs);
        autoScroll();
      }
    };

    const pauseForReading = () => {
      stopAutoScroll();
      window.clearTimeout(resumeTimerId);
      if (isPointerHeld) return;
      // After a manual interaction, wait 15 seconds without activity before continuing.
      resumeTimerId = window.setTimeout(startAutoScroll, resumeDelayMs);
    };

    const handleHoldStart = () => {
      isPointerHeld = true;
      stopAutoScroll();
      window.clearTimeout(resumeTimerId);
    };

    const handleHoldEnd = () => {
      if (!isPointerHeld) return;
      isPointerHeld = false;
      pauseForReading();
    };

    const handleScroll = () => {
      // touchstart/pointerdown/wheel stops the timer before a real manual
      // scroll. While it is active, every scroll event comes from auto-scroll.
      if (autoScrollTimerId || Date.now() - lastAutomaticScrollAt < 500) return;
      pauseForReading();
    };
    const handleVisibilityChange = () => {
      if (document.hidden) {
        isPointerHeld = false;
        stopAutoScroll();
      } else {
        pauseForReading();
      }
    };

    const holdStartEvents = ['touchstart', 'pointerdown'];
    const holdEndEvents = ['touchend', 'touchcancel', 'pointerup', 'pointercancel'];
    const interactionEvents = ['wheel', 'touchmove', 'keydown'];
    holdStartEvents.forEach((eventName) => window.addEventListener(eventName, handleHoldStart, { passive: true }));
    holdEndEvents.forEach((eventName) => window.addEventListener(eventName, handleHoldEnd, { passive: true }));
    interactionEvents.forEach((eventName) => window.addEventListener(eventName, pauseForReading, { passive: true }));
    window.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('invitation:activity', pauseForReading);
    document.addEventListener('visibilitychange', handleVisibilityChange);
    // Start as soon as the invitation has opened. The 15-second delay only
    // applies after the guest has manually interacted with the page.
    startAutoScroll();

    return () => {
      stopAutoScroll();
      window.clearTimeout(resumeTimerId);
      holdStartEvents.forEach((eventName) => window.removeEventListener(eventName, handleHoldStart));
      holdEndEvents.forEach((eventName) => window.removeEventListener(eventName, handleHoldEnd));
      interactionEvents.forEach((eventName) => window.removeEventListener(eventName, pauseForReading));
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('invitation:activity', pauseForReading);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [autoScrollEnabled, invitationOpened]);

  useEffect(() => {
    if (!showMusicHint) return undefined;

    const hideHint = () => setShowMusicHint(false);
    const hideTimer = window.setTimeout(hideHint, 2_000);
    const userScrollEvents = ['wheel', 'touchmove'];

    userScrollEvents.forEach((eventName) => window.addEventListener(eventName, hideHint, { passive: true }));
    return () => {
      window.clearTimeout(hideTimer);
      userScrollEvents.forEach((eventName) => window.removeEventListener(eventName, hideHint));
    };
  }, [showMusicHint]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    audio.volume = 0.35;
    const syncPlaying = () => {
      const isPlaying = !audio.paused;
      setPlaying(isPlaying);
      if (isPlaying) setShowMusicHint(false);
    };
    audio.addEventListener('playing', syncPlaying);
    audio.addEventListener('pause', syncPlaying);

    return () => {
      stopMusicAutoplayRef.current?.();
      stopMusicAutoplayRef.current = null;
      audio.removeEventListener('playing', syncPlaying);
      audio.removeEventListener('pause', syncPlaying);
    };
  }, [guest]);

  function handleOpenInvitation() {
    if (invitationClosing || invitationOpened) return;
    window.scrollTo({ top: 0, behavior: 'auto' });

    const audio = audioRef.current;
    if (audio) {
      stopMusicAutoplayRef.current?.();
      audio.volume = 0.35;
      const playPromise = audio.play();
      if (playPromise && typeof playPromise.then === 'function') {
        playPromise
          .then(() => {
            setPlaying(true);
            setShowMusicHint(false);
          })
          .catch(() => {
            setPlaying(false);
            stopMusicAutoplayRef.current = startMusicAutoplay(audio, () => setShowMusicHint(true));
          });
      }
    }

    setAutoScrollEnabled(true);
    setInvitationClosing(true);
    gateCloseTimerRef.current = window.setTimeout(() => {
      setInvitationOpened(true);
      setInvitationClosing(false);
    }, 460);
  }

  async function toggleMusic() {
    const audio = audioRef.current;
    if (!audio) return;
    stopMusicAutoplayRef.current?.();
    setShowMusicHint(false);
    if (audio.paused) {
      try { await audio.play(); setPlaying(true); }
      catch { setPlaying(false); alert('Trình duyệt không phát được nhạc. Hãy kiểm tra file nhạc.'); }
    } else { audio.pause(); setPlaying(false); }
  }

  function toggleAutoScroll() {
    setAutoScrollEnabled((current) => !current);
  }

  if (invitationSlug && guest === undefined) {
    return <main className="notfound"><Heart size={34} color="#b87389" /><h1>Đang mở thiệp mời…</h1><p>Chúng mình đang chuẩn bị lời mời dành riêng cho bạn.</p></main>;
  }

  if (guest === false) {
    return <main className="notfound">
      <Heart size={34} color="#b87389" />
      <h1>Chưa tìm thấy thiệp mời</h1>
      <p>Đường link có thể bị sai hoặc khách mời chưa có trong danh sách.</p>
      <a href="/" className="btn btn-primary">Về trang thiệp cưới <ArrowRight size={16} /></a>
    </main>;
  }

  const coverDate = getCoverDate(wedding.calendarDateISO || wedding.dateISO);

  return <div className="invitation-sheet">
    {!invitationOpened && <InvitationGate guest={guest || null} isClosing={invitationClosing} onOpen={handleOpenInvitation} />}
    {wedding.musicUrl && <audio ref={audioRef} playsInline loop preload="auto" src={wedding.musicUrl} />}
    {/* <PetalFall /> */}
    <section className="photo-cover" aria-label="Ảnh bìa thiệp cưới">
      <img className="photo-cover-image" src={galleryImagePath(wedding.coverPhoto, 'preview')} alt={`Ảnh ${wedding.groom} và ${wedding.bride}`} fetchPriority="high" />
      <div className="photo-cover-shade" aria-hidden="true" />
      <CoverSnowfall />
      <div className="photo-cover-frame" aria-hidden="true" />
      <div className="photo-cover-heading" aria-hidden="true">
        <span>TO BE</span>
        <span>TOGETHER</span>
      </div>
      <div className="photo-cover-date" aria-label={`Ngày cưới ${coverDate.day} tháng ${coverDate.month} năm ${coverDate.fullYear}`}>
        <div className="photo-cover-date-numbers">
          <span className="cover-date-day">{coverDate.day}</span>
          <i className="cover-date-separator" aria-hidden="true">.</i>
          <span className="cover-date-month">{coverDate.month}</span>
          <i className="cover-date-separator" aria-hidden="true">.</i>
          <span className="cover-date-year">{coverDate.year}</span>
        </div>
        <small>LỄ THÀNH HÔN - LỄ VU QUY</small>
      </div>
      <div className="photo-cover-names">
        <span>{wedding.groom}</span>
        <span>{wedding.bride}</span>
      </div>
      {/* <p className="photo-cover-party">TIỆC CƯỚI · 27.12.2026 · {wedding.partyHourLabel}</p> */}
    </section>
    <div className="topline">THE WEDDING INVITATION <span className="topline-dot">✦</span> A DAY TO REMEMBER</div>
    {/* <PaperInvitationCover /> */}
    <main>
      <section className="hero" id="thiep-moi" aria-label="Thiệp mời đám cưới">
        <div className="hero-fade" aria-hidden="true" />
        <img className="hero-floral hero-floral-top" src="/photos/floral-tulip-lily-corner.png" alt="" aria-hidden="true" />
        <img className="hero-floral hero-floral-bottom" src="/photos/floral-tulip-lily-corner.png" alt="" aria-hidden="true" />
        <div className="hero-content">
          <div className="hero-kicker"><span /> SAVE THE DATE <span /></div>
          <div className="hero-rule"><Heart size={21} fill="#b57487" strokeWidth={1.4} /></div>
          <h1><span>{wedding.groom}</span><em>&</em><span>{wedding.bride}</span></h1>
          <p className="hero-subtitle">CHÚNG MÌNH SẮP VỀ CHUNG MỘT NHÀ</p>
          {/* Khối tên khách mời được tạm ẩn để dùng một đường link chung cho mọi người.
          <div className="nameplate">
            <div className="nameplate-leaf">✦</div>
            <span>Trân trọng kính mời</span>
            <strong>Quý khách</strong>
            <p>Đến dự ngày vui và chung vui cùng gia đình chúng mình</p>
          </div>
          */}
          <WeddingCalendar now={now} />
          <a className="hero-venue-shortcut" href="#dia-diem"><MapPin size={15} /> Xem địa điểm tổ chức</a>
        </div>
      </section>

      <WeddingEvents />

      <WeddingInfo />

      {/* <LoveStory /> */}

      {/* <TodayTogether /> */}

      <MomentsCarousel />

      <Guestbook guest={guest || null} />

      <WeddingVenues />

      <WeddingGift />

      <section className="closing section-block">
        <img className="closing-floral" src="/photos/floral-tulip-lily-corner.png" alt="" aria-hidden="true" />
        <div className="closing-heart"><Heart size={28} strokeWidth={1.2} /></div>
        <p>Chúng mình rất mong được gặp bạn trong ngày vui.</p>
        <h2>Hẹn gặp bạn nhé!</h2>
      </section>

      <section className="thanks-photo" aria-label="Lời cảm ơn">
        <img src={galleryImagePath(wedding.thanksPhoto, 'preview')} alt={`Khoảnh khắc của ${wedding.groom} và ${wedding.bride}`} loading="lazy" decoding="async" />
        <div className="thanks-photo-overlay" aria-hidden="true" />
        <div className="thanks-photo-wave thanks-photo-wave-top" aria-hidden="true" />
        <div className="thanks-photo-wave thanks-photo-wave-bottom" aria-hidden="true" />
        <img className="thanks-photo-floral" src="/photos/floral-tulip-lily-corner.png" alt="" aria-hidden="true" />
        <div className="thanks-photo-content">
          <p>Cảm ơn bạn đã cùng chúng mình lưu giữ ngày vui này.</p>
        </div>
      </section>
    </main>
    {invitationOpened && <div className="floating-controls">
      {wedding.musicUrl && <div className="music-control-wrap">
        {showMusicHint && <div className="music-hint" role="status">Chạm vào đây nếu bạn muốn phát nhạc!</div>}
        <button className={`music-button ${playing ? 'is-playing' : ''}`} type="button" aria-label={playing ? 'Tạm dừng nhạc' : 'Phát nhạc nền'} onClick={toggleMusic}>
          {playing
            ? <span className="music-equalizer" aria-hidden="true"><i /><i /><i /><i /></span>
            : <Music2 size={20} />}
        </button>
      </div>}
      <button
        className={`auto-scroll-button ${autoScrollEnabled ? 'is-active' : ''}`}
        type="button"
        aria-label={autoScrollEnabled ? 'Tắt chế độ tự xem thiệp' : 'Bật chế độ tự xem thiệp'}
        aria-pressed={autoScrollEnabled}
        title={autoScrollEnabled ? 'Tắt tự xem thiệp' : 'Tự xem thiệp'}
        onClick={toggleAutoScroll}
      >
        <ChevronDown size={20} aria-hidden="true" />
      </button>
    </div>}
    <footer>Made with <Heart size={12} fill="currentColor" /> · {wedding.groom} & {wedding.bride}</footer>
  </div>;
}
