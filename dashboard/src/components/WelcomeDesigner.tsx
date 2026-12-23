import React, { useState } from 'react';
import type { WelcomeConfig, WelcomeBannerConfig, GuildChannel } from '../types';
import { BannerCanvasPreview } from './BannerCanvasPreview';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from './ui/card';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Switch } from './ui/switch';
import {
  Sparkles,
  Send,
  Save,
  CheckCircle2,
  AlertCircle,
  Circle,
  Square,
  Triangle,
  Hexagon,
  Image as ImageIcon,
  Layout,
  MessageSquare,
} from 'lucide-react';

interface WelcomeDesignerProps {
  guildId: string;
  guildName: string;
  memberCount: number;
  channels: GuildChannel[];
  welcomeConfig: WelcomeConfig;
  apiUrl: string;
  onSave: (updated: WelcomeConfig) => Promise<void>;
}

const PRESET_BACKGROUNDS = [
  {
    name: 'Cyber Grid',
    url: 'https://images.unsplash.com/photo-1550745165-9bc0b252726f?q=80&w=1200&auto=format&fit=crop',
  },
  {
    name: 'Deep Space',
    url: 'https://images.unsplash.com/photo-1506703719100-a0f3a48c0f86?q=80&w=1200&auto=format&fit=crop',
  },
  {
    name: 'Dark Wave',
    url: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?q=80&w=1200&auto=format&fit=crop',
  },
  {
    name: 'Neon Matrix',
    url: 'https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?q=80&w=1200&auto=format&fit=crop',
  },
];

export const WelcomeDesigner: React.FC<WelcomeDesignerProps> = ({
  guildId,
  guildName,
  memberCount,
  channels,
  welcomeConfig,
  apiUrl,
  onSave,
}) => {
  const [config, setConfig] = useState<WelcomeConfig>(welcomeConfig);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{ text: string; type: 'success' | 'error' } | null>(
    null
  );

  const banner = config.banner || {
    enabled: true,
    backgroundUrl: PRESET_BACKGROUNDS[0].url,
    overlayOpacity: 0.65,
    avatarShape: 'circle',
    avatarPosition: 'center',
    avatarX: 512,
    avatarY: 145,
    avatarSize: 130,
    borderColor: '#6366f1',
    borderWidth: 4,
    usernameColor: '#FFFFFF',
    usernameSize: 34,
    memberCountPosition: 'right',
    memberCountText: 'Member #{memberCount}',
    memberCountColor: '#10B981',
    tagline: 'Welcome to the server!',
    taglineColor: '#A1A1AA',
  };

  const updateBanner = (partial: Partial<WelcomeBannerConfig>) => {
    setConfig((prev) => ({
      ...prev,
      banner: {
        ...(prev.banner || banner),
        ...partial,
      },
    }));
  };

  const handleSave = async () => {
    setSaving(true);
    setStatusMsg(null);
    try {
      await onSave(config);
      setStatusMsg({ text: 'Welcome settings successfully saved!', type: 'success' });
      setTimeout(() => setStatusMsg(null), 4000);
    } catch (err: any) {
      setStatusMsg({ text: err.message || 'Failed to save configuration', type: 'error' });
    } finally {
      setSaving(false);
    }
  };

  const handleSendTest = async () => {
    setTesting(true);
    setStatusMsg(null);
    try {
      const res = await fetch(`${apiUrl}/api/guilds/${guildId}/welcome/test`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ channelId: config.channelId }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to dispatch test');
      setStatusMsg({ text: data.message || 'Test broadcast posted to Discord!', type: 'success' });
      setTimeout(() => setStatusMsg(null), 5000);
    } catch (err: any) {
      setStatusMsg({ text: err.message || 'Failed to dispatch test', type: 'error' });
    } finally {
      setTesting(false);
    }
  };

  const textChannels = channels.filter((c) => c.isText);

  return (
    <div className="space-y-6">
      {/* Live Canvas Preview */}
      <BannerCanvasPreview
        config={banner}
        guildName={guildName}
        memberCount={memberCount}
        sampleUser={{
          username: 'sriyogod#0001',
          avatarUrl: 'https://cdn.discordapp.com/embed/avatars/0.png',
        }}
        apiUrl={apiUrl}
        guildId={guildId}
      />

      {/* Status banner */}
      {statusMsg && (
        <div
          className={`p-3.5 rounded-lg border text-sm flex items-center gap-2.5 font-medium transition-all ${
            statusMsg.type === 'success'
              ? 'bg-emerald-950/40 border-emerald-800/80 text-emerald-400'
              : 'bg-red-950/40 border-red-800/80 text-red-400'
          }`}
        >
          {statusMsg.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 shrink-0" />
          )}
          <span>{statusMsg.text}</span>
        </div>
      )}

      {/* Settings Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Card 1: Avatar Geometry & Shape */}
        <Card>
          <CardHeader className="pb-4">
            <CardTitle className="text-sm flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-indigo-400" /> Avatar Shape & Dimensions
            </CardTitle>
            <CardDescription className="text-xs">
              Choose geometric clipping masks and positioning for the member profile.
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-4 text-sm">
            {/* Shape selection buttons */}
            <div>
              <label className="text-xs font-medium text-zinc-400 block mb-2">Avatar Mask Shape</label>
              <div className="grid grid-cols-4 gap-2">
                {[
                  { id: 'circle', label: 'Circle', icon: Circle },
                  { id: 'square', label: 'Square', icon: Square },
                  { id: 'triangle', label: 'Triangle', icon: Triangle },
                  { id: 'squircle', label: 'Squircle', icon: Hexagon },
                ].map(({ id, label, icon: Icon }) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => updateBanner({ avatarShape: id as any })}
                    className={`flex flex-col items-center justify-center gap-1.5 py-2.5 px-2 rounded-lg border text-xs font-medium transition-all cursor-pointer ${
                      banner.avatarShape === id
                        ? 'border-indigo-500 bg-indigo-500/15 text-indigo-300 font-semibold shadow-sm'
                        : 'border-zinc-800 bg-zinc-950/60 text-zinc-400 hover:border-zinc-700 hover:text-zinc-200'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    <span>{label}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Position selector */}
            <div>
              <label className="text-xs font-medium text-zinc-400 block mb-2">Alignment Preset</label>
              <div className="grid grid-cols-3 gap-2">
                {['center', 'left', 'custom'].map((pos) => (
                  <button
                    key={pos}
                    type="button"
                    onClick={() => updateBanner({ avatarPosition: pos as any })}
                    className={`py-2 px-3 rounded-lg border text-xs font-medium capitalize transition-all cursor-pointer ${
                      banner.avatarPosition === pos
                        ? 'border-indigo-500 bg-indigo-500/15 text-indigo-300 font-semibold'
                        : 'border-zinc-800 bg-zinc-950/60 text-zinc-400 hover:border-zinc-700 hover:text-zinc-200'
                    }`}
                  >
                    {pos}
                  </button>
                ))}
              </div>
            </div>

            {/* Custom Coordinate Sliders */}
            {banner.avatarPosition === 'custom' && (
              <div className="grid grid-cols-2 gap-3 p-3 rounded-lg bg-zinc-950/60 border border-zinc-800">
                <div>
                  <div className="flex justify-between text-xs text-zinc-400 mb-1">
                    <span>X Position</span>
                    <span className="font-mono text-zinc-300">{banner.avatarX}px</span>
                  </div>
                  <input
                    type="range"
                    min="100"
                    max="924"
                    value={banner.avatarX ?? 512}
                    onChange={(e) => updateBanner({ avatarX: Number(e.target.value) })}
                    className="w-full"
                  />
                </div>
                <div>
                  <div className="flex justify-between text-xs text-zinc-400 mb-1">
                    <span>Y Position</span>
                    <span className="font-mono text-zinc-300">{banner.avatarY}px</span>
                  </div>
                  <input
                    type="range"
                    min="80"
                    max="320"
                    value={banner.avatarY ?? 145}
                    onChange={(e) => updateBanner({ avatarY: Number(e.target.value) })}
                    className="w-full"
                  />
                </div>
              </div>
            )}

            {/* Avatar Size & Border Width */}
            <div className="grid grid-cols-2 gap-3 pt-1">
              <div>
                <div className="flex justify-between text-xs text-zinc-400 mb-1">
                  <span>Size</span>
                  <span className="font-mono text-zinc-300">{banner.avatarSize}px</span>
                </div>
                <input
                  type="range"
                  min="80"
                  max="180"
                  value={banner.avatarSize}
                  onChange={(e) => updateBanner({ avatarSize: Number(e.target.value) })}
                  className="w-full"
                />
              </div>
              <div>
                <div className="flex justify-between text-xs text-zinc-400 mb-1">
                  <span>Border Width</span>
                  <span className="font-mono text-zinc-300">{banner.borderWidth}px</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="10"
                  value={banner.borderWidth}
                  onChange={(e) => updateBanner({ borderWidth: Number(e.target.value) })}
                  className="w-full"
                />
              </div>
            </div>

            {/* Border Color */}
            <div className="pt-1">
              <label className="text-xs font-medium text-zinc-400 block mb-1.5">Avatar Accent Color</label>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={banner.borderColor}
                  onChange={(e) => updateBanner({ borderColor: e.target.value })}
                  className="w-9 h-9 shrink-0"
                />
                <Input
                  value={banner.borderColor}
                  onChange={(e) => updateBanner({ borderColor: e.target.value })}
                  className="font-mono uppercase text-xs"
                />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Card 2: Background Image & Tint */}
        <Card>
          <CardHeader className="pb-4">
            <CardTitle className="text-sm flex items-center gap-2">
              <ImageIcon className="w-4 h-4 text-purple-400" /> Background Artwork & Filter
            </CardTitle>
            <CardDescription className="text-xs">
              Select presets or provide a high-resolution custom background URL.
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-4 text-sm">
            <div>
              <label className="text-xs font-medium text-zinc-400 block mb-2">Preset Artwork</label>
              <div className="grid grid-cols-2 gap-2">
                {PRESET_BACKGROUNDS.map((bg) => (
                  <button
                    key={bg.name}
                    type="button"
                    onClick={() => updateBanner({ backgroundUrl: bg.url })}
                    className={`py-2 px-3 rounded-lg border text-xs text-left font-medium transition-all cursor-pointer ${
                      banner.backgroundUrl === bg.url
                        ? 'border-indigo-500 bg-indigo-500/15 text-indigo-300 font-semibold'
                        : 'border-zinc-800 bg-zinc-950/60 text-zinc-400 hover:border-zinc-700 hover:text-zinc-200'
                    }`}
                  >
                    {bg.name}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="text-xs font-medium text-zinc-400 block mb-1.5">Custom Image URL</label>
              <Input
                type="url"
                placeholder="https://..."
                value={banner.backgroundUrl}
                onChange={(e) => updateBanner({ backgroundUrl: e.target.value })}
              />
            </div>

            <div>
              <div className="flex justify-between text-xs text-zinc-400 mb-1">
                <span>Dark Contrast Filter</span>
                <span className="font-mono text-zinc-300">{Math.round(banner.overlayOpacity * 100)}%</span>
              </div>
              <input
                type="range"
                min="0"
                max="1"
                step="0.05"
                value={banner.overlayOpacity}
                onChange={(e) => updateBanner({ overlayOpacity: Number(e.target.value) })}
                className="w-full"
              />
            </div>
          </CardContent>
        </Card>

        {/* Card 3: Member Count Badge (Requested by AN0N) */}
        <Card>
          <CardHeader className="pb-4">
            <CardTitle className="text-sm flex items-center gap-2">
              <Layout className="w-4 h-4 text-emerald-400" /> Member Count Badge
            </CardTitle>
            <CardDescription className="text-xs">
              Configure the pill counter positioning and text template.
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-4 text-sm">
            <div>
              <label className="text-xs font-medium text-zinc-400 block mb-2">Badge Placement</label>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { id: 'right', label: 'Right Side' },
                  { id: 'center', label: 'Center' },
                  { id: 'bottom', label: 'Bottom' },
                ].map(({ id, label }) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => updateBanner({ memberCountPosition: id as any })}
                    className={`py-2 px-3 rounded-lg border text-xs font-medium transition-all cursor-pointer ${
                      banner.memberCountPosition === id
                        ? 'border-emerald-500 bg-emerald-500/15 text-emerald-300 font-semibold'
                        : 'border-zinc-800 bg-zinc-950/60 text-zinc-400 hover:border-zinc-700 hover:text-zinc-200'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="text-xs font-medium text-zinc-400 block mb-1.5">
                Badge Text Template (tokens: <code className="text-emerald-400 font-mono text-[11px]">{'{memberCount}'}</code>)
              </label>
              <Input
                value={banner.memberCountText}
                onChange={(e) => updateBanner({ memberCountText: e.target.value })}
              />
            </div>

            <div>
              <label className="text-xs font-medium text-zinc-400 block mb-1.5">Badge Accent Color</label>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={banner.memberCountColor}
                  onChange={(e) => updateBanner({ memberCountColor: e.target.value })}
                  className="w-9 h-9 shrink-0"
                />
                <Input
                  value={banner.memberCountColor}
                  onChange={(e) => updateBanner({ memberCountColor: e.target.value })}
                  className="font-mono uppercase text-xs"
                />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Card 4: Discord Message & Channel Settings */}
        <Card>
          <CardHeader className="pb-4">
            <CardTitle className="text-sm flex items-center gap-2">
              <MessageSquare className="w-4 h-4 text-amber-400" /> Discord Message Broadcast
            </CardTitle>
            <CardDescription className="text-xs">
              Delivery channel and optional member direct messaging.
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-4 text-sm">
            <div className="flex items-center justify-between p-3 rounded-lg bg-zinc-950/60 border border-zinc-800">
              <div>
                <p className="text-xs font-medium text-zinc-200">Enable Welcome System</p>
                <p className="text-[11px] text-zinc-500">Post card and embed when users join</p>
              </div>
              <Switch
                checked={config.enabled}
                onCheckedChange={(checked) => setConfig((prev) => ({ ...prev, enabled: checked }))}
              />
            </div>

            <div className="flex items-center justify-between p-3 rounded-lg bg-zinc-950/60 border border-zinc-800">
              <div>
                <p className="text-xs font-medium text-zinc-200">Direct Message (DM)</p>
                <p className="text-[11px] text-zinc-500">Send welcome card in private DMs</p>
              </div>
              <Switch
                checked={!!config.sendDm}
                onCheckedChange={(checked) => setConfig((prev) => ({ ...prev, sendDm: checked }))}
              />
            </div>

            <div>
              <label className="text-xs font-medium text-zinc-400 block mb-1.5">Broadcast Channel</label>
              <select
                value={config.channelId || ''}
                onChange={(e) => setConfig((prev) => ({ ...prev, channelId: e.target.value }))}
                className="w-full h-9 rounded-md border border-zinc-800 bg-zinc-950/70 px-3 text-xs text-zinc-100 focus:outline-none focus:ring-1 focus:ring-zinc-500"
              >
                <option value="">Select a text channel...</option>
                {textChannels.map((c) => (
                  <option key={c.id} value={c.id}>
                    #{c.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-xs font-medium text-zinc-400 block mb-1.5">Embed Message Text</label>
              <textarea
                rows={2}
                value={config.message || ''}
                onChange={(e) => setConfig((prev) => ({ ...prev, message: e.target.value }))}
                placeholder="Hey {user}, welcome to **{server}**! You are our member #{memberCount}."
                className="w-full rounded-md border border-zinc-800 bg-zinc-950/70 px-3 py-2 text-xs text-zinc-100 focus:outline-none focus:ring-1 focus:ring-zinc-500"
              />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Action Footer */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 p-4 rounded-xl border border-zinc-800 bg-zinc-900/40">
        <p className="text-xs text-zinc-400">
          All changes update live in your bot config (<code className="font-mono text-zinc-300">data/guilds.json</code>).
        </p>

        <div className="flex items-center gap-2.5 w-full sm:w-auto">
          <Button
            variant="outline"
            onClick={handleSendTest}
            disabled={testing || !config.channelId}
            className="flex-1 sm:flex-initial text-xs h-9"
          >
            <Send className="w-3.5 h-3.5 mr-1" />
            {testing ? 'Dispatching...' : 'Send Test in Discord'}
          </Button>

          <Button
            variant="success"
            onClick={handleSave}
            disabled={saving}
            className="flex-1 sm:flex-initial text-xs h-9 shadow-md"
          >
            <Save className="w-3.5 h-3.5 mr-1" />
            {saving ? 'Saving...' : 'Save Configuration'}
          </Button>
        </div>
      </div>
    </div>
  );
};
