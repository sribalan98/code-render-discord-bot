import { createCanvas, loadImage, Image } from '@napi-rs/canvas';
import { WelcomeBannerConfig, DEFAULT_BANNER_CONFIG } from '../../config/guildConfig.js';

export interface CardRenderOptions {
  username: string;
  avatarUrl: string;
  guildName: string;
  memberCount: number;
  config?: Partial<WelcomeBannerConfig>;
}

/**
 * Draws an image fitted with 'cover' behavior inside target rectangle
 */
function drawImageCover(
  ctx: any,
  img: Image,
  x: number,
  y: number,
  w: number,
  h: number
): void {
  const imgRatio = img.width / img.height;
  const targetRatio = w / h;
  let sWidth = img.width;
  let sHeight = img.height;
  let sx = 0;
  let sy = 0;

  if (imgRatio > targetRatio) {
    sWidth = img.height * targetRatio;
    sx = (img.width - sWidth) / 2;
  } else {
    sHeight = img.width / targetRatio;
    sy = (img.height - sHeight) / 2;
  }

  ctx.drawImage(img, sx, sy, sWidth, sHeight, x, y, w, h);
}

/**
 * Generates an ultra-clean, studio-quality Koya-style welcome card
 */
export async function generateWelcomeCard(options: CardRenderOptions): Promise<Buffer> {
  const width = 1024;
  const height = 450;
  const canvas = createCanvas(width, height);
  const ctx = canvas.getContext('2d');
  const bannerConfig = { ...DEFAULT_BANNER_CONFIG, ...(options.config || {}) };

  // Smooth outer card shape
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(0, 0, width, height, 24);
  ctx.clip();

  // 1. Background (Custom image or ambient studio gradient)
  let bgLoaded = false;
  if (bannerConfig.backgroundUrl) {
    try {
      const bgImg = await loadImage(bannerConfig.backgroundUrl);
      drawImageCover(ctx, bgImg, 0, 0, width, height);
      bgLoaded = true;

      // Dark frosted glass overlay
      const opacity = bannerConfig.overlayOpacity ?? 0.68;
      ctx.fillStyle = `rgba(10, 15, 29, ${opacity})`;
      ctx.fillRect(0, 0, width, height);
    } catch {
      bgLoaded = false;
    }
  }

  if (!bgLoaded) {
    // Deep obsidian-navy studio gradient
    const bgGrad = ctx.createLinearGradient(0, 0, width, height);
    bgGrad.addColorStop(0, '#0a0f1d');
    bgGrad.addColorStop(0.5, '#161938');
    bgGrad.addColorStop(1, '#060913');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, width, height);

    // Ambient radial glow accents
    const orb1 = ctx.createRadialGradient(200, 120, 10, 200, 120, 320);
    orb1.addColorStop(0, 'rgba(88, 101, 242, 0.42)');
    orb1.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = orb1;
    ctx.fillRect(0, 0, width, height);

    const orb2 = ctx.createRadialGradient(840, 330, 10, 840, 330, 290);
    orb2.addColorStop(0, 'rgba(0, 255, 163, 0.32)');
    orb2.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = orb2;
    ctx.fillRect(0, 0, width, height);

    // Subtle modern grid
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.035)';
    ctx.lineWidth = 1;
    for (let x = 0; x < width; x += 36) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
      ctx.stroke();
    }
    for (let y = 0; y < height; y += 36) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();
    }
  }

  // 2. Koya-style Frosted Glass Center Plate
  const plateW = 880;
  const plateH = 370;
  const plateX = (width - plateW) / 2;
  const plateY = (height - plateH) / 2;

  ctx.save();
  ctx.beginPath();
  ctx.roundRect(plateX, plateY, plateW, plateH, 20);
  ctx.fillStyle = 'rgba(15, 23, 42, 0.62)';
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
  ctx.stroke();
  ctx.restore();

  // 3. Avatar Placement (Centered, Clean & Crisp)
  const cx = width / 2;
  const cy = plateY + 115;
  const avatarRadius = 74;

  // Outer Dual-Gradient Glowing Accent Ring
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, avatarRadius + 6, 0, Math.PI * 2);
  const ringGrad = ctx.createLinearGradient(
    cx - avatarRadius,
    cy - avatarRadius,
    cx + avatarRadius,
    cy + avatarRadius
  );
  ringGrad.addColorStop(0, '#5865F2');
  ringGrad.addColorStop(1, '#00FFA3');
  ctx.strokeStyle = ringGrad;
  ctx.lineWidth = 4;
  ctx.shadowColor = '#5865F2';
  ctx.shadowBlur = 18;
  ctx.stroke();
  ctx.restore();

  // White Inner Rim
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, avatarRadius + 1, 0, Math.PI * 2);
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();

  // Circular Avatar Clip
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, avatarRadius, 0, Math.PI * 2);
  ctx.clip();

  let avatarLoaded = false;
  if (options.avatarUrl) {
    try {
      const avatarImg = await loadImage(options.avatarUrl);
      ctx.drawImage(
        avatarImg,
        cx - avatarRadius,
        cy - avatarRadius,
        avatarRadius * 2,
        avatarRadius * 2
      );
      avatarLoaded = true;
    } catch {
      avatarLoaded = false;
    }
  }

  if (!avatarLoaded) {
    ctx.fillStyle = '#1e293b';
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 54px Segoe UI, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(options.username.charAt(0).toUpperCase(), cx, cy);
  }
  ctx.restore();

  // 4. Koya Typography & Layout Hierarchy
  // Sub-header: W E L C O M E
  ctx.save();
  ctx.font = '800 20px Segoe UI, sans-serif';
  ctx.fillStyle = '#38BDF8';
  ctx.textAlign = 'center';
  ctx.shadowColor = 'rgba(56, 189, 248, 0.6)';
  ctx.shadowBlur = 10;
  ctx.fillText('W E L C O M E', cx, cy + avatarRadius + 38);
  ctx.restore();

  // Username (Large, Bold, High-Contrast)
  ctx.save();
  ctx.font = 'bold 42px Segoe UI, sans-serif';
  ctx.fillStyle = '#FFFFFF';
  ctx.textAlign = 'center';
  ctx.shadowColor = 'rgba(0, 0, 0, 0.7)';
  ctx.shadowBlur = 12;
  ctx.fillText(options.username, cx, cy + avatarRadius + 82);
  ctx.restore();

  // Subtitle / Member count
  ctx.save();
  ctx.font = '500 19px Segoe UI, sans-serif';
  ctx.fillStyle = '#94A3B8';
  ctx.textAlign = 'center';
  ctx.fillText(
    `You are member #${options.memberCount} of ${options.guildName}`,
    cx,
    cy + avatarRadius + 114
  );
  ctx.restore();

  // Outer Border around entire canvas
  ctx.beginPath();
  ctx.roundRect(1, 1, width - 2, height - 2, 24);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.restore();

  return canvas.encode('png');
}
