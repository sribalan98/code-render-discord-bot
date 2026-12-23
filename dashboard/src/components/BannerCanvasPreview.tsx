import React, { useEffect, useRef, useState } from 'react';
import type { WelcomeBannerConfig } from '../types';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from './ui/card';
import { Button } from './ui/button';
import { Badge } from './ui/badge';
import { Download, Server, Monitor, Sparkles } from 'lucide-react';

interface BannerCanvasPreviewProps {
  config: WelcomeBannerConfig;
  guildName: string;
  memberCount: number;
  sampleUser: {
    username: string;
    avatarUrl: string;
  };
  apiUrl: string;
  guildId: string;
}

export const BannerCanvasPreview: React.FC<BannerCanvasPreviewProps> = ({
  config,
  guildName,
  memberCount,
  sampleUser,
  apiUrl,
  guildId,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [serverPreviewUrl, setServerPreviewUrl] = useState<string | null>(null);
  const [loadingServerPreview, setLoadingServerPreview] = useState(false);
  const [activeView, setActiveView] = useState<'client' | 'server'>('client');

  // Real-time canvas rendering
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let isSubscribed = true;
    const width = 1024;
    const height = 450;

    const drawFallbackBg = () => {
      const gradient = ctx.createLinearGradient(0, 0, width, height);
      gradient.addColorStop(0, '#09090b');
      gradient.addColorStop(0.5, '#18181b');
      gradient.addColorStop(1, '#09090b');
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, width, height);

      // Subtle modern grid
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.04)';
      ctx.lineWidth = 1;
      const gridSize = 40;
      for (let x = 0; x < width; x += gridSize) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, height);
        ctx.stroke();
      }
      for (let y = 0; y < height; y += gridSize) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
        ctx.stroke();
      }
    };

    const traceShape = (shape: string, cx: number, cy: number, size: number) => {
      const r = size / 2;
      ctx.beginPath();
      if (shape === 'circle') {
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
      } else if (shape === 'square') {
        const radius = 16;
        const x = cx - r;
        const y = cy - r;
        if (typeof ctx.roundRect === 'function') {
          ctx.roundRect(x, y, size, size, radius);
        } else {
          ctx.rect(x, y, size, size);
        }
      } else if (shape === 'triangle') {
        const h = (Math.sqrt(3) / 2) * size;
        ctx.moveTo(cx, cy - (2 / 3) * h);
        ctx.lineTo(cx + r, cy + (1 / 3) * h);
        ctx.lineTo(cx - r, cy + (1 / 3) * h);
      } else if (shape === 'squircle') {
        for (let i = 0; i < 6; i++) {
          const angle = (Math.PI / 3) * i - Math.PI / 6;
          const hx = cx + r * Math.cos(angle);
          const hy = cy + r * Math.sin(angle);
          if (i === 0) ctx.moveTo(hx, hy);
          else ctx.lineTo(hx, hy);
        }
      }
      ctx.closePath();
    };

    const renderLayers = (bgImage?: HTMLImageElement, avatarImage?: HTMLImageElement) => {
      ctx.clearRect(0, 0, width, height);

      // 1. Background Image
      if (bgImage) {
        ctx.drawImage(bgImage, 0, 0, width, height);
      } else {
        drawFallbackBg();
      }

      // 2. Overlay
      const overlayAlpha = Math.max(0, Math.min(1, config.overlayOpacity ?? 0.65));
      ctx.fillStyle = `rgba(9, 9, 11, ${overlayAlpha})`;
      ctx.fillRect(0, 0, width, height);

      // Accent border line at top and bottom
      const accentGradient = ctx.createLinearGradient(0, 0, width, 0);
      accentGradient.addColorStop(0, 'rgba(99, 102, 241, 0)');
      accentGradient.addColorStop(0.5, config.borderColor || '#6366f1');
      accentGradient.addColorStop(1, 'rgba(16, 185, 129, 0)');
      ctx.fillStyle = accentGradient;
      ctx.fillRect(0, 0, width, 3);
      ctx.fillRect(0, height - 3, width, 3);

      // 3. Avatar Geometry
      const avatarSize = config.avatarSize || 130;
      const avatarShape = config.avatarShape || 'circle';

      let avatarCx = 512;
      let avatarCy = 145;
      let textAlign: CanvasTextAlign = 'center';
      let textBaseX = 512;
      let textBaseY = avatarCy + avatarSize / 2 + 45;

      if (config.avatarPosition === 'left') {
        avatarCx = 180;
        avatarCy = height / 2;
        textAlign = 'left';
        textBaseX = 300;
        textBaseY = height / 2 - 25;
      } else if (config.avatarPosition === 'custom') {
        avatarCx = config.avatarX ?? 512;
        avatarCy = config.avatarY ?? 145;
        textAlign = 'center';
        textBaseX = avatarCx;
        textBaseY = avatarCy + avatarSize / 2 + 45;
      }

      // 4. Render Clipped Avatar
      if (avatarImage) {
        ctx.save();
        traceShape(avatarShape, avatarCx, avatarCy, avatarSize);
        ctx.clip();
        ctx.drawImage(
          avatarImage,
          avatarCx - avatarSize / 2,
          avatarCy - avatarSize / 2,
          avatarSize,
          avatarSize
        );
        ctx.restore();
      } else {
        ctx.save();
        traceShape(avatarShape, avatarCx, avatarCy, avatarSize);
        ctx.fillStyle = '#6366f1';
        ctx.fill();
        ctx.restore();
      }

      // 5. Border & Glow
      const borderWidth = config.borderWidth ?? 4;
      if (borderWidth > 0) {
        ctx.save();
        traceShape(avatarShape, avatarCx, avatarCy, avatarSize);
        ctx.lineWidth = borderWidth;
        ctx.strokeStyle = config.borderColor || '#6366f1';
        ctx.shadowColor = config.borderColor || '#6366f1';
        ctx.shadowBlur = 18;
        ctx.stroke();
        ctx.restore();
      }

      // 6. Username & Tagline
      ctx.save();
      ctx.textAlign = textAlign;
      ctx.font = `bold ${config.usernameSize || 34}px sans-serif`;
      ctx.fillStyle = config.usernameColor || '#FFFFFF';
      ctx.shadowColor = 'rgba(0, 0, 0, 0.7)';
      ctx.shadowBlur = 8;
      ctx.fillText(sampleUser.username, textBaseX, textBaseY);

      ctx.font = '500 20px sans-serif';
      ctx.fillStyle = config.taglineColor || '#A1A1AA';
      ctx.shadowBlur = 4;
      const displayTagline = (config.tagline || 'Welcome to {server}!').replace(
        '{server}',
        guildName
      );
      ctx.fillText(displayTagline, textBaseX, textBaseY + 32);
      ctx.restore();

      // 7. Member Count Badge
      const memberPos = config.memberCountPosition || 'right';
      const memberText = (config.memberCountText || 'Member #{memberCount}').replace(
        '{memberCount}',
        memberCount.toString()
      );
      const memberColor = config.memberCountColor || '#10B981';

      ctx.save();
      ctx.font = 'bold 18px sans-serif';
      const badgeMetrics = ctx.measureText(memberText);
      const badgeWidth = badgeMetrics.width + 44;
      const badgeHeight = 44;
      const badgeRadius = 22;

      let badgeX = 0;
      let badgeY = 0;

      if (memberPos === 'right') {
        badgeX = width - badgeWidth - 45;
        badgeY = height / 2 - badgeHeight / 2;
      } else if (memberPos === 'center') {
        badgeX = width / 2 - badgeWidth / 2;
        badgeY = height - badgeHeight - 35;
      } else {
        badgeX = width - badgeWidth - 45;
        badgeY = height - badgeHeight - 35;
      }

      ctx.beginPath();
      if (typeof ctx.roundRect === 'function') {
        ctx.roundRect(badgeX, badgeY, badgeWidth, badgeHeight, badgeRadius);
      } else {
        ctx.rect(badgeX, badgeY, badgeWidth, badgeHeight);
      }
      ctx.fillStyle = 'rgba(18, 18, 23, 0.9)';
      ctx.fill();

      ctx.lineWidth = 1.5;
      ctx.strokeStyle = memberColor;
      ctx.shadowColor = memberColor;
      ctx.shadowBlur = 12;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(badgeX + 20, badgeY + badgeHeight / 2, 4.5, 0, Math.PI * 2);
      ctx.fillStyle = memberColor;
      ctx.fill();

      ctx.shadowBlur = 0;
      ctx.textAlign = 'left';
      ctx.fillStyle = '#FFFFFF';
      ctx.fillText(memberText, badgeX + 34, badgeY + badgeHeight / 2 + 6);
      ctx.restore();
    };

    const bgImg = new Image();
    bgImg.crossOrigin = 'anonymous';
    const avatarImg = new Image();
    avatarImg.crossOrigin = 'anonymous';

    let bgLoaded = false;
    let avatarLoaded = false;

    bgImg.onload = () => {
      bgLoaded = true;
      if (isSubscribed) renderLayers(bgLoaded ? bgImg : undefined, avatarLoaded ? avatarImg : undefined);
    };
    bgImg.onerror = () => {
      bgLoaded = false;
      if (isSubscribed) renderLayers(undefined, avatarLoaded ? avatarImg : undefined);
    };

    avatarImg.onload = () => {
      avatarLoaded = true;
      if (isSubscribed) renderLayers(bgLoaded ? bgImg : undefined, avatarLoaded ? avatarImg : undefined);
    };
    avatarImg.onerror = () => {
      avatarLoaded = false;
      if (isSubscribed) renderLayers(bgLoaded ? bgImg : undefined, undefined);
    };

    if (config.backgroundUrl) {
      bgImg.src = config.backgroundUrl;
    } else {
      drawFallbackBg();
    }

    if (sampleUser.avatarUrl) {
      avatarImg.src = sampleUser.avatarUrl;
    }

    renderLayers();

    return () => {
      isSubscribed = false;
    };
  }, [config, guildName, memberCount, sampleUser]);

  const handleFetchServerPreview = async () => {
    setLoadingServerPreview(true);
    try {
      const response = await fetch(`${apiUrl}/api/guilds/${guildId}/welcome/preview`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          banner: config,
          username: sampleUser.username,
          avatarUrl: sampleUser.avatarUrl,
          guildName,
          memberCount,
        }),
      });

      if (!response.ok) throw new Error('Failed to generate server preview');
      const blob = await response.blob();
      const objectUrl = URL.createObjectURL(blob);
      setServerPreviewUrl(objectUrl);
      setActiveView('server');
    } catch (err) {
      console.error(err);
      alert('Could not connect to bot backend API for server preview.');
    } finally {
      setLoadingServerPreview(false);
    }
  };

  const handleDownload = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const a = document.createElement('a');
    a.href = canvas.toDataURL('image/png');
    a.download = `welcome-card-${guildId}.png`;
    a.click();
  };

  return (
    <Card className="border-zinc-800/80 bg-zinc-950/60 overflow-hidden shadow-xl">
      <CardHeader className="p-4 px-6 border-b border-zinc-800/60 flex flex-row items-center justify-between space-y-0">
        <div>
          <CardTitle className="text-sm font-semibold flex items-center gap-2 text-zinc-100">
            <Sparkles className="w-4 h-4 text-indigo-400" /> Live Canvas Render Preview
          </CardTitle>
          <CardDescription className="text-xs text-zinc-400 mt-0.5">
            1024 × 450 resolution • Native @napi-rs/canvas parity
          </CardDescription>
        </div>

        <div className="flex items-center gap-1.5 bg-zinc-900/80 p-1 rounded-lg border border-zinc-800">
          <Button
            size="sm"
            variant={activeView === 'client' ? 'default' : 'ghost'}
            className="h-7 text-xs px-2.5"
            onClick={() => setActiveView('client')}
          >
            <Monitor className="w-3 h-3 mr-1" /> Client
          </Button>
          <Button
            size="sm"
            variant={activeView === 'server' ? 'default' : 'ghost'}
            className="h-7 text-xs px-2.5"
            onClick={handleFetchServerPreview}
            disabled={loadingServerPreview}
          >
            <Server className="w-3 h-3 mr-1" />
            {loadingServerPreview ? 'Rendering...' : 'Bot Node'}
          </Button>
          <Button
            size="icon"
            variant="ghost"
            className="h-7 w-7 text-zinc-400 hover:text-zinc-100"
            onClick={handleDownload}
            title="Download PNG"
          >
            <Download className="w-3.5 h-3.5" />
          </Button>
        </div>
      </CardHeader>

      <CardContent className="p-4 sm:p-6 bg-zinc-950/40">
        <div className="w-full aspect-[1024/450] rounded-xl overflow-hidden border border-zinc-800 shadow-2xl bg-zinc-950 relative">
          <canvas
            ref={canvasRef}
            width={1024}
            height={450}
            className={`w-full h-full ${activeView === 'client' ? 'block' : 'none'}`}
          />
          {activeView === 'server' && serverPreviewUrl && (
            <img
              src={serverPreviewUrl}
              alt="Server-rendered preview"
              className="w-full h-full object-contain"
            />
          )}
        </div>

        {activeView === 'server' && (
          <div className="mt-3 flex items-center gap-1.5 text-xs text-emerald-400 font-medium">
            <Badge variant="success" className="text-[10px] py-0">LIVE STREAM</Badge>
            <span>Verified from Node.js backend engine</span>
          </div>
        )}
      </CardContent>
    </Card>
  );
};
