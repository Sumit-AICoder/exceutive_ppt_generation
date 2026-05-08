import pptxgen from "pptxgenjs";
import { theme, pptxColor, firstSolidColor } from "../theme";

/**
 * Native PowerPoint export. Each element type renders to real
 * pptxgenjs primitives (shapes + text) so the resulting .pptx is
 * fully editable in PowerPoint, not an embedded image.
 *
 * Layout: 16:9 widescreen, 10" x 5.625", inch coordinates.
 */

const SLIDE_W = 10;
const SLIDE_H = 5.625;
const CONTENT = { x: 0.5, y: 1.5, w: 9, h: 3.5 };
const FONT = theme.fonts.sans;

// Pre-stripped (no '#') for pptxgenjs.
const C = {
  BG_DARK: pptxColor(theme.colors.bgDark),
  BG_CARD: pptxColor(theme.colors.bgCard),
  SURFACE: pptxColor(theme.colors.surface),
  SURFACE_MUTED: pptxColor(theme.colors.surfaceMuted),
  ACCENT: pptxColor(theme.colors.accent),
  ACCENT_SOFT: pptxColor(theme.colors.accentSoft),
  ACCENT_WARM: pptxColor(theme.colors.accentWarm),
  TITLE_DARK_BG: pptxColor(theme.colors.title),       // text on dark bg
  TITLE_LIGHT_BG: pptxColor(theme.colors.titleOnLight), // text on light bg
  BODY_DARK_BG: pptxColor(theme.colors.body),
  BODY_LIGHT_BG: pptxColor(theme.colors.bodyOnLight),
  MUTED: pptxColor(theme.colors.muted),
  MUTED_SOFT: pptxColor(theme.colors.mutedSoft),
  BORDER: pptxColor(theme.colors.border),
  SUCCESS: pptxColor(theme.colors.success),
  DANGER: pptxColor(theme.colors.danger),
  WHITE: "FFFFFF",
};

const ACCENT_CYCLE = theme.colors.accentCycle.map(pptxColor);

const ELEMENT_HEIGHT = {
  'text-block': 1.2,
  'bullet-list': 2.4,
  'kpi-grid': 1.6,
  'highlight-card': 1.0,
  'feature-cards': 2.2,
  'timeline': 1.7,
  'comparison': 2.6,
  'image': 2.8,
  'image-text': 2.6,
};

// ─── Helpers ──────────────────────────────────────────────────────────────

const isLightBg = (hexish) => {
  const h = (hexish || "").replace(/^#/, "");
  if (h.length < 6) return true;
  const r = parseInt(h.slice(0, 2), 16);
  const g = parseInt(h.slice(2, 4), 16);
  const b = parseInt(h.slice(4, 6), 16);
  return (0.299 * r + 0.587 * g + 0.114 * b) > 150;
};

const colorFor = (override, lightBg, lightDefault, darkDefault) => {
  if (override) return pptxColor(override);
  return lightBg ? lightDefault : darkDefault;
};

// ─── Element renderers ────────────────────────────────────────────────────

const renderTextBlock = (slide, el, box, ctx) => {
  const s = el.style || {};
  const color = pptxColor(s.color || ctx.contentColor);
  slide.addText(String(el.content || ""), {
    x: box.x, y: box.y, w: box.w, h: box.h,
    fontFace: s.fontFace || ctx.contentFont,
    fontSize: s.fontSize || ctx.contentSize,
    color, bold: !!s.bold, italic: !!s.italic,
    align: s.align || "left", valign: "top",
  });
};

const renderBulletList = (slide, el, box, ctx) => {
  const items = Array.isArray(el.content) ? el.content : [el.content];
  const textObjects = items.filter(Boolean).map((item) => ({
    text: String(item),
    options: {
      bullet: { code: "25CF" }, // filled circle
      fontSize: theme.size.h3,
      color: ctx.bodyColor,
      paraSpaceAfter: 8,
      indentLevel: 0,
    },
  }));
  if (!textObjects.length) return;
  slide.addText(textObjects, {
    x: box.x, y: box.y, w: box.w, h: box.h,
    fontFace: ctx.contentFont, valign: "top",
  });
};

const renderKpiGrid = (slide, el, box, ctx) => {
  const items = el.content || [];
  if (!items.length) return;
  const columns = Math.min(el.style?.columns || items.length || 3, items.length);
  const gap = 0.18;
  const cardW = (box.w - gap * (columns - 1)) / columns;
  const cardH = Math.min(box.h, 1.6);
  const yOffset = box.y + (box.h - cardH) / 2;

  items.forEach((kpi, idx) => {
    const col = idx % columns;
    const x = box.x + col * (cardW + gap);
    const accent = ACCENT_CYCLE[idx % ACCENT_CYCLE.length];

    // Card body — light tint of accent on light bg, deeper on dark bg.
    slide.addShape("roundRect", {
      x, y: yOffset, w: cardW, h: cardH,
      fill: { color: accent, transparency: ctx.lightBg ? 92 : 80 },
      line: { color: accent, width: 1, transparency: 70 },
      rectRadius: 0.12,
    });

    slide.addText((kpi.label || "").toUpperCase(), {
      x: x + 0.22, y: yOffset + 0.18, w: cardW - 0.44, h: 0.3,
      fontFace: ctx.contentFont, fontSize: theme.size.small, bold: true,
      color: ctx.mutedColor, charSpacing: 2, align: "left", valign: "top",
    });

    slide.addText(String(kpi.value || ""), {
      x: x + 0.22, y: yOffset + 0.5, w: cardW - 0.44, h: 0.7,
      fontFace: ctx.contentFont, fontSize: theme.size.h1, bold: true,
      color: accent, align: "left", valign: "top",
    });

    if (kpi.change) {
      const positive = String(kpi.change).startsWith("+");
      slide.addText(String(kpi.change), {
        x: x + 0.22, y: yOffset + cardH - 0.42, w: cardW - 0.44, h: 0.32,
        fontFace: ctx.contentFont, fontSize: theme.size.small, bold: true,
        color: positive ? C.SUCCESS : C.DANGER,
        align: "left", valign: "bottom",
      });
    }
  });
};

const renderHighlightCard = (slide, el, box, ctx) => {
  const s = el.style || {};
  const bg = s.backgroundColor ? pptxColor(firstSolidColor(s.backgroundColor)) : C.ACCENT;
  const label = s.label || "KEY INSIGHT";
  const cardH = Math.min(box.h, 1.4);
  const yOffset = box.y + (box.h - cardH) / 2;

  slide.addShape("roundRect", {
    x: box.x, y: yOffset, w: box.w, h: cardH,
    fill: { color: bg },
    line: { type: "none" },
    rectRadius: 0.16,
  });

  slide.addText(label, {
    x: box.x + 0.4, y: yOffset + 0.18, w: box.w - 0.8, h: 0.3,
    fontFace: ctx.contentFont, fontSize: theme.size.small, bold: true,
    color: C.WHITE, charSpacing: 3, align: "left", valign: "top",
    transparency: 30,
  });

  slide.addText(String(el.content || ""), {
    x: box.x + 0.4, y: yOffset + 0.5, w: box.w - 0.8, h: cardH - 0.6,
    fontFace: ctx.contentFont, fontSize: s.fontSize || theme.size.h3,
    bold: s.bold !== false,
    color: pptxColor(s.color || "#FFFFFF"),
    align: "left", valign: "top",
  });
};

const renderFeatureCards = (slide, el, box, ctx) => {
  const cards = el.content || [];
  if (!cards.length) return;
  const columns = Math.min(el.style?.columns || cards.length || 3, cards.length);
  const gap = 0.2;
  const cardW = (box.w - gap * (columns - 1)) / columns;
  const cardH = Math.min(box.h, 2.2);
  const yOffset = box.y + (box.h - cardH) / 2;

  cards.forEach((card, idx) => {
    const col = idx % columns;
    const x = box.x + col * (cardW + gap);
    const accent = ACCENT_CYCLE[idx % ACCENT_CYCLE.length];

    slide.addShape("roundRect", {
      x, y: yOffset, w: cardW, h: cardH,
      fill: { color: ctx.lightBg ? C.SURFACE : C.BG_CARD },
      line: { color: ctx.lightBg ? C.BORDER : accent, width: 1, transparency: ctx.lightBg ? 0 : 60 },
      rectRadius: 0.12,
    });

    // Accent icon tile (square)
    slide.addShape("roundRect", {
      x: x + 0.22, y: yOffset + 0.22, w: 0.5, h: 0.5,
      fill: { color: accent, transparency: 80 },
      line: { type: "none" },
      rectRadius: 0.08,
    });
    slide.addShape("ellipse", {
      x: x + 0.36, y: yOffset + 0.36, w: 0.22, h: 0.22,
      fill: { color: accent }, line: { type: "none" },
    });

    slide.addText(card.title || "", {
      x: x + 0.22, y: yOffset + 0.85, w: cardW - 0.44, h: 0.4,
      fontFace: ctx.contentFont, fontSize: theme.size.h3, bold: true,
      color: ctx.titleColor, align: "left", valign: "top",
    });

    slide.addText(card.description || "", {
      x: x + 0.22, y: yOffset + 1.3, w: cardW - 0.44, h: cardH - 1.4,
      fontFace: ctx.contentFont, fontSize: theme.size.body,
      color: ctx.bodyColor, align: "left", valign: "top",
    });
  });
};

const renderTimeline = (slide, el, box, ctx) => {
  const steps = el.content || [];
  if (!steps.length) return;
  const colW = box.w / steps.length;
  const circleD = 0.55;
  const circleY = box.y + 0.15;

  steps.forEach((step, idx) => {
    const cx = box.x + colW * idx + colW / 2;
    const accent = ACCENT_CYCLE[idx % ACCENT_CYCLE.length];

    if (idx < steps.length - 1) {
      slide.addShape("line", {
        x: cx + circleD / 2, y: circleY + circleD / 2,
        w: colW - circleD, h: 0,
        line: { color: ctx.lightBg ? C.BORDER : C.MUTED, width: 2 },
      });
    }

    slide.addShape("ellipse", {
      x: cx - circleD / 2, y: circleY, w: circleD, h: circleD,
      fill: { color: accent }, line: { type: "none" },
    });

    slide.addText(String(idx + 1), {
      x: cx - circleD / 2, y: circleY, w: circleD, h: circleD,
      fontFace: ctx.contentFont, fontSize: theme.size.body, bold: true,
      color: C.WHITE, align: "center", valign: "middle",
    });

    slide.addText(step.title || "", {
      x: box.x + colW * idx, y: circleY + circleD + 0.12,
      w: colW, h: 0.4,
      fontFace: ctx.contentFont, fontSize: theme.size.body, bold: true,
      color: ctx.titleColor, align: "center", valign: "top",
    });

    slide.addText(step.description || "", {
      x: box.x + colW * idx, y: circleY + circleD + 0.55,
      w: colW, h: box.h - circleD - 0.7,
      fontFace: ctx.contentFont, fontSize: theme.size.small,
      color: ctx.mutedColor, align: "center", valign: "top",
    });
  });
};

const renderComparison = (slide, el, box, ctx) => {
  const cols = el.content || [];
  if (!cols.length) return;
  const gap = 0.2;
  const colW = (box.w - gap * (cols.length - 1)) / cols.length;

  cols.forEach((col, idx) => {
    const x = box.x + idx * (colW + gap);
    const isAccent = idx === 1;
    const fill = isAccent ? C.ACCENT : (ctx.lightBg ? C.SURFACE_MUTED : C.BG_CARD);
    const titleColor = isAccent ? C.WHITE : ctx.titleColor;
    const bodyColor = isAccent ? C.WHITE : ctx.bodyColor;

    slide.addShape("roundRect", {
      x, y: box.y, w: colW, h: box.h,
      fill: { color: fill },
      line: isAccent ? { type: "none" } : { color: C.BORDER, width: 1 },
      rectRadius: 0.12,
    });

    slide.addText(col.title || "", {
      x: x + 0.28, y: box.y + 0.22, w: colW - 0.56, h: 0.4,
      fontFace: ctx.contentFont, fontSize: theme.size.h3, bold: true,
      color: titleColor, align: "left", valign: "top",
    });

    const points = (col.points || []).map((p) => ({
      text: String(p),
      options: {
        bullet: { code: "25CF" },
        fontSize: theme.size.body,
        color: bodyColor,
        paraSpaceAfter: 6,
      },
    }));
    if (points.length) {
      slide.addText(points, {
        x: x + 0.28, y: box.y + 0.75, w: colW - 0.56, h: box.h - 0.95,
        fontFace: ctx.contentFont, valign: "top",
      });
    }
  });
};

const renderImage = (slide, el, box) => {
  const data = el.content;
  if (!data || typeof data !== "string") return;
  const isData = data.startsWith("data:");
  const isHttp = /^https?:\/\//.test(data);
  if (!isData && !isHttp) return;

  const w = box.w * 0.9;
  const h = box.h * 0.95;
  const x = box.x + (box.w - w) / 2;
  const y = box.y + (box.h - h) / 2;

  slide.addImage({
    [isData ? "data" : "path"]: data,
    x, y, w, h,
    sizing: { type: "contain", w, h },
  });
};

const renderImageText = (slide, el, box, ctx) => {
  const data = el.content || {};
  if (!data.image && !data.text) return;
  const imgRight = el.style?.imagePosition === "right";
  const halfW = (box.w - 0.3) / 2;
  const imgX = imgRight ? box.x + halfW + 0.3 : box.x;
  const txtX = imgRight ? box.x : box.x + halfW + 0.3;

  if (data.image && typeof data.image === "string") {
    const isData = data.image.startsWith("data:");
    const isHttp = /^https?:\/\//.test(data.image);
    if (isData || isHttp) {
      slide.addImage({
        [isData ? "data" : "path"]: data.image,
        x: imgX, y: box.y, w: halfW, h: box.h,
        sizing: { type: "contain", w: halfW, h: box.h },
      });
    }
  }

  if (data.text) {
    slide.addText(String(data.text), {
      x: txtX, y: box.y, w: halfW, h: box.h,
      fontFace: ctx.contentFont, fontSize: theme.size.h3,
      color: ctx.bodyColor, align: "left", valign: "middle",
    });
  }
};

const RENDERERS = {
  'text-block': renderTextBlock,
  'bullet-list': renderBulletList,
  'kpi-grid': renderKpiGrid,
  'highlight-card': renderHighlightCard,
  'feature-cards': renderFeatureCards,
  'timeline': renderTimeline,
  'comparison': renderComparison,
  'image': renderImage,
  'image-text': renderImageText,
};

// ─── Slide composition ────────────────────────────────────────────────────

const allocateBoxes = (elements) => {
  if (!elements.length) return [];
  const heights = elements.map((el) => ELEMENT_HEIGHT[el.type] || 1.2);
  const total = heights.reduce((a, b) => a + b, 0);
  const gap = 0.2;
  const available = CONTENT.h - gap * Math.max(0, elements.length - 1);
  // If the natural total exceeds available, scale down. Otherwise keep
  // natural heights and center the stack vertically.
  const scale = total > available ? available / total : 1;
  const usedH = total * scale + gap * Math.max(0, elements.length - 1);
  const boxes = [];
  let cursor = CONTENT.y + (CONTENT.h - usedH) / 2;
  heights.forEach((h) => {
    const boxH = h * scale;
    boxes.push({ x: CONTENT.x, y: cursor, w: CONTENT.w, h: boxH });
    cursor += boxH + gap;
  });
  return boxes;
};

const renderTopAccentBar = (slide) => {
  // Three-stripe gradient simulation matching the canvas's
  // linear-gradient(to right, indigo → purple → pink) hairline.
  const segW = SLIDE_W / 3;
  slide.addShape("rect", {
    x: 0, y: 0, w: segW, h: 0.06,
    fill: { color: C.ACCENT }, line: { type: "none" },
  });
  slide.addShape("rect", {
    x: segW, y: 0, w: segW, h: 0.06,
    fill: { color: C.ACCENT_SOFT }, line: { type: "none" },
  });
  slide.addShape("rect", {
    x: segW * 2, y: 0, w: segW, h: 0.06,
    fill: { color: C.ACCENT_WARM }, line: { type: "none" },
  });
};

const renderFooter = (slide, index, ctx) => {
  slide.addText("AURA STUDIO PRO", {
    x: 0.5, y: SLIDE_H - 0.4, w: 3, h: 0.3,
    fontFace: ctx.contentFont, fontSize: theme.size.micro, bold: true,
    color: ctx.lightBg ? C.MUTED_SOFT : C.MUTED,
    charSpacing: 3, align: "left", valign: "middle",
  });
  slide.addText(String(index + 1), {
    x: SLIDE_W - 0.8, y: SLIDE_H - 0.4, w: 0.3, h: 0.3,
    fontFace: ctx.contentFont, fontSize: theme.size.small, bold: true,
    color: ctx.lightBg ? C.MUTED_SOFT : C.MUTED,
    align: "right", valign: "middle",
  });
};

const buildContext = (slideData) => {
  const bg = firstSolidColor(slideData.background, theme.colors.surface);
  const lightBg = isLightBg(bg);
  return {
    bg,
    lightBg,
    titleColor: colorFor(slideData.titleColor, lightBg, C.TITLE_LIGHT_BG, C.TITLE_DARK_BG),
    subtitleColor: pptxColor(slideData.subtitleColor || theme.colors.accent),
    bodyColor: colorFor(slideData.contentColor, lightBg, C.BODY_LIGHT_BG, C.BODY_DARK_BG),
    mutedColor: lightBg ? C.MUTED : C.MUTED_SOFT,
    contentFont: slideData.contentFont || FONT,
    contentSize: slideData.contentSize || theme.size.body,
    titleFont: slideData.titleFont || FONT,
    titleSize: slideData.titleSize,
    titleBold: slideData.titleBold !== false,
    subtitleFont: slideData.subtitleFont || FONT,
    subtitleSize: slideData.subtitleSize || theme.size.h3,
  };
};

const renderTitleSlide = (slide, slideData) => {
  const ctx = buildContext(slideData);
  slide.background = { color: pptxColor(ctx.bg) };

  renderTopAccentBar(slide);

  slide.addText(slideData.title || "Presentation Title", {
    x: 0.5, y: 1.6, w: SLIDE_W - 1, h: 1.4,
    fontFace: ctx.titleFont, fontSize: ctx.titleSize || 48, bold: ctx.titleBold,
    color: ctx.titleColor, align: "center", valign: "middle",
    paraSpaceAfter: 0,
  });

  const subtitle = slideData.subtitle || slideData.content || "";
  if (subtitle) {
    slide.addText(subtitle, {
      x: 1, y: 3.05, w: SLIDE_W - 2, h: 0.6,
      fontFace: ctx.subtitleFont, fontSize: ctx.subtitleSize + 4,
      color: ctx.subtitleColor, align: "center", valign: "top",
    });
  }

  // Decorative center accent bar
  slide.addShape("rect", {
    x: SLIDE_W / 2 - 0.6, y: 3.85, w: 1.2, h: 0.08,
    fill: { color: C.ACCENT }, line: { type: "none" },
  });
};

const renderContentSlide = (slide, slideData, index) => {
  const ctx = buildContext(slideData);
  slide.background = { color: pptxColor(ctx.bg) };

  renderTopAccentBar(slide);

  slide.addText(slideData.title || "", {
    x: 0.5, y: 0.35, w: SLIDE_W - 1, h: 0.7,
    fontFace: ctx.titleFont,
    fontSize: ctx.titleSize || theme.size.h1,
    bold: ctx.titleBold,
    color: ctx.titleColor, align: "left", valign: "top",
    lineSpacingMultiple: 1.1,
  });

  if (slideData.subtitle) {
    slide.addText(slideData.subtitle, {
      x: 0.5, y: 1.0, w: SLIDE_W - 1, h: 0.35,
      fontFace: ctx.subtitleFont, fontSize: ctx.subtitleSize, bold: true,
      color: ctx.subtitleColor, align: "left", valign: "top",
    });
  }

  const elements = slideData.elements && slideData.elements.length
    ? slideData.elements
    : (slideData.content
        ? [{ type: "text-block", content: slideData.content }]
        : []);

  const boxes = allocateBoxes(elements);
  elements.forEach((el, i) => {
    const renderer = RENDERERS[el.type];
    if (renderer && boxes[i]) {
      try {
        renderer(slide, el, boxes[i], ctx);
      } catch (err) {
        console.warn(`exportPpt: failed to render ${el.type}`, err);
      }
    }
  });

  renderFooter(slide, index, ctx);
};

export const exportToPptx = (slides, filename = "AuraStudio_Presentation") => {
  const pptx = new pptxgen();
  pptx.layout = "LAYOUT_16x9";

  slides.forEach((slideData, index) => {
    const slide = pptx.addSlide();
    if (index === 0) {
      renderTitleSlide(slide, slideData);
    } else {
      renderContentSlide(slide, slideData, index);
    }
    if (slideData.speakerNotes) {
      slide.addNotes(slideData.speakerNotes);
    }
  });

  pptx.writeFile({ fileName: `${filename}.pptx` });
};

// ─── Image-based fallback (kept for future "export as image" option) ─────

export const exportToPptxPixelPerfect = async (
  slides,
  setActiveSlideIndex,
  filename = "AuraStudio_Presentation",
  onProgress = null
) => {
  const html2canvas = (await import("html2canvas")).default;
  const pptx = new pptxgen();
  pptx.layout = "LAYOUT_16x9";

  const capturedImages = [];

  for (let i = 0; i < slides.length; i++) {
    setActiveSlideIndex(i);
    if (onProgress) onProgress(i + 1, slides.length);
    await new Promise((resolve) => setTimeout(resolve, 800));

    const target = document.getElementById("slide-capture-target");
    if (!target) {
      capturedImages.push(null);
      continue;
    }

    try {
      const canvas = await html2canvas(target, {
        scale: 2, useCORS: true, allowTaint: true,
        backgroundColor: theme.colors.bgDark,
        logging: false,
      });
      capturedImages.push(canvas.toDataURL("image/png"));
    } catch {
      capturedImages.push(null);
    }
  }

  capturedImages.forEach((imgData, idx) => {
    const slideObj = pptx.addSlide();
    if (imgData) {
      slideObj.addImage({ data: imgData, x: 0, y: 0, w: SLIDE_W, h: SLIDE_H });
    }
    if (slides[idx].speakerNotes) {
      slideObj.addNotes(slides[idx].speakerNotes);
    }
  });

  await pptx.writeFile({ fileName: `${filename}.pptx` });
};
