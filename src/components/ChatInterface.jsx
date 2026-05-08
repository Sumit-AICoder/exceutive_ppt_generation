import React, { useState, useEffect, useRef } from 'react';
import { Sparkles, Plus, Mic, Square, ImagePlus, X } from 'lucide-react';

const ChatInterface = ({ onCommand, externalPrompt, onPromptClear }) => {
  const [input, setInput] = useState('');
  const [uploadedImage, setUploadedImage] = useState(null); // { dataUrl, fileName }
  const fileInputRef = useRef(null);

  useEffect(() => {
    if (externalPrompt) {
      setInput(externalPrompt);
      onPromptClear();
    }
  }, [externalPrompt, onPromptClear]);

  const handleSend = () => {
    if (!input.trim() && !uploadedImage) return;
    onCommand(input, uploadedImage);
    setInput('');
    setUploadedImage(null);
  };

  const handleImageUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    
    // Validate file type
    if (!file.type.startsWith('image/')) {
      alert('Please select an image file.');
      return;
    }

    // Validate file size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      alert('Image must be under 5MB.');
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      setUploadedImage({
        dataUrl: event.target.result,
        fileName: file.name,
      });
    };
    reader.readAsDataURL(file);
    
    // Reset file input so same file can be re-selected
    e.target.value = '';
  };

  const removeImage = () => {
    setUploadedImage(null);
  };

  return (
    <div style={{ width: '100%' }}>
      <div style={{
        background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '14px',
        padding: '10px 14px', display: 'flex', flexDirection: 'column', gap: '8px',
      }}>
        {/* Image Preview */}
        {uploadedImage && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '6px 0' }}>
            <div style={{ position: 'relative', flexShrink: 0 }}>
              <img 
                src={uploadedImage.dataUrl} 
                alt={uploadedImage.fileName}
                style={{ 
                  width: '56px', height: '56px', borderRadius: '10px', 
                  objectFit: 'cover', border: '2px solid #e2e8f0'
                }} 
              />
              <button 
                onClick={removeImage}
                style={{ 
                  position: 'absolute', top: '-6px', right: '-6px',
                  width: '20px', height: '20px', borderRadius: '50%',
                  background: '#ef4444', color: 'white', border: 'none',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  cursor: 'pointer', boxShadow: '0 2px 6px rgba(239,68,68,0.4)',
                  padding: 0,
                }}
              >
                <X size={10} />
              </button>
            </div>
            <span style={{ fontSize: '12px', color: '#64748b', fontWeight: '500' }}>
              {uploadedImage.fileName}
            </span>
          </div>
        )}

        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleSend()}
          placeholder={uploadedImage ? "Describe how to use this image…" : "Ask Aura to build or edit slides…"}
          style={{ width: '100%', border: 'none', outline: 'none', fontSize: '13px', color: '#0f172a', background: 'transparent', fontFamily: 'Calibri, sans-serif', padding: '2px 0', textAlign: 'left' }}
        />
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
            {/* Hidden file input */}
            <input 
              ref={fileInputRef} 
              type="file" 
              accept="image/*" 
              style={{ display: 'none' }} 
              onChange={handleImageUpload} 
            />
            <button 
              onClick={() => fileInputRef.current?.click()}
              title="Upload image"
              style={{ 
                color: uploadedImage ? '#6366f1' : '#94a3b8', 
                display: 'flex', alignItems: 'center', gap: '4px',
                background: 'none', border: 'none', cursor: 'pointer',
                padding: '4px',
                borderRadius: '6px',
                transition: 'all 0.15s ease',
              }}
              onMouseEnter={(e) => e.currentTarget.style.background = '#f1f5f9'}
              onMouseLeave={(e) => e.currentTarget.style.background = 'none'}
            >
              <ImagePlus size={16} />
            </button>
            <div style={{ display: 'flex', gap: '4px', alignItems: 'center', background: '#f1f5f9', borderRadius: '6px', padding: '4px 8px' }}>
              <Sparkles size={12} style={{ color: '#6366f1' }} />
              <span style={{ fontSize: '11px', fontWeight: '700', color: '#6366f1' }}>Standard</span>
            </div>
          </div>
          <div style={{ display: 'flex', gap: '8px' }}>
            <button style={{ color: '#94a3b8', background: 'none', border: 'none', cursor: 'pointer' }}><Mic size={16} /></button>
            <button 
              onClick={handleSend}
              style={{ width: '28px', height: '28px', borderRadius: '8px', background: '#0f172a', color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center', border: 'none', cursor: 'pointer' }}
            >
              <Square size={10} fill="white" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ChatInterface;
