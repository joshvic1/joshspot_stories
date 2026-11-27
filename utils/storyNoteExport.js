const WIDTH = 1080;
const HEIGHT = 1440;
const LEFT = 175;
const RIGHT = 899;
const TEXT_WIDTH = RIGHT - LEFT;
const FOOTER_RULE = 1166;
const BRAND = "JOSHSPOT TV STORY";
const PURPLE = "#6837a2";
const LONG_STORY_WORD_LIMIT = 250;
const STANDARD_BODY = { size: 87, leading: 98, baseline: 349 };
const COMPACT_BODY = { size: 50, leading: 56, baseline: 321 };
const ROW_OFFSETS = [4, 443, 183, 690, 324, 854, 552, 110];

const FONT_FILES = [
  ["Story Note Display", "story-note-display.woff2", "720 850"],
  ["Story Note Body", "story-note-body.woff2", "660"],
  ["Story Note Meta", "story-note-meta.woff2", "660 725"],
];

let fontPromise;

function loadFonts() {
  fontPromise ??= Promise.all(FONT_FILES.map(async ([family, file, weight]) => {
    const face = new FontFace(family, `url("/fonts/${file}") format("woff2")`, { weight });
    return face.load();
  })).then((faces) => {
    for (const face of faces) document.fonts.add(face);
  }).catch((error) => {
    fontPromise = undefined;
    throw error;
  });
  return fontPromise;
}

const font = (family, size, weight) => `${weight} ${size}px "Story Note ${family}", sans-serif`;

function wrapText(ctx, text, width) {
  const lines = [];
  const segmenter = typeof Intl.Segmenter === "function" ? new Intl.Segmenter() : null;
  for (const paragraph of text.trim().split(/\s*[\r\n]+\s*/)) {
    if (!paragraph) continue;
    if (lines.length) lines.push("");
    let line = "";
    for (const word of paragraph.split(/\s+/)) {
      const next = line ? `${line} ${word}` : word;
      if (ctx.measureText(next).width <= width) {
        line = next;
        continue;
      }
      if (line) lines.push(line);
      line = "";
      if (ctx.measureText(word).width <= width) {
        line = word;
        continue;
      }
      // Wrap long unbroken text without splitting a combined accent or emoji.
      const units = segmenter ? Array.from(segmenter.segment(word), ({ segment }) => segment) : Array.from(word);
      for (const unit of units) {
        if (line && ctx.measureText(line + unit).width > width) {
          lines.push(line);
          line = "";
        }
        line += unit;
      }
    }
    if (line) lines.push(line);
  }
  return lines;
}

function paginate(ctx, lines, firstBaseline, leading) {
  const pages = [];
  let page = [];
  for (const line of lines) {
    if (!line && !page.length) continue;
    const baseline = firstBaseline + leading * page.length;
    const descent = ctx.measureText(line).actualBoundingBoxDescent;
    if (page.length && baseline + descent > FOOTER_RULE - 15) {
      if (!page.at(-1)) page.pop();
      pages.push(page);
      page = [];
    }
    if (line || page.length) page.push(line);
  }
  if (page.length) pages.push(page);
  return pages;
}

function fillRounded(ctx, x, y, w, h, radius, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, radius);
  ctx.fill();
}

function drawBackground(ctx) {
  ctx.fillStyle = PURPLE;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  ctx.font = font("Display", 116, 850);
  const period = Math.round(ctx.measureText(`${BRAND}  `).width);
  const cap = ctx.measureText(BRAND);
  ctx.fillStyle = "#e1ccfa";
  ctx.globalAlpha = 0.1;
  for (let row = 0, y = 60; y < HEIGHT + 60; row++, y += 124) {
    const shift = ROW_OFFSETS[row % ROW_OFFSETS.length] % period;
    const baseline = y + (cap.actualBoundingBoxAscent - cap.actualBoundingBoxDescent) / 2;
    for (let x = -shift; x < WIDTH; x += period) ctx.fillText(BRAND, x, baseline);
  }
  ctx.globalAlpha = 1;
  fillRounded(ctx, 111, 150, 907, 1159, 54, "#47236f");
  fillRounded(ctx, 84, 124, 907, 1160, 54, "#faf8fc");
}

function drawBrand(ctx) {
  ctx.font = font("Meta", 25, 725);
  ctx.fillStyle = "#592e8d";
  for (let i = 0; i < BRAND.length; i++) {
    const letter = BRAND[i];
    const x = LEFT + ctx.measureText(BRAND.slice(0, i + 1)).width - ctx.measureText(letter).width + 2 * i;
    ctx.fillText(letter, x, 1205);
  }
}

export async function renderStoryNotes({ content = "", questionText }) {
  await loadFonts();

  const canvas = document.createElement("canvas");
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const ctx = canvas.getContext("2d", { alpha: false });
  ctx.textBaseline = "alphabetic";
  ctx.textAlign = "left";

  const header = questionText?.trim().replace(/\s+/g, " ") || "Anonymous story";
  const headerFont = font("Display", 29, 720);
  ctx.font = headerFont;
  let headerLines = wrapText(ctx, header, TEXT_WIDTH - 45);
  // The submission form caps questions at 240 characters; also handle longer legacy text.
  let headerStep = 36;
  let headerBaseline = 218;
  let bannerHeight = 62 + (headerLines.length - 1) * headerStep;
  let bannerFont = headerFont;
  if (bannerHeight > 350) {
    const size = Math.max(12, Math.floor(29 * 350 / bannerHeight));
    bannerFont = font("Display", size, 720);
    ctx.font = bannerFont;
    headerLines = wrapText(ctx, header, TEXT_WIDTH - 45);
    headerStep = Math.ceil(size * 1.24);
    headerBaseline = 196 + size - 7;
    bannerHeight = headerBaseline - 176 + (headerLines.length - 1) * headerStep + 20;
  }
  const isLongStory = content.trim().split(/\s+/, LONG_STORY_WORD_LIMIT + 1).length > LONG_STORY_WORD_LIMIT;
  const body = isLongStory ? COMPACT_BODY : STANDARD_BODY;
  const bodyBaseline = body.baseline + bannerHeight - 62;
  const bodyFont = font("Body", body.size, 660);
  ctx.font = bodyFont;
  const pages = paginate(ctx, wrapText(ctx, content, TEXT_WIDTH), bodyBaseline, body.leading);

  return {
    length: pages.length,
    draw(index) {
      drawBackground(ctx);
      fillRounded(ctx, LEFT, 176, TEXT_WIDTH, bannerHeight, 12, "#eee5f8");
      fillRounded(ctx, LEFT + 11, 189, 4, bannerHeight - 26, 2, PURPLE);
      ctx.font = bannerFont;
      ctx.fillStyle = "#462671";
      headerLines.forEach((line, row) => ctx.fillText(line, LEFT + 30, headerBaseline + headerStep * row));

      ctx.font = bodyFont;
      ctx.fillStyle = "#46361d";
      pages[index].forEach((line, row) => ctx.fillText(line, LEFT, bodyBaseline + body.leading * row));

      ctx.fillStyle = "#e4daeb";
      ctx.fillRect(LEFT, FOOTER_RULE, TEXT_WIDTH, 1);
      drawBrand(ctx);
      ctx.font = font("Meta", 26, 660);
      ctx.fillStyle = "#674e7c";
      ctx.textAlign = "right";
      ctx.fillText(`Part ${index + 1} of ${pages.length}`, RIGHT, 1205);
      ctx.textAlign = "left";
      return new Promise((resolve, reject) => {
        canvas.toBlob((blob) => blob ? resolve(blob) : reject(new Error("Could not encode PNG.")), "image/png");
      });
    },
  };
}
