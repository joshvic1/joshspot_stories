const WIDTH = 1080;
const HEIGHT = 1440;
const TEXT_X = 173;
const RIGHT = 898;
const TEXT_WIDTH = RIGHT - TEXT_X;
const BODY_BOTTOM = 1140;
const PURPLE = "#6935a5";
const INK = "#251b30";
const WORDS_PER_IMAGE = 65;

function wrapText(ctx, text, width) {
  const lines = [];
  for (const paragraph of text.split(/\n+/)) {
    let line = "";
    for (const word of paragraph.trim().split(/\s+/).filter(Boolean)) {
      const next = line ? `${line} ${word}` : word;
      if (ctx.measureText(next).width <= width) {
        line = next;
        continue;
      }
      if (line) lines.push(line);
      line = "";
      // Split unusually long words without splitting emoji or accent clusters.
      for (const { segment } of new Intl.Segmenter().segment(word)) {
        if (line && ctx.measureText(line + segment).width > width) {
          lines.push(line);
          line = "";
        }
        line += segment;
      }
    }
    lines.push(line);
    lines.push("");
  }
  return lines.slice(0, -1);
}

function storyChunks(text) {
  const words = [...text.matchAll(/\S+/g)];
  const chunks = [];
  for (let i = 0; i < words.length; i += WORDS_PER_IMAGE) {
    chunks.push(text.slice(words[i].index, words[i + WORDS_PER_IMAGE]?.index).trim());
  }
  return chunks;
}

function fillRounded(ctx, x, y, w, h, radius, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, radius);
  ctx.fill();
}

export async function renderStoryNotes({ content, questionText }) {
  const canvas = document.createElement("canvas");
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const ctx = canvas.getContext("2d");
  let family = getComputedStyle(document.body).getPropertyValue("--font-geist-sans").trim() || "Arial, sans-serif";
  const font = (weight, size) => `${weight} ${size}px ${family}`;
  try {
    await document.fonts.load(font(760, 90), `${questionText || ""} ${content}`);
  } catch {
    family = "Arial, sans-serif";
  }
  ctx.textBaseline = "top";

  const header = questionText?.trim().replace(/\s+/g, " ") || "Daily";
  let headerSize = questionText ? 38 : 30;
  let headerLines;
  do {
    ctx.font = font(700, headerSize);
    headerLines = wrapText(ctx, header, 550);
    if (headerLines.length * headerSize * 1.18 <= 225) break;
    headerSize -= 2;
  } while (headerSize >= 20);
  const headerLeading = Math.ceil(headerSize * 1.18);
  const ruleY = 180 + headerLines.length * headerLeading + 19;
  const bodyY = ruleY + 74;
  const pages = [];

  for (const chunk of storyChunks(content)) {
    for (const size of [96, 88, 80, 74, 68]) {
      const leading = Math.ceil(size * 1.13);
      const capacity = Math.floor((BODY_BOTTOM - bodyY) / leading);
      ctx.font = font(760, size);
      const lines = wrapText(ctx, chunk, TEXT_WIDTH);
      if (lines.length > capacity && size !== 68) continue;
      for (let i = 0; i < lines.length; i += capacity) {
        pages.push({ lines: lines.slice(i, i + capacity), size, leading });
      }
      break;
    }
  }

  return {
    length: pages.length,
    draw(index) {
      const { lines, size, leading } = pages[index];
      ctx.fillStyle = PURPLE;
      ctx.fillRect(0, 0, WIDTH, HEIGHT);
      fillRounded(ctx, 112, 149, 906, 1160, 54, "#492474");
      fillRounded(ctx, 84, 124, 906, 1160, 54, "#faf8fc");

      ctx.fillStyle = PURPLE;
      ctx.font = font(700, headerSize);
      headerLines.forEach((line, row) => ctx.fillText(line, TEXT_X, 180 + row * headerLeading));
      ctx.font = font(700, 30);
      ctx.textAlign = "right";
      ctx.fillText(pages.length > 1 ? `Part ${index + 1}/${pages.length}` : "Notes", RIGHT, 180);
      ctx.textAlign = "left";
      ctx.fillRect(TEXT_X, ruleY, TEXT_WIDTH, 3);

      ctx.fillStyle = INK;
      ctx.font = font(760, size);
      lines.forEach((line, row) => ctx.fillText(line, TEXT_X, bodyY + row * leading));

      fillRounded(ctx, TEXT_X, 1170, 52, 52, 12, PURPLE);
      ctx.font = font(800, 34);
      ctx.fillStyle = "#ffffff";
      ctx.textAlign = "center";
      ctx.fillText("J", TEXT_X + 26, 1176);
      ctx.textAlign = "left";
      ctx.fillStyle = PURPLE;
      ctx.font = font(700, 24);
      ctx.fillText("JOSHSPOT TV", TEXT_X + 69, 1184);
      return new Promise((resolve, reject) => {
        canvas.toBlob((blob) => blob ? resolve(blob) : reject(new Error("Could not encode PNG.")), "image/png");
      });
    },
  };
}
