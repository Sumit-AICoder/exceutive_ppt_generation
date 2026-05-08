import JSZip from 'jszip';

// All srgbClr and sysClr hex values anywhere in the XML
const allHexValues = (xml) => {
  const hits = [];
  const re = /(?:srgbClr val|lastClr)="([0-9a-fA-F]{6})"/gi;
  let m;
  while ((m = re.exec(xml)) !== null) hits.push(`#${m[1].toUpperCase()}`);
  return hits;
};

// Extract a specific named color slot from OOXML theme XML
const slotColor = (xml, tag) => {
  // Match <a:TAG ...> ... <a:srgbClr val="XXXXXX"/> or <a:sysClr ... lastClr="XXXXXX"/>
  const block = xml.match(new RegExp(`<a:${tag}[^>]*>([\\s\\S]{0,300}?)<\\/a:${tag}>`, 'i'));
  if (!block) return null;
  const inner = block[1];
  const rgb = inner.match(/srgbClr val="([0-9a-fA-F]{6})"/i);
  if (rgb) return `#${rgb[1].toUpperCase()}`;
  const sys = inner.match(/sysClr[^>]*lastClr="([0-9a-fA-F]{6})"/i);
  if (sys) return `#${sys[1].toUpperCase()}`;
  return null;
};

const extractFont = (xml, type) => {
  const block = xml.match(new RegExp(`<a:${type}Font[^>]*>([\\s\\S]{0,500}?)<\\/a:${type}Font>`, 'i'));
  if (!block) return null;
  const latin = block[1].match(/latin typeface="([^"+{}]+)"/i);
  return latin?.[1] || null;
};

// Is this hex essentially white or black (not a real brand color)?
const isNeutral = (hex) => {
  if (!hex) return true;
  const h = hex.replace('#', '').toUpperCase();
  if (h === 'FFFFFF' || h === '000000' || h === 'FFFFFE' || h === '010101') return true;
  const r = parseInt(h.slice(0, 2), 16);
  const g = parseInt(h.slice(2, 4), 16);
  const b = parseInt(h.slice(4, 6), 16);
  // Very light (near white) or very dark (near black)
  const lum = 0.299 * r + 0.587 * g + 0.114 * b;
  return lum > 240 || lum < 15;
};

export const parseTemplate = async (file) => {
  const zip = await JSZip.loadAsync(file);

  // ── Locate theme file ─────────────────────────────────────────────────────
  const themeFile =
    zip.file('ppt/theme/theme1.xml') ||
    Object.values(zip.files).find((f) => /ppt\/theme\/theme\d+\.xml$/.test(f.name));

  // ── Defaults (Aura native palette) ─────────────────────────────────────────
  const defaults = {
    dk1: '#0F172A', lt1: '#FFFFFF', dk2: '#1E293B', lt2: '#F1F5F9',
    accent1: '#6366F1', accent2: '#EC4899', accent3: '#F59E0B',
    accent4: '#10B981', accent5: '#3B82F6', accent6: '#8B5CF6',
  };
  let colors = { ...defaults };
  let fonts = { heading: 'Calibri', body: 'Calibri' };
  let parsed = false;

  if (themeFile) {
    const xml = await themeFile.async('text');
    parsed = true;

    // Extract each named slot
    for (const key of Object.keys(defaults)) {
      const c = slotColor(xml, key);
      if (c) colors[key] = c;
    }

    // If accent slots are all neutrals or failed, pull the most vivid colors from the whole XML
    const brandAccents = [colors.accent1, colors.accent2, colors.accent3, colors.accent4, colors.accent5, colors.accent6];
    const allNeutral = brandAccents.every(isNeutral);
    if (allNeutral) {
      const allHex = allHexValues(xml).filter((h) => !isNeutral(h));
      const unique = [...new Set(allHex)];
      for (let i = 0; i < Math.min(6, unique.length); i++) {
        const key = `accent${i + 1}`;
        colors[key] = unique[i];
      }
    }

    const hFont = extractFont(xml, 'major');
    const bFont = extractFont(xml, 'minor');
    if (hFont && !hFont.startsWith('+')) fonts.heading = hFont;
    if (bFont && !bFont.startsWith('+')) fonts.body = bFont;
  }

  // ── Also scan slideMaster for additional brand colors if theme was sparse ──
  if (parsed) {
    const masterFile =
      zip.file('ppt/slideMasters/slideMaster1.xml') ||
      Object.values(zip.files).find((f) => /slideMaster\d+\.xml$/.test(f.name));
    if (masterFile) {
      const mXml = await masterFile.async('text');
      const masterHex = allHexValues(mXml).filter((h) => !isNeutral(h));
      // Fill in any still-neutral accent slots from master colors
      const extras = [...new Set(masterHex)];
      let ei = 0;
      for (let i = 1; i <= 6; i++) {
        const key = `accent${i}`;
        if (isNeutral(colors[key]) && extras[ei]) {
          colors[key] = extras[ei++];
        }
      }
    }
  }

  // ── Company name ────────────────────────────────────────────────────────────
  let companyName = file.name.replace(/\.(pptx?|PPTX?)$/, '');
  const coreFile = zip.file('docProps/core.xml');
  if (coreFile) {
    const coreXml = await coreFile.async('text');
    const titleM = coreXml.match(/<dc:title>([^<]{1,80})<\/dc:title>/);
    if (titleM?.[1]?.trim()) companyName = titleM[1].trim();
  }

  const accentCycle = [
    colors.accent1, colors.accent2, colors.accent3,
    colors.accent4, colors.accent5, colors.accent6,
  ];

  const template = {
    name: companyName,
    colors,
    fonts,
    background: colors.lt1,
    textDark: colors.dk1,
    textMid: colors.dk2,
    primary: colors.accent1,
    accentCycle,
  };

  console.log(`Template parsed: "${companyName}"`, {
    background: template.background,
    textDark: template.textDark,
    accents: accentCycle,
    fonts,
  });

  return template;
};
