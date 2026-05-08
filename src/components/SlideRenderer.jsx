import React from 'react';
import { DynamicElement } from './SlideCanvas';
import { theme } from '../theme';

// Pure visual renderer at exactly the same dimensions as the web canvas preview.
// Used by the hidden render farm so dom-to-pptx can capture each slide.
const SlideRenderer = ({ slide }) => {
  if (!slide) return null;

  const bgStyle = slide.background?.startsWith('linear') || slide.background?.startsWith('radial')
    ? { backgroundImage: slide.background }
    : { backgroundColor: slide.background || theme.colors.surface };

  return (
    <div style={{
      width: '1000px',
      height: '562px',
      ...bgStyle,
      borderRadius: '16px',
      padding: '32px 48px',
      display: 'flex',
      flexDirection: 'column',
      overflow: 'hidden',
      position: 'relative',
      fontFamily: 'Calibri, sans-serif',
    }}>
      {/* Top accent bar */}
      <div style={{
        position: 'absolute', top: 0, left: 0, right: 0, height: '4px',
        background: `linear-gradient(to right, ${theme.colors.accent}, ${theme.colors.accentSoft}, ${theme.colors.accentWarm})`,
      }} />

      {/* Title */}
      <h1 style={{
        fontSize: slide.titleSize ? `${slide.titleSize}px` : '32px',
        fontWeight: slide.titleBold === false ? '400' : '800',
        color: slide.titleColor || theme.colors.titleOnLight,
        fontFamily: slide.titleFont || 'Calibri, sans-serif',
        marginBottom: '4px',
        lineHeight: '1.2',
      }}>
        {slide.title}
      </h1>

      {/* Subtitle */}
      {slide.subtitle && (
        <p style={{
          fontSize: slide.subtitleSize ? `${slide.subtitleSize}px` : '16px',
          color: slide.subtitleColor || theme.colors.accent,
          fontWeight: '600',
          marginBottom: '20px',
          fontFamily: slide.subtitleFont || 'Calibri, sans-serif',
        }}>
          {slide.subtitle}
        </p>
      )}
      {!slide.subtitle && <div style={{ height: '12px' }} />}

      {/* Elements */}
      <div style={{
        flex: 1,
        display: 'flex',
        flexDirection: slide.layout === 'split' ? 'row' : 'column',
        gap: '16px',
        overflow: 'hidden',
        justifyContent: 'center',
      }}>
        {slide.elements && slide.elements.length > 0
          ? slide.elements.map((el, idx) => (
              <DynamicElement key={idx} element={el} slideTheme={slide} />
            ))
          : (
            <p style={{
              fontSize: '18px',
              lineHeight: '1.7',
              color: slide.contentColor || theme.colors.bodyOnLight,
            }}>
              {slide.content}
            </p>
          )
        }
      </div>

      {/* Footer */}
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingTop: '16px',
        borderTop: `1px solid ${theme.colors.surfaceMuted}`,
        marginTop: 'auto',
      }}>
        <span style={{ fontSize: '10px', fontWeight: '700', color: theme.colors.body, letterSpacing: '0.1em' }}>
          AURA STUDIO PRO
        </span>
        <span style={{ fontSize: '12px', fontWeight: '700', color: theme.colors.body }}>
          {slide.id}
        </span>
      </div>
    </div>
  );
};

export default SlideRenderer;
