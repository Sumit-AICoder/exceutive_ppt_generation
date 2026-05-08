/**
 * Slide Validator Agent - Post-creation aesthetics & quality checker.
 * Analyzes slide structure and provides actionable recommendations.
 */

const VALIDATOR_PROMPT = `
You are the Aura Quality Assurance Agent. You review presentation slides for aesthetics, layout quality, and content effectiveness.

Analyze the given slide JSON and evaluate it on these criteria:
1. LAYOUT BALANCE: Are elements well-distributed? Is there visual hierarchy?
2. CONTENT DENSITY: Too sparse or too crowded? Is the text concise?
3. IMAGE PLACEMENT: If images exist, are they properly sized and positioned?
4. COLOR & CONTRAST: Are colors readable and visually harmonious?
5. ELEMENT VARIETY: Does the slide use diverse element types for visual interest?
6. TYPOGRAPHY: Title and subtitle presence, appropriate text lengths?

OUTPUT FORMAT (STRICT JSON):
{
  "score": 85,
  "grade": "A" | "B" | "C" | "D",
  "checks": [
    { "category": "Layout Balance", "status": "pass" | "warn" | "fail", "detail": "Brief finding" },
    { "category": "Content Density", "status": "pass" | "warn" | "fail", "detail": "Brief finding" },
    { "category": "Image Quality", "status": "pass" | "warn" | "fail", "detail": "Brief finding" },
    { "category": "Color Harmony", "status": "pass" | "warn" | "fail", "detail": "Brief finding" },
    { "category": "Element Variety", "status": "pass" | "warn" | "fail", "detail": "Brief finding" },
    { "category": "Typography", "status": "pass" | "warn" | "fail", "detail": "Brief finding" }
  ],
  "recommendations": [
    {
      "label": "Short actionable title (e.g. 'Add a key takeaway card')",
      "description": "1-2 sentence explanation of what this would improve",
      "prompt": "The exact instruction the user should give to apply this improvement (e.g. 'Add a highlight card with a key takeaway at the bottom of this slide')"
    }
  ]
}

RULES:
- Score from 0-100. Grade: A (85+), B (70-84), C (50-69), D (<50).
- Always provide exactly 6 checks.
- Provide 2-4 actionable recommendations, ordered by impact.
- The "prompt" field should be a ready-to-use instruction the user can click to auto-apply.
- Be specific and constructive, not generic.
- If the slide only has a text-block, recommend adding richer elements.
- If there are no images, consider recommending one.
- Focus on what would make the BIGGEST visual impact.
`;

export const validateSlide = async (slide) => {
  const endpoint = typeof __AZURE_ENDPOINT__ !== 'undefined' ? __AZURE_ENDPOINT__ : '';
  const apiKey = typeof __AZURE_KEY__ !== 'undefined' ? __AZURE_KEY__ : '';
  const deployment = typeof __AZURE_DEPLOYMENT__ !== 'undefined' ? __AZURE_DEPLOYMENT__ : '';
  const apiVersion = typeof __AZURE_API_VERSION__ !== 'undefined' ? __AZURE_API_VERSION__ : '';

  if (!apiKey || apiKey.length < 10) return fallbackValidation(slide);

  const url = `${endpoint}/openai/deployments/${deployment}/chat/completions?api-version=${apiVersion}`;

  // Strip base64 image data to save tokens (just indicate image presence)
  const sanitizedSlide = {
    ...slide,
    elements: (slide.elements || []).map(el => {
      if (el.type === 'image' && el.content?.startsWith('data:')) {
        return { ...el, content: '[UPLOADED_IMAGE_BASE64]' };
      }
      if (el.type === 'image-text' && el.content?.image?.startsWith('data:')) {
        return { ...el, content: { ...el.content, image: '[UPLOADED_IMAGE_BASE64]' } };
      }
      return el;
    })
  };

  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'api-key': apiKey },
      body: JSON.stringify({
        messages: [
          { role: 'system', content: VALIDATOR_PROMPT },
          { role: 'user', content: `Validate this slide:\n${JSON.stringify(sanitizedSlide, null, 2)}` }
        ],
        temperature: 0.3,
        max_tokens: 1500,
      })
    });

    const data = await response.json();
    if (data.error) return fallbackValidation(slide);

    const content = data.choices[0].message.content.trim();
    const jsonString = content.replace(/^```json\s*/, '').replace(/\s*```$/, '').trim();
    return JSON.parse(jsonString);
  } catch (error) {
    console.error('Validator Error:', error);
    return fallbackValidation(slide);
  }
};

const fallbackValidation = (slide) => {
  const elements = slide.elements || [];
  const hasImage = elements.some(el => el.type === 'image' || el.type === 'image-text');
  const hasHighlight = elements.some(el => el.type === 'highlight-card');
  const hasSubtitle = !!slide.subtitle;
  const elementCount = elements.length;

  const recommendations = [];

  if (elementCount < 2) {
    recommendations.push({
      label: 'Add more visual elements',
      description: 'The slide feels sparse. Adding KPI cards or feature boxes would increase visual density.',
      prompt: 'Add 3 KPI metric cards and a highlight card to make this slide more visually rich'
    });
  }

  if (!hasHighlight) {
    recommendations.push({
      label: 'Add a key takeaway card',
      description: 'A highlight card at the bottom emphasizes the main message and gives the slide a professional finish.',
      prompt: 'Add a highlight card with a compelling key takeaway at the bottom of this slide'
    });
  }

  if (!hasImage) {
    recommendations.push({
      label: 'Include a visual image',
      description: 'Images make slides more engaging and break up text-heavy layouts.',
      prompt: 'Add a relevant image to this slide to make it more visually appealing'
    });
  }

  if (!hasSubtitle) {
    recommendations.push({
      label: 'Add a subtitle for context',
      description: 'A subtitle under the title provides context and improves readability.',
      prompt: 'Add a descriptive subtitle under the title of this slide'
    });
  }

  const score = Math.min(95, 40 + elementCount * 12 + (hasHighlight ? 10 : 0) + (hasSubtitle ? 8 : 0) + (hasImage ? 12 : 0));

  return {
    score,
    grade: score >= 85 ? 'A' : score >= 70 ? 'B' : score >= 50 ? 'C' : 'D',
    checks: [
      { category: 'Layout Balance', status: elementCount >= 2 ? 'pass' : 'warn', detail: elementCount >= 2 ? 'Good element distribution' : 'Slide could use more elements' },
      { category: 'Content Density', status: elementCount >= 2 && elementCount <= 5 ? 'pass' : 'warn', detail: elementCount <= 1 ? 'Too sparse' : elementCount > 5 ? 'Slightly dense' : 'Well balanced' },
      { category: 'Image Quality', status: hasImage ? 'pass' : 'warn', detail: hasImage ? 'Image present' : 'No images — consider adding one' },
      { category: 'Color Harmony', status: 'pass', detail: 'Using default color scheme' },
      { category: 'Element Variety', status: new Set(elements.map(e => e.type)).size >= 2 ? 'pass' : 'warn', detail: `${new Set(elements.map(e => e.type)).size} unique element types used` },
      { category: 'Typography', status: hasSubtitle ? 'pass' : 'warn', detail: hasSubtitle ? 'Title and subtitle present' : 'Missing subtitle' },
    ],
    recommendations: recommendations.slice(0, 3),
  };
};
