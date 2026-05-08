import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Code2, Eye, TrendingUp, Target, Zap, Award, BarChart3, Globe, Lightbulb, Shield, Sparkles } from 'lucide-react';
import { theme } from '../theme';

const ICON_MAP = {
  'trending': TrendingUp, 'target': Target, 'zap': Zap, 'award': Award,
  'chart': BarChart3, 'globe': Globe, 'idea': Lightbulb, 'shield': Shield,
};

const ACCENT_COLORS = theme.colors.accentCycle;

export const DynamicElement = ({ element, slideTheme }) => {
  const { type, content, style = {} } = element;

  switch (type) {
    case 'kpi-grid': {
      const items = content || [];
      const rawCols = style.columns || 3;
      // Auto-correct columns to avoid orphaned cards (last row with only 1 card).
      // E.g. 5 items in 2 cols → try cols=3 first; fall back to centering the orphan.
      let cols = rawCols;
      if (items.length > 1 && items.length % cols === 1) {
        const reduced = cols - 1;
        if (reduced > 0 && items.length % reduced === 0) cols = reduced;
      }
      const hasOrphan = items.length > 1 && items.length % cols === 1;
      return (
        <div style={{ display: 'grid', gridTemplateColumns: `repeat(${cols}, 1fr)`, gap: '16px', width: '100%', alignItems: 'start' }}>
          {items.map((item, idx) => {
            const accent = ACCENT_COLORS[idx % ACCENT_COLORS.length];
            const isOrphan = hasOrphan && idx === items.length - 1;
            const card = (
              <div style={{
                padding: '24px', borderRadius: '16px', position: 'relative', overflow: 'hidden',
                background: `linear-gradient(135deg, ${accent}08, ${accent}15)`,
                border: `1px solid ${accent}20`,
                width: isOrphan ? `calc((100% - ${(cols - 1) * 16}px) / ${cols})` : '100%',
              }}>
                <div style={{ position: 'absolute', top: '-20px', right: '-20px', width: '80px', height: '80px', borderRadius: '50%', background: `${accent}08` }} />
                <div style={{ fontSize: '11px', color: theme.colors.muted, fontWeight: '700', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: '8px' }}>{item.label}</div>
                <div style={{ fontSize: '32px', fontWeight: '800', color: accent, lineHeight: '1' }}>{item.value}</div>
                {item.change && (
                  <div style={{ fontSize: '12px', color: item.change.startsWith('+') ? theme.colors.success : item.change.startsWith('-') ? theme.colors.danger : theme.colors.muted, fontWeight: '600', marginTop: '6px' }}>
                    {item.change}
                  </div>
                )}
              </div>
            );
            // Orphaned last card — span full row width but center it at the natural card width
            if (isOrphan) {
              return (
                <div key={idx} style={{ gridColumn: `1 / ${cols + 1}`, display: 'flex', justifyContent: 'flex-start' }}>
                  {card}
                </div>
              );
            }
            return <React.Fragment key={idx}>{card}</React.Fragment>;
          })}
        </div>
      );
    }

    case 'text-block':
      return (
        <div contentEditable suppressContentEditableWarning
          style={{ fontSize: style.fontSize ? `${style.fontSize}px` : '16px', lineHeight: '1.8', color: style.color || theme.colors.bodyOnLight, fontFamily: style.fontFace || 'inherit', fontWeight: style.bold ? '700' : 'normal', fontStyle: style.italic ? 'italic' : 'normal', outline: 'none', ...style }}
        >{content}</div>
      );

    case 'highlight-card':
      return (
        <div style={{
          padding: '28px 36px', borderRadius: style.borderRadius ? `${style.borderRadius * 20}px` : '20px', position: 'relative', overflow: 'hidden',
          background: style.backgroundColor ? style.backgroundColor : `linear-gradient(135deg, ${theme.colors.accent} 0%, #8B5CF6 50%, ${theme.colors.accentSoft} 100%)`,
          color: style.color || 'white', fontFamily: style.fontFace || 'inherit'
        }}>
          <div style={{ position: 'absolute', top: 0, right: 0, width: '200px', height: '200px', background: 'radial-gradient(circle, rgba(255,255,255,0.1) 0%, transparent 70%)' }} />
          <div style={{ fontSize: style.labelSize ? `${style.labelSize}px` : '11px', opacity: 0.7, marginBottom: '10px', fontWeight: '700', letterSpacing: '0.1em', textTransform: 'uppercase', color: style.labelColor || 'inherit' }}>
            {style.label || 'KEY INSIGHT'}
          </div>
          <div style={{ fontSize: style.fontSize ? `${style.fontSize}px` : '18px', fontWeight: style.bold === false ? '400' : '700', lineHeight: '1.5', position: 'relative' }}>{content}</div>
        </div>
      );

    case 'bullet-list':
      return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', ...style }}>
          {(Array.isArray(content) ? content : [content]).map((item, idx) => {
            const accent = ACCENT_COLORS[idx % ACCENT_COLORS.length];
            return (
              <div key={idx} style={{ display: 'flex', alignItems: 'flex-start', gap: '14px' }}>
                <div style={{ width: '28px', height: '28px', borderRadius: '8px', background: `${accent}15`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, marginTop: '2px' }}>
                  <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: accent }} />
                </div>
                <span style={{ fontSize: '15px', color: '#334155', lineHeight: '1.6' }}>{item}</span>
              </div>
            );
          })}
        </div>
      );

    case 'feature-cards':
      return (
        <div style={{ display: 'grid', gridTemplateColumns: `repeat(${style.columns || 3}, 1fr)`, gap: style.gap ? `${style.gap * 8}px` : '16px', width: '100%', alignItems: 'start' }}>
          {(content || []).map((card, idx) => {
            const cs = card.style || {};
            const accent = ACCENT_COLORS[idx % ACCENT_COLORS.length];
            const IconComp = ICON_MAP[card.icon] || Zap;
            return (
              <div key={idx} style={{
                padding: '24px', borderRadius: cs.borderRadius ? `${cs.borderRadius * 16}px` : '16px',
                background: cs.backgroundColor || style.cardBackground || theme.colors.surface,
                border: `1px solid ${cs.borderColor || style.borderColor || theme.colors.border}`,
                boxShadow: theme.shadow.cardSoft,
                transition: 'transform 0.2s', cursor: 'default'
              }}>
                <div style={{ width: '40px', height: '40px', borderRadius: '12px', background: `${accent}12`, display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '16px' }}>
                  <IconComp size={20} style={{ color: accent }} />
                </div>
                <h4 style={{ fontSize: cs.titleSize ? `${cs.titleSize}px` : style.titleSize ? `${style.titleSize}px` : '15px', fontWeight: '700', color: cs.titleColor || style.titleColor || theme.colors.titleOnLight, marginBottom: '8px', fontFamily: cs.fontFace || style.fontFace || 'inherit' }}>{card.title}</h4>
                <p style={{ fontSize: cs.fontSize ? `${cs.fontSize}px` : style.fontSize ? `${style.fontSize}px` : '13px', color: cs.color || style.color || theme.colors.muted, lineHeight: '1.5', fontFamily: cs.fontFace || style.fontFace || 'inherit' }}>{card.description}</p>
              </div>
            );
          })}
        </div>
      );

    case 'timeline':
      return (
        <div style={{ display: 'flex', gap: '0', width: '100%', ...style }}>
          {(content || []).map((step, idx) => {
            const accent = ACCENT_COLORS[idx % ACCENT_COLORS.length];
            return (
              <div key={idx} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', position: 'relative' }}>
                {idx < content.length - 1 && <div style={{ position: 'absolute', top: '18px', left: '50%', width: '100%', height: '2px', background: theme.colors.border, zIndex: 0 }} />}
                <div style={{ width: '36px', height: '36px', borderRadius: '50%', background: accent, color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: '800', fontSize: '14px', zIndex: 1, boxShadow: `0 4px 12px ${accent}40` }}>
                  {idx + 1}
                </div>
                <h5 style={{ fontSize: '13px', fontWeight: '700', color: theme.colors.titleOnLight, marginTop: '12px', textAlign: 'center' }}>{step.title}</h5>
                <p style={{ fontSize: '11px', color: theme.colors.mutedSoft, textAlign: 'center', marginTop: '4px', lineHeight: '1.4' }}>{step.description}</p>
              </div>
            );
          })}
        </div>
      );

    case 'comparison':
      return (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', width: '100%' }}>
          {(content || []).map((col, idx) => (
            <div key={idx} style={{
              padding: '24px', borderRadius: '16px',
              background: idx === 0 ? theme.colors.surfaceMuted : `linear-gradient(135deg, ${theme.colors.accent} 0%, #8B5CF6 100%)`,
              color: idx === 0 ? theme.colors.titleOnLight : 'white',
              border: idx === 0 ? `1px solid ${theme.colors.border}` : 'none'
            }}>
              <h4 style={{ fontSize: '16px', fontWeight: '700', marginBottom: '16px' }}>{col.title}</h4>
              {col.points.map((p, pIdx) => (
                <div key={pIdx} style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '10px' }}>
                  <div style={{ width: '6px', height: '6px', borderRadius: '50%', background: idx === 0 ? theme.colors.accent : 'rgba(255,255,255,0.6)', flexShrink: 0 }} />
                  <span style={{ fontSize: '13px', lineHeight: '1.4' }}>{p}</span>
                </div>
              ))}
            </div>
          ))}
        </div>
      );

    case 'image':
      return (
        <div style={{ width: '100%', display: 'flex', flexDirection: 'column', alignItems: style.align === 'left' ? 'flex-start' : style.align === 'right' ? 'flex-end' : 'center', gap: '10px', ...style }}>
          <img
            src={content}
            alt={style.caption || 'Slide image'}
            referrerPolicy="no-referrer"
            style={{
              maxWidth: style.maxWidth || '100%',
              maxHeight: style.maxHeight || '320px',
              width: style.width || 'auto',
              height: style.height || 'auto',
              borderRadius: '14px',
              objectFit: style.objectFit || 'cover',
              boxShadow: '0 4px 20px rgba(0,0,0,0.10)',
              border: `1px solid ${theme.colors.border}`,
            }}
            onError={(e) => {
              e.target.style.display = 'none';
              e.target.nextSibling && (e.target.nextSibling.style.display = 'flex');
            }}
          />
          <div style={{ display: 'none', width: style.maxWidth || '300px', height: '180px', borderRadius: '14px', background: theme.colors.surfaceMuted, border: `2px dashed ${theme.colors.body}`, alignItems: 'center', justifyContent: 'center', flexDirection: 'column', gap: '6px', color: theme.colors.mutedSoft, fontSize: '13px', fontWeight: '600' }}>
            <span>Image could not be loaded</span>
            {typeof content === 'string' && content.startsWith('http') && <a href={content} target="_blank" rel="noopener noreferrer" style={{ fontSize: '11px', color: theme.colors.accent, wordBreak: 'break-all', maxWidth: '260px', textAlign: 'center' }}>Open original →</a>}
          </div>
          {style.caption && <p style={{ fontSize: '12px', color: theme.colors.mutedSoft, fontWeight: '600', textAlign: 'center', margin: 0 }}>{style.caption}</p>}
        </div>
      );

    case 'image-text':
      return (
        <div style={{ display: 'grid', gridTemplateColumns: style.imagePosition === 'right' ? '1fr 1fr' : '1fr 1fr', gap: '24px', width: '100%', alignItems: 'center', ...style }}>
          {style.imagePosition === 'right' ? (
            <>
              <div style={{ fontSize: '15px', lineHeight: '1.7', color: theme.colors.bodyOnLight }}>{content.text}</div>
              <img src={content.image} alt="" referrerPolicy="no-referrer" style={{ width: '100%', borderRadius: '14px', objectFit: 'cover', boxShadow: '0 4px 20px rgba(0,0,0,0.10)' }} />
            </>
          ) : (
            <>
              <img src={content.image} alt="" referrerPolicy="no-referrer" style={{ width: '100%', borderRadius: '14px', objectFit: 'cover', boxShadow: '0 4px 20px rgba(0,0,0,0.10)' }} />
              <div style={{ fontSize: '15px', lineHeight: '1.7', color: theme.colors.bodyOnLight }}>{content.text}</div>
            </>
          )}
        </div>
      );

    default:
      return <div style={style}>{typeof content === 'string' ? content : JSON.stringify(content)}</div>;
  }
};

const SlideCanvas = ({ slide, onUpdate, totalSlides, currentIndex, activeTemplate }) => {
  const [activeTab, setActiveTab] = useState('preview');

  if (!slide) {
    return (
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', background: '#f8fafc', padding: '40px' }}>
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }}
          style={{ textAlign: 'center', maxWidth: '400px' }}
        >
          <div style={{ width: '64px', height: '64px', borderRadius: '20px', background: `linear-gradient(135deg, ${theme.colors.accent}, ${theme.colors.accentSoft})`, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white', margin: '0 auto 24px', boxShadow: `0 8px 24px ${theme.colors.accent}4D` }}>
            <Sparkles size={32} />
          </div>
          <h2 style={{ fontSize: '24px', fontWeight: '800', color: theme.colors.titleOnLight, marginBottom: '12px' }}>Blank Canvas</h2>
          <p style={{ fontSize: '15px', color: theme.colors.muted, lineHeight: '1.6', marginBottom: '24px' }}>
            Aura is ready to build your presentation. Type an instruction below to generate your first slide!
          </p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <div style={{ padding: '10px 16px', background: theme.colors.surface, borderRadius: '10px', border: `1px solid ${theme.colors.border}`, fontSize: '13px', color: theme.colors.bodyOnLight, textAlign: 'left', fontWeight: '600' }}>
              "Create a pitch deck for a startup"
            </div>
            <div style={{ padding: '10px 16px', background: theme.colors.surface, borderRadius: '10px', border: `1px solid ${theme.colors.border}`, fontSize: '13px', color: theme.colors.bodyOnLight, textAlign: 'left', fontWeight: '600' }}>
              "Build a slide about AI market trends"
            </div>
          </div>
        </motion.div>
      </div>
    );
  }

  const handleTextChange = (field, value) => {
    onUpdate({ ...slide, [field]: value });
  };

  const bgStyle = slide.background?.startsWith('linear') || slide.background?.startsWith('radial')
    ? { backgroundImage: slide.background }
    : { backgroundColor: slide.background || theme.colors.surface };

  return (
    <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', padding: '24px 40px' }}>

      {/* Template mode banner */}
      {activeTemplate && (
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '10px', padding: '6px 12px', background: '#f0fdf4', borderRadius: '8px', border: '1px solid #86efac' }}>
          <div style={{ display: 'flex', gap: '3px' }}>
            {activeTemplate.accentCycle.slice(0, 5).map((c, i) => (
              <div key={i} style={{ width: '8px', height: '8px', borderRadius: '50%', background: c }} />
            ))}
          </div>
          <span style={{ fontSize: '11px', fontWeight: '700', color: '#15803d' }}>Template: {activeTemplate.name}</span>
          <span style={{ fontSize: '11px', color: '#86efac' }}>·</span>
          <span style={{ fontSize: '11px', color: '#4ade80' }}>{activeTemplate.fonts.heading}</span>
        </div>
      )}

      {/* Tab Bar & Counter */}
      {totalSlides > 0 && (
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
          <div style={{ display: 'flex', gap: '4px', background: theme.colors.surfaceMuted, borderRadius: '10px', padding: '4px' }}>
            <button onClick={() => setActiveTab('preview')}
              style={{ padding: '6px 16px', borderRadius: '8px', fontSize: '13px', fontWeight: '600', background: activeTab === 'preview' ? theme.colors.accent : 'transparent', color: activeTab === 'preview' ? 'white' : theme.colors.muted, border: 'none', display: 'flex', alignItems: 'center', gap: '6px' }}>
              <Eye size={14} /> Preview
            </button>
            <button onClick={() => setActiveTab('code')}
              style={{ padding: '6px 16px', borderRadius: '8px', fontSize: '13px', fontWeight: '600', background: activeTab === 'code' ? theme.colors.accent : 'transparent', color: activeTab === 'code' ? 'white' : theme.colors.muted, border: 'none', display: 'flex', alignItems: 'center', gap: '6px' }}>
              <Code2 size={14} /> Code
            </button>
          </div>
          <div style={{ fontSize: '13px', fontWeight: '700', color: theme.colors.mutedSoft }}>{currentIndex + 1} / {totalSlides}</div>
        </div>
      )}

      {/* Slide */}
      <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
        {activeTab === 'preview' ? (
          <div id="slide-capture-target" style={{
            width: '100%', maxWidth: '1000px', aspectRatio: '16 / 9',
            ...bgStyle, borderRadius: '16px', boxShadow: theme.shadow.elevated,
            border: `1px solid ${theme.colors.border}`, padding: '32px 48px',
            display: 'flex', flexDirection: 'column', overflow: 'hidden', position: 'relative'
          }}>
            {/* Decorative accent bar */}
            <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: '4px', background: `linear-gradient(to right, ${theme.colors.accent}, ${theme.colors.accentSoft}, ${theme.colors.accentWarm})` }} />

            <AnimatePresence mode="wait">
              <motion.div key={slide.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} style={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
                <h1 contentEditable suppressContentEditableWarning onBlur={(e) => handleTextChange('title', e.target.innerText)}
                  style={{ fontSize: slide.titleSize ? `${slide.titleSize}px` : '32px', fontWeight: slide.titleBold === false ? '400' : '800', color: slide.titleColor || theme.colors.titleOnLight, fontFamily: slide.titleFont || 'inherit', outline: 'none', marginBottom: '4px', lineHeight: '1.2' }}>
                  {slide.title}
                </h1>
                {slide.subtitle && <p style={{ fontSize: slide.subtitleSize ? `${slide.subtitleSize}px` : '16px', color: slide.subtitleColor || theme.colors.accent, fontWeight: '600', marginBottom: '20px', fontFamily: slide.subtitleFont || 'inherit' }}>{slide.subtitle}</p>}
                {!slide.subtitle && <div style={{ height: '12px' }} />}

                <div style={{ flex: 1, display: 'flex', flexDirection: slide.layout === 'split' ? 'row' : 'column', gap: '16px', overflow: 'hidden', justifyContent: 'center' }}>
                  {slide.elements && slide.elements.length > 0
                    ? slide.elements.map((el, idx) => <DynamicElement key={idx} element={el} slideTheme={slide} />)
                    : <p contentEditable suppressContentEditableWarning onBlur={(e) => handleTextChange('content', e.target.innerText)}
                        style={{ fontSize: '18px', lineHeight: '1.7', color: slide.contentColor || theme.colors.bodyOnLight, outline: 'none' }}>{slide.content}</p>
                  }
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: '16px', borderTop: `1px solid ${theme.colors.surfaceMuted}`, marginTop: 'auto' }}>
                  <span style={{ fontSize: '10px', fontWeight: '700', color: theme.colors.body, letterSpacing: '0.1em' }}>AURA STUDIO PRO</span>
                  <span style={{ fontSize: '12px', fontWeight: '700', color: theme.colors.body }}>{slide.id}</span>
                </div>
              </motion.div>
            </AnimatePresence>
          </div>
        ) : (
          <div style={{ width: '100%', maxWidth: '1000px', height: '100%', background: '#1e1e2e', borderRadius: '16px', padding: '24px', overflowY: 'auto' }}>
            <pre style={{ color: '#a6adc8', fontSize: '12px', lineHeight: '1.6', whiteSpace: 'pre-wrap', fontFamily: theme.fonts.mono }}>
              {JSON.stringify(slide, null, 2)}
            </pre>
          </div>
        )}
      </div>
    </div>
  );
};

export default SlideCanvas;
