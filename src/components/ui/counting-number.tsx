import React, { useEffect, useRef, useState, useMemo } from 'react';

export interface CountingNumberProps {
  number?: number | string;
  fromNumber?: number;
  padStart?: boolean | number;
  decimalSeparator?: string;
  thousandSeparator?: string | boolean;
  decimalPlaces?: number;
  delay?: number;
  duration?: number;
  inView?: boolean;
  prefix?: string;
  suffix?: string;
  currency?: boolean;
  className?: string;
  format?: (value: number) => string;
}

/**
 * Format a number according to the configuration props.
 * Supports standard and Indian numbering formats (en-IN).
 */
export function formatNumberString(
  val: number,
  options: {
    decimalPlaces?: number;
    decimalSeparator?: string;
    thousandSeparator?: string | boolean;
    padStart?: boolean | number;
    currency?: boolean;
    prefix?: string;
    suffix?: string;
    format?: (v: number) => string;
  }
): string {
  if (options.format) {
    return options.format(val);
  }

  const {
    decimalPlaces = 0,
    decimalSeparator = '.',
    thousandSeparator = true,
    padStart = false,
    currency = false,
    prefix = '',
    suffix = '',
  } = options;

  // Fix decimal places
  const fixed = Math.max(0, decimalPlaces);
  const rounded = Number(val.toFixed(fixed));

  let intPart = Math.floor(Math.abs(rounded)).toString();
  const fracPart = fixed > 0 ? (Math.abs(rounded) % 1).toFixed(fixed).slice(2) : '';

  // Handle padStart (e.g. padStart: true -> '00' or padStart: 3 -> '005')
  if (padStart) {
    const padLength = typeof padStart === 'number' ? padStart : 2;
    intPart = intPart.padStart(padLength, '0');
  }

  // Handle thousands grouping
  if (thousandSeparator) {
    if (currency) {
      // Indian numbering format (e.g. 12,34,567)
      const lastThree = intPart.substring(intPart.length - 3);
      const otherNumbers = intPart.substring(0, intPart.length - 3);
      intPart = otherNumbers !== '' 
        ? otherNumbers.replace(/\B(?=(\d{2})+(?!\d))/g, ',') + ',' + lastThree 
        : lastThree;
    } else {
      // Standard international format (e.g. 1,234,567)
      const sep = typeof thousandSeparator === 'string' ? thousandSeparator : ',';
      intPart = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, sep);
    }
  }

  const sign = val < 0 ? '-' : '';
  const decimalStr = fracPart ? `${decimalSeparator}${fracPart}` : '';

  return `${sign}${prefix}${intPart}${decimalStr}${suffix}`;
}

/**
 * Helper to parse string representations like '₹1,50,000.00' or '45%' or '12'
 */
function parseValue(
  input: number | string | undefined, 
  defaultPrefix: string, 
  defaultSuffix: string, 
  defaultDecimals?: number,
  defaultCurrency?: boolean
) {
  if (typeof input === 'number') {
    return {
      num: isNaN(input) ? 0 : input,
      prefix: defaultPrefix,
      suffix: defaultSuffix,
      decimals: defaultDecimals ?? 0,
      currency: defaultCurrency ?? (defaultPrefix.includes('₹') || defaultPrefix.includes('Rs')),
      isStaticText: false,
      staticText: '',
    };
  }

  if (typeof input !== 'string') {
    return {
      num: 0,
      prefix: defaultPrefix,
      suffix: defaultSuffix,
      decimals: defaultDecimals ?? 0,
      currency: defaultCurrency ?? false,
      isStaticText: false,
      staticText: '',
    };
  }

  const trimmed = input.trim();
  if (!trimmed) {
    return {
      num: 0,
      prefix: defaultPrefix,
      suffix: defaultSuffix,
      decimals: defaultDecimals ?? 0,
      currency: defaultCurrency ?? false,
      isStaticText: false,
      staticText: '',
    };
  }

  // Detect currency prefix
  let detectedPrefix = defaultPrefix;
  let detectedSuffix = defaultSuffix;
  let working = trimmed;

  if (working.startsWith('₹') || working.startsWith('Rs.') || working.startsWith('Rs ')) {
    if (working.startsWith('₹')) {
      detectedPrefix = detectedPrefix || '₹';
      working = working.replace(/^₹\s*/, '');
    } else {
      detectedPrefix = detectedPrefix || 'Rs. ';
      working = working.replace(/^Rs\.?\s*/, '');
    }
  }

  if (working.endsWith('%')) {
    detectedSuffix = detectedSuffix || '%';
    working = working.replace(/\s*%$/, '');
  }

  // Strip commas
  const cleaned = working.replace(/,/g, '');
  const parsed = parseFloat(cleaned);

  if (isNaN(parsed)) {
    return {
      num: 0,
      prefix: '',
      suffix: '',
      decimals: 0,
      currency: false,
      isStaticText: true,
      staticText: trimmed,
    };
  }

  // Detect decimal places from input if not explicitly provided
  let detectedDecimals = defaultDecimals;
  if (detectedDecimals === undefined) {
    const dotIdx = cleaned.indexOf('.');
    detectedDecimals = dotIdx >= 0 ? cleaned.length - dotIdx - 1 : 0;
  }

  const isCurr = defaultCurrency ?? (detectedPrefix.includes('₹') || defaultPrefix.includes('Rs'));

  return {
    num: parsed,
    prefix: detectedPrefix,
    suffix: detectedSuffix,
    decimals: detectedDecimals,
    currency: isCurr,
    isStaticText: false,
    staticText: '',
  };
}

/**
 * CountingNumber Component (Animate UI Compatible)
 * 
 * Smoothly animates numbers transitioning from one value to another (or counting up from 0)
 * using direct DOM updates for 60fps/120fps hardware acceleration with zero React re-render lag.
 */
export const CountingNumber: React.FC<CountingNumberProps> = ({
  number = 0,
  fromNumber = 0,
  padStart = false,
  decimalSeparator = '.',
  thousandSeparator = true,
  decimalPlaces,
  delay = 0,
  duration = 1.2,
  inView = true,
  prefix = '',
  suffix = '',
  currency,
  className = '',
  format,
}) => {
  const spanRef = useRef<HTMLSpanElement>(null);
  const prevNumberRef = useRef<number>(fromNumber);
  const [hasAnimated, setHasAnimated] = useState(false);
  const [isInView, setIsInView] = useState(!inView);

  const parsed = useMemo(() => {
    return parseValue(number, prefix, suffix, decimalPlaces, currency);
  }, [number, prefix, suffix, decimalPlaces, currency]);

  // InView Observer
  useEffect(() => {
    if (!inView) {
      setIsInView(true);
      return;
    }

    const element = spanRef.current;
    if (!element) return;

    if (typeof IntersectionObserver === 'undefined') {
      setIsInView(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const [entry] = entries;
        if (entry.isIntersecting) {
          setIsInView(true);
          observer.disconnect();
        }
      },
      { threshold: 0.1 }
    );

    observer.observe(element);
    return () => observer.disconnect();
  }, [inView]);

  // Animation Loop with Spring Deceleration
  useEffect(() => {
    if (parsed.isStaticText) return;
    if (!isInView) return;

    const span = spanRef.current;
    if (!span) return;

    const endVal = parsed.num;

    // Check prefers-reduced-motion
    if (typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      span.textContent = formatNumberString(endVal, {
        decimalPlaces: parsed.decimals,
        decimalSeparator,
        thousandSeparator,
        padStart,
        currency: parsed.currency,
        prefix: parsed.prefix,
        suffix: parsed.suffix,
        format,
      });
      prevNumberRef.current = endVal;
      return;
    }

    const startVal = hasAnimated ? prevNumberRef.current : fromNumber;
    const diff = endVal - startVal;

    if (diff === 0) {
      span.textContent = formatNumberString(endVal, {
        decimalPlaces: parsed.decimals,
        decimalSeparator,
        thousandSeparator,
        padStart,
        currency: parsed.currency,
        prefix: parsed.prefix,
        suffix: parsed.suffix,
        format,
      });
      return;
    }

    let animationFrameId: number;
    let startTime: number | null = null;
    const animDuration = Math.max(0.3, duration) * 1000;
    const animDelay = delay > 0 ? (delay < 10 ? delay * 1000 : delay) : 0;

    let timeoutId: any = null;

    const startAnimation = () => {
      const step = (timestamp: number) => {
        if (!startTime) startTime = timestamp;
        const elapsed = timestamp - startTime;
        const progress = Math.min(elapsed / animDuration, 1);

        // Smooth Quartic Deceleration (Fast start, buttery soft landing like spring physics)
        const easedProgress = 1 - Math.pow(1 - progress, 4);
        const currentVal = startVal + diff * easedProgress;

        if (span) {
          span.textContent = formatNumberString(currentVal, {
            decimalPlaces: parsed.decimals,
            decimalSeparator,
            thousandSeparator,
            padStart,
            currency: parsed.currency,
            prefix: parsed.prefix,
            suffix: parsed.suffix,
            format,
          });
        }

        if (progress < 1) {
          animationFrameId = requestAnimationFrame(step);
        } else {
          // Final exact value guarantee
          if (span) {
            span.textContent = formatNumberString(endVal, {
              decimalPlaces: parsed.decimals,
              decimalSeparator,
              thousandSeparator,
              padStart,
              currency: parsed.currency,
              prefix: parsed.prefix,
              suffix: parsed.suffix,
              format,
            });
          }
          prevNumberRef.current = endVal;
          setHasAnimated(true);
        }
      };

      animationFrameId = requestAnimationFrame(step);
    };

    if (animDelay > 0) {
      timeoutId = setTimeout(startAnimation, animDelay);
    } else {
      startAnimation();
    }

    return () => {
      if (timeoutId) clearTimeout(timeoutId);
      if (animationFrameId) cancelAnimationFrame(animationFrameId);
    };
  }, [
    parsed,
    fromNumber,
    isInView,
    duration,
    delay,
    decimalSeparator,
    thousandSeparator,
    padStart,
    format,
  ]);

  if (parsed.isStaticText) {
    return (
      <span className={`tabular-nums inline-block select-none ${className}`}>
        {parsed.staticText}
      </span>
    );
  }

  // Initial text content for SSR and instant layout stability
  const initialText = formatNumberString(fromNumber, {
    decimalPlaces: parsed.decimals,
    decimalSeparator,
    thousandSeparator,
    padStart,
    currency: parsed.currency,
    prefix: parsed.prefix,
    suffix: parsed.suffix,
    format,
  });

  const finalAriaLabel = formatNumberString(parsed.num, {
    decimalPlaces: parsed.decimals,
    decimalSeparator,
    thousandSeparator,
    padStart,
    currency: parsed.currency,
    prefix: parsed.prefix,
    suffix: parsed.suffix,
    format,
  });

  return (
    <span
      ref={spanRef}
      className={`tabular-nums inline-block select-none ${className}`}
      aria-label={finalAriaLabel}
      role="text"
    >
      {initialText}
    </span>
  );
};

export default CountingNumber;
