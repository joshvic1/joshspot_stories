import { fillRounded, font, loadFonts, wrapText } from "./storyNoteExport.js";

const WIDTH = 1080;
const HEIGHT = 1350;
const CARD = { x: 48, y: 65, width: 973, height: 1178, radius: 29 };
const PHOTO_HEIGHT = 816;
const TITLE_WIDTH = 884;
const TITLE_TOP = CARD.y + PHOTO_HEIGHT + 36;
const TITLE_BOTTOM = CARD.y + CARD.height - 36;
const THREE_LINE_MIN_SIZE = 54;
const ROW_OFFSETS = [9, 390, 174, 660, 301, 820, 531, 122];
export const HEADLINE_LIMIT = 500;

function drawBackground(ctx) {
  ctx.fillStyle = "#6837a2";
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  ctx.font = font("Display", 106, 850);
  ctx.fillStyle = "#7446ab";
  const brand = "JOSHSPOT TV NEWS";
  const period = ctx.measureText(`${brand}   `).width;
  const ink = ctx.measureText(brand);
  for (let row = 0, y = 31; y < HEIGHT + 110; row++, y += 116) {
    const baseline = y + (ink.actualBoundingBoxAscent - ink.actualBoundingBoxDescent) / 2;
    for (let x = -ROW_OFFSETS[row % ROW_OFFSETS.length]; x < WIDTH; x += period) {
      ctx.fillText(brand, x, baseline);
    }
  }
  fillRounded(ctx, 64, 83, CARD.width, CARD.height, CARD.radius, "#482578");
  fillRounded(ctx, CARD.x, CARD.y, CARD.width, CARD.height, CARD.radius, "#faf8fc");
}

function drawPhoto(ctx, image) {
  const width = image.naturalWidth;
  const height = image.naturalHeight;
  const scale = Math.max(CARD.width / width, PHOTO_HEIGHT / height);
  const cropWidth = CARD.width / scale;
  const cropHeight = PHOTO_HEIGHT / scale;
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(CARD.x, CARD.y, CARD.width, PHOTO_HEIGHT, [CARD.radius, CARD.radius, 0, 0]);
  ctx.clip();
  ctx.drawImage(image, (width - cropWidth) / 2, (height - cropHeight) / 2,
    cropWidth, cropHeight, CARD.x, CARD.y, CARD.width, PHOTO_HEIGHT);

  ctx.textAlign = "center";
  ctx.font = font("Display", 28, 760);
  ctx.lineJoin = "round";
  const handle = "IG/X/Tik: @joshspot_tv";
  const x = CARD.x + 635;
  const y = CARD.y + 478;
  ctx.lineWidth = 3;
  ctx.strokeStyle = "rgba(34, 17, 48, 0.52)";
  ctx.strokeText(handle, x, y);
  ctx.fillStyle = "rgba(255, 255, 255, 0.70)";
  ctx.fillText(handle, x, y);
  ctx.restore();
}

function titleAtSize(ctx, text, size) {
  const titleFont = font("Display", size, 760);
  ctx.font = titleFont;
  const leading = Math.round(size * 1.10);
  const lines = Array.from(wrapText(ctx, text, TITLE_WIDTH), (line) => line.text);
  let top = Infinity;
  let bottom = -Infinity;
  for (let i = 0; i < lines.length; i++) {
    const ink = ctx.measureText(lines[i]);
    if (ink.actualBoundingBoxLeft > TITLE_WIDTH / 2 || ink.actualBoundingBoxRight > TITLE_WIDTH / 2) return null;
    top = Math.min(top, i * leading - ink.actualBoundingBoxAscent);
    bottom = Math.max(bottom, i * leading + ink.actualBoundingBoxDescent);
  }
  if (bottom - top > TITLE_BOTTOM - TITLE_TOP) return null;
  return { titleFont, lines, leading, baseline: (TITLE_TOP + TITLE_BOTTOM - top - bottom) / 2 };
}

function fitTitle(ctx, text) {
  let largest;
  for (let size = 88; size >= 16; size--) {
    const layout = titleAtSize(ctx, text, size);
    if (!layout) continue;
    largest ??= layout;
    // Prefer using the full line width over forcing a fourth line at a larger size.
    if (layout.lines.length <= 3) return layout;
    if (size <= THREE_LINE_MIN_SIZE) return largest;
  }
  if (largest) return largest;
  throw new Error("This headline is too long to fit. Try a shorter headline.");
}

export async function renderHeadlineCard(image, headline) {
  const text = headline.trim().replace(/\s+/g, " ");
  if (!image?.naturalWidth || !image.naturalHeight) throw new Error("Choose a valid photo.");
  if (!text || text.length > HEADLINE_LIMIT) throw new Error(`Enter a headline of up to ${HEADLINE_LIMIT} characters.`);
  await loadFonts();
  const canvas = document.createElement("canvas");
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const ctx = canvas.getContext("2d", { alpha: false });
  if (!ctx) throw new Error("Image rendering is unavailable in this browser.");
  ctx.imageSmoothingQuality = "high";
  ctx.textBaseline = "alphabetic";
  drawBackground(ctx);
  drawPhoto(ctx, image);
  ctx.textAlign = "center";
  const { titleFont, lines, leading, baseline } = fitTitle(ctx, text);
  ctx.font = titleFont;
  ctx.fillStyle = "#46361d";
  lines.forEach((line, row) => ctx.fillText(line, CARD.x + CARD.width / 2, baseline + row * leading));
  return canvas;
}

export async function downloadHeadlineCard(image, headline) {
  const canvas = await renderHeadlineCard(image, headline);
  const blob = await new Promise((resolve, reject) => {
    canvas.toBlob((value) => value ? resolve(value) : reject(new Error("Could not create the PNG.")), "image/png");
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  const slug = headline.toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 64).replace(/^-+|-+$/g, "");
  link.download = `joshspot-headline${slug ? `-${slug}` : ""}.png`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}
