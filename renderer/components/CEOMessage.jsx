import React, { useState, useEffect, useRef } from 'react';

export default function CEOMessage({ message, type, onClose }) {
  const [displayedText, setDisplayedText] = useState('');
  const [isComplete, setIsComplete] = useState(false);
  const [canDismiss, setCanDismiss] = useState(false);
  const [countdown, setCountdown] = useState(5);
  const charIndexRef = useRef(0);

  // Typewriter effect
  useEffect(() => {
    if (!message) return;

    charIndexRef.current = 0;
    setDisplayedText('');
    setIsComplete(false);

    const interval = setInterval(() => {
      if (charIndexRef.current < message.length) {
        setDisplayedText(message.slice(0, charIndexRef.current + 1));
        charIndexRef.current++;
      } else {
        setIsComplete(true);
        clearInterval(interval);
      }
    }, 35); // 35ms per character for a natural feel

    return () => clearInterval(interval);
  }, [message]);

  // 5-second dismiss lock
  useEffect(() => {
    const interval = setInterval(() => {
      setCountdown(prev => {
        if (prev <= 1) {
          setCanDismiss(true);
          clearInterval(interval);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, []);

  const overlayClass = type === 'win'
    ? 'ceo-overlay-win'
    : type === 'fail'
    ? 'ceo-overlay-fail'
    : 'ceo-overlay-neutral';

  return (
    <div className={`ceo-overlay ${overlayClass}`}>
      <div className="max-w-2xl w-full text-center animate-scale-in">
        {/* CEO Badge */}
        <div className="mb-8">
          <span className="inline-block px-4 py-1.5 bg-accent-gold/10 border border-accent-gold/30 rounded-full text-accent-gold font-mono text-xs uppercase tracking-widest">
            Your CEO Speaks
          </span>
        </div>

        {/* Message */}
        <div className="mb-12">
          <p className={`font-display text-2xl md:text-3xl leading-relaxed text-text-primary ${
            !isComplete ? 'typewriter-cursor' : ''
          }`}>
            {displayedText}
          </p>
        </div>

        {/* Dismiss Button */}
        <button
          id="dismiss-ceo-message"
          onClick={canDismiss ? onClose : undefined}
          className={`px-8 py-3 rounded-lg font-mono text-sm transition-all duration-300 ${
            canDismiss
              ? 'btn-primary cursor-pointer'
              : 'bg-bg-elevated text-text-muted border border-border-subtle cursor-not-allowed'
          }`}
          disabled={!canDismiss}
        >
          {canDismiss ? 'Acknowledged' : `Read this. (${countdown}s)`}
        </button>

        {/* Subtle indicator */}
        {type === 'win' && (
          <p className="mt-6 text-xs font-mono text-accent-green/60">Keep pushing.</p>
        )}
        {type === 'fail' && (
          <p className="mt-6 text-xs font-mono text-accent-red/60">You know what to do.</p>
        )}
      </div>
    </div>
  );
}
