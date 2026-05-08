import React, { useState, useCallback, useRef } from 'react';
import AgentPanel from './components/AgentPanel';
import ChatInterface from './components/ChatInterface';
import SlideCanvas from './components/SlideCanvas';
import SlideRenderer from './components/SlideRenderer';
import { parseCommand } from './services/aiAssistant';
import { parseTemplate } from './services/templateParser';
import { validateSlide } from './services/slideValidator';
import { exportToPptx as domExportToPptx } from 'dom-to-pptx';
import { Download, ChevronLeft, ChevronRight, Sparkles, Share2, X, LayoutTemplate, Upload } from 'lucide-react';

function App() {
  const [slides, setSlides] = useState([]);
  const [activeIndex, setActiveIndex] = useState(0);
  const [isThinking, setIsThinking] = useState(false);
  const [agentTasks, setAgentTasks] = useState([]);
  const [validationResult, setValidationResult] = useState(null);
  const [externalPrompt, setExternalPrompt] = useState('');
  const [isExporting, setIsExporting] = useState(false);
  const [exportProgress, setExportProgress] = useState('');
  const renderFarmRef = useRef(null);
  const templateInputRef = useRef(null);
  const [activeTemplate, setActiveTemplate] = useState(null);
  const [templateLoading, setTemplateLoading] = useState(false);

  const handleTemplateUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setTemplateLoading(true);
    try {
      const template = await parseTemplate(file);
      setActiveTemplate(template);
      setAgentTasks([{
        tool: 'template',
        toolLabel: `Brand Loaded  ${template.name}`,
        description: `bg: ${template.background}  |  text: ${template.textDark}\naccent1: ${template.accentCycle[0]}  accent2: ${template.accentCycle[1]}  accent3: ${template.accentCycle[2]}\naccent4: ${template.accentCycle[3]}  accent5: ${template.accentCycle[4]}  accent6: ${template.accentCycle[5]}\nFont: ${template.fonts.heading} / ${template.fonts.body}`,
        swatches: [template.background, template.textDark, ...template.accentCycle],
      }]);
    } catch (err) {
      console.error('Template parse failed:', err);
      setAgentTasks([{ tool: 'presentation', toolLabel: 'Template Error', description: err.message }]);
    } finally {
      setTemplateLoading(false);
      e.target.value = '';
    }
  };

  const handleExport = async () => {
    if (slides.length === 0) return;
    setIsExporting(true);
    setExportProgress('Rendering...');
    try {
      const farm = renderFarmRef.current;
      const slideEls = farm ? Array.from(farm.querySelectorAll('.pptx-slide-frame')) : [];
      if (slideEls.length === 0) throw new Error('No slide elements found');
      setExportProgress('Building PPTX...');
      await domExportToPptx(slideEls, { fileName: 'AuraStudio_Presentation.pptx' });
      setExportProgress('Done!');
      setTimeout(() => { setIsExporting(false); setExportProgress(''); }, 1000);
    } catch (err) {
      console.error('Export failed:', err);
      setExportProgress('Export failed');
      setTimeout(() => { setIsExporting(false); setExportProgress(''); }, 2000);
    }
  };

  const ELEMENT_LABELS = {
    'kpi-grid': 'KPI metrics grid',
    'feature-cards': 'Feature cards',
    'highlight-card': 'Highlight callout',
    'bullet-list': 'Bullet list',
    'text-block': 'Text block',
    'timeline': 'Timeline',
    'comparison': 'Comparison',
    'image': 'Image',
    'image-text': 'Image + text',
  };

  const simulateAgentFlow = useCallback(async (plan, resultSlides) => {
    const slideCount = resultSlides?.length || 0;

    // Step 1: Reasoning phase — stream plan steps one by one
    setAgentTasks(prev => [...prev, {
      tool: 'thinking',
      toolLabel: 'Strategic Analysis',
      subtasks: plan.map(step => ({ label: step, status: 'pending' })),
      remaining: plan.length
    }]);

    for (let i = 0; i < plan.length; i++) {
      await new Promise(r => setTimeout(r, 550));
      setAgentTasks(prev => {
        const updated = [...prev];
        const last = { ...updated[updated.length - 1] };
        last.subtasks = last.subtasks.map((s, idx) => ({
          ...s,
          status: idx < i ? 'done' : idx === i ? 'active' : 'pending'
        }));
        last.remaining = plan.length - i - 1;
        updated[updated.length - 1] = last;
        return updated;
      });
    }

    await new Promise(r => setTimeout(r, 350));
    setAgentTasks(prev => {
      const updated = [...prev];
      const last = { ...updated[updated.length - 1] };
      last.subtasks = last.subtasks.map(s => ({ ...s, status: 'done' }));
      last.remaining = 0;
      updated[updated.length - 1] = last;
      return updated;
    });

    // Step 2: Per-slide build — show title + element breakdown
    for (let i = 0; i < slideCount; i++) {
      await new Promise(r => setTimeout(r, 250));
      const slide = resultSlides[i];
      const elementSummary = (slide.elements || [])
        .map(el => ELEMENT_LABELS[el.type] || el.type)
        .join(' · ');
      const bgHint = (slide.background || '').includes('gradient') ? 'gradient bg'
        : (slide.background || '#ffffff') === '#ffffff' || (slide.background || '') === '#f8fafc' ? 'light bg'
        : 'dark bg';
      setAgentTasks(prev => [...prev, {
        tool: 'presentation',
        toolLabel: `Slide ${i + 1}  ${bgHint}`,
        description: slide.title
          ? `"${slide.title.slice(0, 60)}${slide.title.length > 60 ? '…' : ''}"${elementSummary ? `\n${elementSummary}` : ''}`
          : elementSummary || 'Standard layout',
      }]);
    }
  }, []);

  const handleCommand = async (text, uploadedImage = null) => {
    setIsThinking(true);
    setAgentTasks([]); // Clear previous tasks
    setValidationResult(null); // Clear previous validation

    setAgentTasks([{
      tool: 'presentation',
      toolLabel: 'Aura  Reading your brief',
      description: 'Parsing intent, identifying narrative structure, and selecting element types…',
    }]);

    // Pass the currently active slide so the AI can edit it in place
    const activeSlide = slides[activeIndex] || null;
    
    // If an image is uploaded, augment the instruction so the AI knows to include it
    let augmentedText = text;
    if (uploadedImage) {
      augmentedText = text 
        ? `${text}\n\n[USER HAS UPLOADED AN IMAGE: "${uploadedImage.fileName}". Include an 'image' element in the slide with the placeholder URL "__UPLOADED_IMAGE__". The user wants this image displayed on the slide.]`
        : `Add the uploaded image "${uploadedImage.fileName}" to the current slide. Use an 'image' element with the placeholder URL "__UPLOADED_IMAGE__".`;
    }

    let result;
    try {
      result = await parseCommand(augmentedText, slides, activeSlide, activeTemplate);
    } catch (err) {
      console.error('parseCommand threw:', err);
      setAgentTasks(prev => [...prev, {
        tool: 'presentation',
        toolLabel: 'Error',
        description: `API call failed: ${err.message}\nCheck browser Console (F12) for details.`,
      }]);
      setIsThinking(false);
      return;
    }

    // Detect fallback (no AI response) and warn visibly
    if (!result.slides || result.slides.length === 0) {
      setAgentTasks(prev => [...prev, {
        tool: 'presentation',
        toolLabel: 'API Error',
        description: 'No slides returned. Check the browser Console (F12 → Console) to see the exact API error from Claude Opus.',
      }]);
      setIsThinking(false);
      return;
    }

    if (result.plan) {
      await simulateAgentFlow(result.plan, result.slides || []);
    }

    // Replace placeholder image URLs with actual uploaded data URL
    if (uploadedImage && result.slides) {
      result.slides = result.slides.map(slide => ({
        ...slide,
        elements: (slide.elements || []).map(el => {
          if (el.type === 'image' && el.content === '__UPLOADED_IMAGE__') {
            return { ...el, content: uploadedImage.dataUrl };
          }
          if (el.type === 'image-text' && el.content?.image === '__UPLOADED_IMAGE__') {
            return { ...el, content: { ...el.content, image: uploadedImage.dataUrl } };
          }
          return el;
        })
      }));
    }

    let finalSlides = [];
    if (result.slides && result.slides.length > 0) {
      // If user uploaded image but AI didn't include an image element, inject one
      if (uploadedImage) {
        result.slides = result.slides.map(slide => {
          const hasImage = (slide.elements || []).some(el => 
            el.type === 'image' || el.type === 'image-text'
          );
          if (!hasImage) {
            return {
              ...slide,
              elements: [
                ...(slide.elements || []),
                { type: 'image', content: uploadedImage.dataUrl, style: { caption: uploadedImage.fileName, maxHeight: '280px' } }
              ]
            };
          }
          return slide;
        });
      }

      if (result.action === 'edit') {
        // EDIT mode: replace the current slide in place
        const updatedSlide = {
          ...result.slides[0],
          id: activeSlide?.id || slides[activeIndex]?.id || activeIndex + 1
        };
        setSlides(prev => {
          const updated = [...prev];
          updated[activeIndex] = updatedSlide;
          finalSlides = updated;
          return updated;
        });
      } else {
        // CREATE mode: append new slides
        const newSlides = result.slides.map((s, idx) => ({
          ...s,
          id: slides.length + idx + 1
        }));
        setSlides(prev => {
          const updated = [...prev, ...newSlides];
          finalSlides = updated;
          return updated;
        });
        setActiveIndex(slides.length);
      }
    }
    
    setIsThinking(false);

    // Run Validation Agent on the new/updated slide
    if (finalSlides.length > 0) {
      const targetIndex = result.action === 'edit' ? activeIndex : finalSlides.length - 1;
      const validation = await validateSlide(finalSlides[targetIndex]);
      setValidationResult(validation);
    }
  };

  const handleApplyRecommendation = (prompt) => {
    setExternalPrompt(prompt);
  };

  const handleReset = () => {
    if (window.confirm('Are you sure you want to clear all slides and start over?')) {
      setSlides([]);
      setActiveIndex(0);
      setAgentTasks([]);
      setValidationResult(null);
    }
  };

  const updateSlide = (updatedSlide) => {
    const newSlides = [...slides];
    newSlides[activeIndex] = updatedSlide;
    setSlides(newSlides);
  };

  const goNext = () => { if (activeIndex < slides.length - 1) setActiveIndex(activeIndex + 1); setValidationResult(null); };
  const goPrev = () => { if (activeIndex > 0) setActiveIndex(activeIndex - 1); setValidationResult(null); };

  return (
    <div style={{ display: 'grid', gridTemplateColumns: '380px 1fr', gridTemplateRows: '56px 1fr', height: '100vh', width: '100vw', background: '#f8fafc' }}>

      {/* Top Bar */}
      <div style={{ gridColumn: '1 / -1', display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 24px', borderBottom: '1px solid #e5e7eb', background: 'white' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div style={{ width: '28px', height: '28px', borderRadius: '8px', background: 'linear-gradient(135deg, #6366f1, #a855f7)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white' }}>
              <Sparkles size={14} />
            </div>
            <span style={{ fontSize: '14px', fontWeight: '700', color: '#0f172a' }}>AuraStudio Pro</span>
          </div>

          {/* Flow mode switcher */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '4px', background: '#f1f5f9', borderRadius: '10px', padding: '3px' }}>
            <button
              onClick={() => { setActiveTemplate(null); templateInputRef.current && (templateInputRef.current.value = ''); }}
              style={{ padding: '5px 12px', borderRadius: '8px', fontSize: '12px', fontWeight: '600', border: 'none', cursor: 'pointer', background: !activeTemplate ? 'white' : 'transparent', color: !activeTemplate ? '#0f172a' : '#94a3b8', boxShadow: !activeTemplate ? '0 1px 3px rgba(0,0,0,0.08)' : 'none', display: 'flex', alignItems: 'center', gap: '5px', transition: 'all 0.15s' }}
            >
              <Sparkles size={12} /> Free Form
            </button>
            <button
              onClick={() => !activeTemplate && templateInputRef.current?.click()}
              style={{ padding: '5px 12px', borderRadius: '8px', fontSize: '12px', fontWeight: '600', border: 'none', cursor: 'pointer', background: activeTemplate ? 'white' : 'transparent', color: activeTemplate ? '#6366f1' : '#94a3b8', boxShadow: activeTemplate ? '0 1px 3px rgba(0,0,0,0.08)' : 'none', display: 'flex', alignItems: 'center', gap: '5px', transition: 'all 0.15s' }}
            >
              <LayoutTemplate size={12} /> Template
            </button>
          </div>

          {/* Active template badge / upload prompt */}
          {activeTemplate ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '4px 10px 4px 8px', background: '#f0fdf4', borderRadius: '8px', border: '1px solid #86efac' }}>
              <div style={{ display: 'flex', gap: '4px' }}>
                {activeTemplate.accentCycle.slice(0, 4).map((c, i) => (
                  <div key={i} style={{ width: '10px', height: '10px', borderRadius: '50%', background: c }} />
                ))}
              </div>
              <span style={{ fontSize: '12px', fontWeight: '700', color: '#15803d' }}>{activeTemplate.name}</span>
              <button onClick={() => setActiveTemplate(null)} style={{ color: '#86efac', background: 'none', border: 'none', cursor: 'pointer', display: 'flex', padding: '0' }}>
                <X size={13} />
              </button>
            </div>
          ) : (
            <button
              onClick={() => templateInputRef.current?.click()}
              disabled={templateLoading}
              style={{ display: 'flex', alignItems: 'center', gap: '5px', padding: '4px 10px', borderRadius: '8px', fontSize: '12px', fontWeight: '600', color: '#64748b', background: 'transparent', border: '1px dashed #cbd5e1', cursor: 'pointer' }}
            >
              <Upload size={12} /> {templateLoading ? 'Parsing…' : 'Upload .pptx template'}
            </button>
          )}
          <input ref={templateInputRef} type="file" accept=".pptx,.ppt" style={{ display: 'none' }} onChange={handleTemplateUpload} />
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <button
            onClick={handleReset}
            style={{ padding: '6px 12px', borderRadius: '8px', fontSize: '12px', fontWeight: '600', color: '#ef4444', background: '#fef2f2', border: '1px solid #fee2e2', display: 'flex', alignItems: 'center', gap: '6px' }}
          >
            <X size={14} /> Reset
          </button>
          <button style={{ padding: '6px 12px', borderRadius: '8px', fontSize: '12px', fontWeight: '600', color: '#64748b', background: '#f1f5f9', border: '1px solid #e2e8f0', display: 'flex', alignItems: 'center', gap: '6px' }}>
            <Share2 size={14} /> Share
          </button>
          <button
            onClick={handleExport}
            disabled={isExporting || slides.length === 0}
            style={{ padding: '6px 16px', borderRadius: '8px', fontSize: '12px', fontWeight: '600', color: 'white', background: isExporting ? '#6366f1' : '#0f172a', border: 'none', display: 'flex', alignItems: 'center', gap: '6px', opacity: (isExporting || slides.length === 0) ? 0.7 : 1, cursor: isExporting ? 'wait' : 'pointer', minWidth: '140px', justifyContent: 'center', transition: 'all 0.2s' }}
          >
            {isExporting ? (
              <>{exportProgress}</>
            ) : (
              <><Download size={14} /> Export to PPT</>
            )}
          </button>
        </div>
      </div>

      {/* Left: Agent Panel + Chat Input */}
      <div style={{ gridColumn: '1', display: 'flex', flexDirection: 'column', overflow: 'hidden', borderRight: '1px solid #e5e7eb', background: 'white' }}>
        <div style={{ flex: 1, overflowY: 'auto' }}>
          <AgentPanel
            tasks={agentTasks}
            isThinking={isThinking}
            validation={validationResult}
            onApplyRecommendation={handleApplyRecommendation}
          />
        </div>
        {/* Chat input pinned to left panel bottom */}
        <div style={{ padding: '12px 16px', borderTop: '1px solid #f1f5f9', background: 'white', flexShrink: 0 }}>
          <ChatInterface
            onCommand={handleCommand}
            externalPrompt={externalPrompt}
            onPromptClear={() => setExternalPrompt('')}
          />
        </div>
      </div>

      {/* Right: Slide Preview */}
      <div style={{ gridColumn: '2', background: '#f8fafc', display: 'flex', flexDirection: 'column', overflow: 'hidden', position: 'relative' }}>

        {/* Slide Thumbnails Row */}
        {slides.length > 0 && (
          <div style={{ display: 'flex', gap: '8px', padding: '12px 24px', background: 'white', borderBottom: '1px solid #e5e7eb', overflowX: 'auto', alignItems: 'center' }}>
            <button onClick={goPrev} disabled={activeIndex === 0} style={{ color: activeIndex === 0 ? '#e2e8f0' : '#64748b', flexShrink: 0 }}><ChevronLeft size={18} /></button>
            {slides.map((slide, idx) => (
              <button
                key={slide.id}
                onClick={() => { setActiveIndex(idx); setValidationResult(null); }}
                style={{
                  minWidth: '80px', height: '45px', borderRadius: '8px', fontSize: '10px', fontWeight: '700',
                  background: activeIndex === idx ? '#6366f1' : '#f1f5f9',
                  color: activeIndex === idx ? 'white' : '#64748b',
                  border: activeIndex === idx ? '2px solid #6366f1' : '1px solid #e2e8f0',
                  flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center'
                }}
              >
                Slide {idx + 1}
              </button>
            ))}
            <button onClick={goNext} disabled={activeIndex === slides.length - 1} style={{ color: activeIndex === slides.length - 1 ? '#e2e8f0' : '#64748b', flexShrink: 0 }}><ChevronRight size={18} /></button>
          </div>
        )}

        {/* Canvas */}
        <SlideCanvas
          slide={slides[activeIndex]}
          onUpdate={updateSlide}
          totalSlides={slides.length}
          currentIndex={activeIndex}
          activeTemplate={activeTemplate}
        />
      </div>

      {/* Hidden render farm: all slides rendered off-screen for dom-to-pptx capture */}
      <div
        ref={renderFarmRef}
        aria-hidden="true"
        style={{ position: 'fixed', left: '-9999px', top: 0, pointerEvents: 'none', zIndex: -1 }}
      >
        {slides.map((slide) => (
          <div key={slide.id} className="pptx-slide-frame" style={{ width: '1000px', height: '562px', overflow: 'hidden' }}>
            <SlideRenderer slide={slide} />
          </div>
        ))}
      </div>

      <style>{`
        @keyframes spin { to { transform: rotate(360deg); } }
      `}</style>
    </div>
  );
}

export default App;
