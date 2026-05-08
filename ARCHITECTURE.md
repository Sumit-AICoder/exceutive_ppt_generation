# AuraStudio Pro — Architecture

> AI-powered presentation builder (React 19 + Vite) that generates, previews, and exports professional PowerPoint decks.

---

## System Overview

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                          AuraStudio Pro — Browser App                       │
│                                                                             │
│  ┌──────────────────────┐          ┌──────────────────────────────────────┐ │
│  │    LEFT PANEL        │          │         RIGHT PANEL                  │ │
│  │                      │          │                                      │ │
│  │  ┌────────────────┐  │          │  ┌────────────────────────────────┐  │ │
│  │  │  AgentPanel    │  │          │  │  Slide Thumbnails (nav strip)  │  │ │
│  │  │                │  │          │  └────────────────────────────────┘  │ │
│  │  │  • Reasoning   │  │          │                                      │ │
│  │  │  • Build steps │  │          │  ┌────────────────────────────────┐  │ │
│  │  │  • Template    │  │          │  │       SlideCanvas              │  │ │
│  │  │    swatches    │  │          │  │                                │  │ │
│  │  │  • Design Audit│  │          │  │  Preview ◄──► Code (JSON)     │  │ │
│  │  └────────────────┘  │          │  │  DynamicElement renderers      │  │ │
│  │                      │          │  │  (kpi-grid, feature-cards,     │  │ │
│  │  ┌────────────────┐  │          │  │   highlight-card, timeline,    │  │ │
│  │  │ ChatInterface  │  │          │  │   comparison, bullet-list,     │  │ │
│  │  │  (text input)  │  │          │  │   text-block, image, ...)      │  │ │
│  │  └────────────────┘  │          │  └────────────────────────────────┘  │ │
│  └──────────────────────┘          └──────────────────────────────────────┘ │
│                                                                             │
│  ┌─────────────────────────────────────────────────────────────────────┐   │
│  │  TOP BAR:  Logo │ Free Form ◄──► Template Mode │ Upload .pptx │ Export│  │
│  └─────────────────────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────────────────────┘
```

---

## Two Creation Flows

```
USER PROMPT
     │
     ▼
┌────────────────────────────────────────────────────────────┐
│                      Flow Selector (Top Bar)               │
└────────────────────────────────────────────────────────────┘
         │                              │
         ▼                              ▼
  ┌─────────────┐               ┌──────────────────┐
  │  Free Form  │               │  Template Mode   │
  │             │               │                  │
  │  AI creates │               │  1. Upload .pptx │
  │  with full  │               │  2. Parse theme  │
  │  creative   │               │     XML (JSZip)  │
  │  freedom    │               │  3. Extract hex  │
  │             │               │     colors+fonts │
  └──────┬──────┘               └────────┬─────────┘
         │                               │
         │           ┌───────────────────┘
         │           │  Brand palette injected
         │           │  FIRST in system prompt
         ▼           ▼
   ┌─────────────────────┐
   │    aiAssistant.js   │
   │  (Azure GPT-4.1)    │
   │                     │
   │  System prompt =    │
   │  [Template block?]  │
   │  + SYSTEM_PROMPT    │
   │                     │
   │  Returns: {         │
   │    action,          │
   │    plan[],          │
   │    slides[]         │
   │  }                  │
   └──────────┬──────────┘
              │
              ▼
   ┌─────────────────────┐
   │   simulateAgent     │
   │   Flow()            │
   │                     │
   │  Stream plan steps  │
   │  → AgentPanel UI    │
   │  Per-slide summary  │
   │  with element types │
   └──────────┬──────────┘
              │
              ▼
   ┌─────────────────────┐
   │   React State       │
   │   setSlides([...])  │
   └──────────┬──────────┘
              │
     ┌────────┴────────┐
     ▼                 ▼
 SlideCanvas      SlideRenderer
 (interactive)    (hidden farm)
 editable text    1000×562 px
 preview          off-screen
```

---

## Component Tree

```
App.jsx  (root state: slides, activeIndex, activeTemplate, isExporting)
│
├── TOP BAR
│   ├── Logo
│   ├── Flow Mode Toggle  [Free Form | Template]
│   ├── Template Badge / Upload button
│   └── Action buttons  [Reset | Share | Export to PPT]
│
├── LEFT PANEL
│   ├── AgentPanel.jsx
│   │   ├── Header (Aura Agent)
│   │   ├── Task stream  (Reasoning → Building per-slide)
│   │   │   ├── tool: 'thinking'  → subtask checklist with spin animation
│   │   │   ├── tool: 'presentation' → slide title + element summary
│   │   │   └── tool: 'template' → color swatch grid + monospace details
│   │   └── Design Audit  (score, grade, 6 checks, recommendations)
│   │
│   └── ChatInterface.jsx  (pinned bottom)
│       ├── Image upload preview
│       ├── Text input (left-aligned)
│       └── Send + Mic + Image buttons
│
├── RIGHT PANEL
│   ├── Slide thumbnail strip  (horizontal scroll, prev/next)
│   └── SlideCanvas.jsx
│       ├── Template mode banner (green, shows palette + font)
│       ├── Tab bar  [Preview | Code]
│       ├── Preview mode
│       │   └── DynamicElement (switch on el.type)
│       │       ├── kpi-grid        (auto-corrects orphaned cards)
│       │       ├── highlight-card  (gradient or solid accent)
│       │       ├── feature-cards   (icon + title + description)
│       │       ├── bullet-list     (colored dot squares)
│       │       ├── timeline        (numbered circles + connectors)
│       │       ├── comparison      (2-column: neutral vs accent)
│       │       ├── text-block      (contentEditable)
│       │       ├── image           (with error fallback)
│       │       └── image-text      (2-col grid)
│       └── Code mode  (JSON viewer)
│
└── HIDDEN RENDER FARM  (position: fixed, left: -9999px)
    └── SlideRenderer.jsx × N slides  (1000×562px each, for dom-to-pptx)
```

---

## Services & Utilities

```
┌─────────────────────────────────────────────────────────────────┐
│                        Services Layer                           │
├─────────────────────┬───────────────────────┬───────────────────┤
│   aiAssistant.js    │   slideValidator.js   │ templateParser.js │
│                     │                       │                   │
│  Azure GPT-4.1      │  Azure GPT-4.1        │  JSZip parser     │
│                     │                       │                   │
│  Input:             │  Input:               │  Input:           │
│   text, slides,     │   slide JSON          │   .pptx File      │
│   activeSlide,      │                       │                   │
│   template?         │  Output:              │  Reads:           │
│                     │   { score, grade,     │  ppt/theme/       │
│  Output:            │     checks[6],        │    theme1.xml     │
│   { action,         │     recommendations } │  ppt/slideMasters/│
│     plan[],         │                       │    slideMaster.xml│
│     slides[] }      │  Runs AFTER every     │  docProps/core.xml│
│                     │  slide creation →     │                   │
│  Business Analyst   │  shows in AgentPanel  │  Output:          │
│  Design Framework   │  Design Audit section │   { name, colors, │
│  enforced via       │                       │     fonts,        │
│  system prompt      │  Fallback: rule-based │     accentCycle } │
│                     │  heuristics (no API)  │                   │
└─────────────────────┴───────────────────────┴───────────────────┘

┌─────────────────────────────────────────────────────────────────┐
│                         Utilities                               │
├──────────────────────────────┬──────────────────────────────────┤
│       exportPpt.js           │           theme.js               │
│                              │                                  │
│  Native pptxgenjs exporter   │  Single source of truth for      │
│  (kept as fallback)          │  design tokens:                  │
│                              │  colors, fonts, sizes,           │
│  Per-element renderers:      │  spacing, radius, shadow         │
│  kpi-grid → roundRect shapes │                                  │
│  timeline → ellipse + line   │  Shared by:                      │
│  highlight → gradient rect   │  • SlideCanvas.jsx               │
│  image → addImage(dataURL)   │  • SlideRenderer.jsx             │
│                              │  • exportPpt.js                  │
└──────────────────────────────┴──────────────────────────────────┘
```

---

## Export Pipeline

```
User clicks "Export to PPT"
         │
         ▼
  dom-to-pptx library
  (primary export path)
         │
         ├── Reads hidden render farm DOM
         │   (SlideRenderer × N slides at 1000×562px)
         │
         ├── Traverses computed styles:
         │   • Flexbox/Grid positions → inch coordinates
         │   • CSS gradients → vector SVGs (DrawingML)
         │   • box-shadow → OOXML polar coords
         │   • border-radius → pptxgenjs roundRect
         │   • fonts → embedded in PPTX
         │
         └── Outputs: AuraStudio_Presentation.pptx
                      (fully editable native shapes,
                       not image embeds)
```

---

## Data Flow — Slide JSON Schema

```json
{
  "id": 1,
  "title": "Strategic Headline — The So What",
  "titleSize": 30,
  "titleFont": "Calibri",
  "titleColor": "#0F172A",
  "titleBold": true,
  "subtitle": "Supporting context subheadline",
  "subtitleColor": "#6366F1",
  "subtitleFont": "Calibri",
  "layout": "standard",
  "background": "linear-gradient(135deg, #0F172A 0%, #1E1B4B 100%)",
  "contentColor": "#CBD5E1",
  "contentFont": "Calibri",
  "speakerNotes": "Presenter talking points...",
  "elements": [
    {
      "type": "kpi-grid | feature-cards | highlight-card | bullet-list | timeline | comparison | text-block | image | image-text",
      "content": "string | array | object",
      "style": { "columns": 3, "fontSize": 14, "backgroundColor": "#6366F1" }
    }
  ]
}
```

---

## AI Prompt Architecture

```
┌──────────────────────────────────────────────────────────┐
│                    System Prompt Stack                    │
│                                                          │
│  ┌────────────────────────────────────────────────────┐  │
│  │  [TEMPLATE BLOCK — only when template is active]   │  │
│  │                                                    │  │
│  │  • Company name                                    │  │
│  │  • Exact JSON field → hex value mapping            │  │
│  │  • Accent cycle order                              │  │
│  │  • Example slide JSON with brand colors            │  │
│  │  • Zero-tolerance brand rule                       │  │
│  └────────────────────────────────────────────────────┘  │
│                          +                               │
│  ┌────────────────────────────────────────────────────┐  │
│  │  SYSTEM_PROMPT (always present)                    │  │
│  │                                                    │  │
│  │  1. Intent Detection    (create vs edit)           │  │
│  │  2. Design Philosophy   (consulting-grade)         │  │
│  │  3. Plan Quality        (BA chain-of-thought)      │  │
│  │  4. Visual Variety      (background rotation)      │  │
│  │  5. Content Density     (zero overflow policy)     │  │
│  │  6. Element Types       (7 types + usage rules)    │  │
│  │  7. Dynamic Styling     (per-element style props)  │  │
│  │  8. BA Design Framework (4 questions per slide)    │  │
│  │  9. Grid Balance Rules  (no orphaned cards)        │  │
│  │  10. Scorecard Rules    (comparison format)        │  │
│  │  11. Slide-by-slide     (reasoning per slide)      │  │
│  │  12. Output Format      (strict JSON schema)       │  │
│  └────────────────────────────────────────────────────┘  │
│                                                          │
│  Temperature: 0.7    Max tokens: 8000                    │
│  Model: Azure GPT-4.1  (gpt-4.1 deployment)             │
└──────────────────────────────────────────────────────────┘

Validation pass (separate call, temp 0.3, max 1500 tokens):
  Slide JSON → slideValidator.js → { score, grade, checks, recommendations }
```

---

## Tech Stack

| Layer | Technology |
|---|---|
| Framework | React 19 + Vite 8 |
| Animations | Framer Motion 12 |
| Icons | Lucide React |
| AI Model | Azure OpenAI GPT-4.1 (`gpt-4.1`) |
| PPTX Export (primary) | dom-to-pptx 1.1.8 (DOM → native OOXML) |
| PPTX Export (fallback) | pptxgenjs 4.0.1 (programmatic shapes) |
| Template Parsing | JSZip 3.10 (unzip .pptx → read theme XML) |
| Design Tokens | src/theme.js (shared colors, fonts, sizes) |
| Port | 1573 (dev) |

---

## File Map

```
PPT_Creation/
├── src/
│   ├── App.jsx                  Root: state, layout, handlers
│   ├── theme.js                 Design tokens (colors, fonts, sizes)
│   ├── index.css                Global reset + scrollbar styles
│   │
│   ├── components/
│   │   ├── AgentPanel.jsx       Left panel: task stream + design audit
│   │   ├── ChatInterface.jsx    Bottom of left panel: text input
│   │   ├── SlideCanvas.jsx      Right panel: interactive slide preview
│   │   ├── SlideRenderer.jsx    Hidden 1000×562px render farm (export)
│   │   └── SlideThumbnail.jsx   (unused — placeholder)
│   │
│   ├── services/
│   │   ├── aiAssistant.js       GPT-4.1 call + template prompt injection
│   │   ├── slideValidator.js    Post-creation quality scoring agent
│   │   └── templateParser.js   PPTX → JSZip → theme XML → brand palette
│   │
│   └── utils/
│       └── exportPpt.js         Native pptxgenjs exporter (fallback)
│
├── .env                         API keys (not committed)
├── vite.config.js               Env var injection + port 1573
├── package.json
└── ARCHITECTURE.md              ← this file
```
