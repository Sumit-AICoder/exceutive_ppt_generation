import React from 'react';

const SlideThumbnail = ({ slide, isActive, onClick }) => {
  // Get a preview summary from elements
  const getPreview = () => {
    if (slide.content) return slide.content.substring(0, 40);
    if (slide.elements && slide.elements.length > 0) {
      const types = slide.elements.map(e => e.type.replace('-', ' ')).join(', ');
      return types;
    }
    return 'Empty slide';
  };

  return (
    <button
      onClick={onClick}
      style={{
        width: '100%', padding: '12px 16px', borderRadius: '12px',
        textAlign: 'left', display: 'flex', flexDirection: 'column', gap: '4px',
        background: isActive ? '#6366f110' : 'transparent',
        border: isActive ? '1.5px solid #6366f1' : '1px solid transparent',
        transition: 'all 0.15s ease'
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%' }}>
        <span style={{ fontSize: '13px', fontWeight: '700', color: isActive ? '#6366f1' : '#0f172a' }}>
          {slide.title ? slide.title.substring(0, 20) : 'Untitled'}
        </span>
        <span style={{ fontSize: '10px', fontWeight: '700', color: '#94a3b8', background: '#f1f5f9', padding: '2px 6px', borderRadius: '4px' }}>
          {slide.id}
        </span>
      </div>
      <span style={{ fontSize: '11px', color: '#94a3b8', lineHeight: '1.3' }}>
        {getPreview()}
      </span>
    </button>
  );
};

export default SlideThumbnail;
