import React, { useState } from 'react';
import type { TicketConfig, GuildChannel, GuildRole } from '../types';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from './ui/card';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Switch } from './ui/switch';
import { Ticket, Save, CheckCircle2, AlertCircle, Send, FolderTree, Shield, Hash } from 'lucide-react';

interface TicketManagerProps {
  guildId: string;
  channels: GuildChannel[];
  roles: GuildRole[];
  ticketConfig: TicketConfig;
  apiUrl: string;
  onSave: (updated: TicketConfig) => Promise<void>;
}

export const TicketManager: React.FC<TicketManagerProps> = ({
  guildId,
  channels,
  roles,
  ticketConfig,
  apiUrl,
  onSave,
}) => {
  const [config, setConfig] = useState<TicketConfig>(ticketConfig);
  const [panelTitle, setPanelTitle] = useState('🎫 Need Support? Open a Ticket!');
  const [panelDescription, setPanelDescription] = useState(
    'Click the button below to open a private ticket. A dedicated channel will be created between you and our support staff.'
  );
  const [saving, setSaving] = useState(false);
  const [deploying, setDeploying] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{ text: string; type: 'success' | 'error' } | null>(
    null
  );

  const textChannels = channels.filter((c) => c.isText);
  const categories = channels.filter((c) => c.isCategory);

  const handleSave = async () => {
    setSaving(true);
    setStatusMsg(null);
    try {
      await onSave(config);
      setStatusMsg({ text: 'Ticket settings saved successfully!', type: 'success' });
      setTimeout(() => setStatusMsg(null), 4000);
    } catch (err: any) {
      setStatusMsg({ text: err.message || 'Failed to save settings', type: 'error' });
    } finally {
      setSaving(false);
    }
  };

  const handleDeployPanel = async () => {
    if (!config.panelChannelId) {
      alert('Please select a Target Panel Channel first.');
      return;
    }

    setDeploying(true);
    setStatusMsg(null);
    try {
      const res = await fetch(`${apiUrl}/api/guilds/${guildId}/tickets/deploy-panel`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          channelId: config.panelChannelId,
          categoryId: config.categoryId,
          supportRoleId: config.supportRoleId,
          title: panelTitle,
          description: panelDescription,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to deploy panel');
      setStatusMsg({ text: data.message || 'Ticket panel deployed to Discord!', type: 'success' });
      setTimeout(() => setStatusMsg(null), 5000);
    } catch (err: any) {
      setStatusMsg({ text: err.message || 'Failed to deploy ticket panel', type: 'error' });
    } finally {
      setDeploying(false);
    }
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader className="pb-4 border-b border-zinc-800/60 flex flex-row items-center justify-between space-y-0">
          <div>
            <CardTitle className="text-base flex items-center gap-2">
              <Ticket className="w-4 h-4 text-indigo-400" /> Support Ticket System
            </CardTitle>
            <CardDescription className="text-xs mt-0.5">
              Deploy interactive panels allowing users to spawn private support channels with 1 click.
            </CardDescription>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs text-zinc-400">Enabled</span>
            <Switch
              checked={config.enabled}
              onCheckedChange={(checked) => setConfig((prev) => ({ ...prev, enabled: checked }))}
            />
          </div>
        </CardHeader>

        <CardContent className="pt-5 space-y-5">
          {statusMsg && (
            <div
              className={`p-3 rounded-lg border text-xs flex items-center gap-2 font-medium ${
                statusMsg.type === 'success'
                  ? 'bg-emerald-950/40 border-emerald-800 text-emerald-400'
                  : 'bg-red-950/40 border-red-800 text-red-400'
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

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Target Panel Channel */}
            <div>
              <label className="text-xs font-medium text-zinc-400 flex items-center gap-1.5 mb-1.5">
                <Hash className="w-3.5 h-3.5 text-indigo-400" /> Target Panel Channel
              </label>
              <select
                value={config.panelChannelId || ''}
                onChange={(e) => setConfig((prev) => ({ ...prev, panelChannelId: e.target.value }))}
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

            {/* Ticket Category */}
            <div>
              <label className="text-xs font-medium text-zinc-400 flex items-center gap-1.5 mb-1.5">
                <FolderTree className="w-3.5 h-3.5 text-purple-400" /> Parent Category
              </label>
              <select
                value={config.categoryId || ''}
                onChange={(e) => setConfig((prev) => ({ ...prev, categoryId: e.target.value }))}
                className="w-full h-9 rounded-md border border-zinc-800 bg-zinc-950/70 px-3 text-xs text-zinc-100 focus:outline-none focus:ring-1 focus:ring-zinc-500"
              >
                <option value="">Select a category...</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    📁 {c.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Support Role */}
            <div>
              <label className="text-xs font-medium text-zinc-400 flex items-center gap-1.5 mb-1.5">
                <Shield className="w-3.5 h-3.5 text-emerald-400" /> Staff Support Role
              </label>
              <select
                value={config.supportRoleId || ''}
                onChange={(e) => setConfig((prev) => ({ ...prev, supportRoleId: e.target.value }))}
                className="w-full h-9 rounded-md border border-zinc-800 bg-zinc-950/70 px-3 text-xs text-zinc-100 focus:outline-none focus:ring-1 focus:ring-zinc-500"
              >
                <option value="">None (Server Admins only)</option>
                {roles.map((r) => (
                  <option key={r.id} value={r.id}>
                    @{r.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="space-y-3 pt-2">
            <div>
              <label className="text-xs font-medium text-zinc-400 block mb-1.5">Panel Embed Title</label>
              <Input
                value={panelTitle}
                onChange={(e) => setPanelTitle(e.target.value)}
                className="text-xs"
              />
            </div>

            <div>
              <label className="text-xs font-medium text-zinc-400 block mb-1.5">Panel Description Instructions</label>
              <textarea
                rows={2}
                value={panelDescription}
                onChange={(e) => setPanelDescription(e.target.value)}
                className="w-full rounded-md border border-zinc-800 bg-zinc-950/70 px-3 py-2 text-xs text-zinc-100 focus:outline-none focus:ring-1 focus:ring-zinc-500"
              />
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 p-4 rounded-xl border border-zinc-800 bg-zinc-900/40">
        <p className="text-xs text-zinc-400">
          Deploying will send the live interactive embed button directly to Discord.
        </p>

        <div className="flex items-center gap-2.5 w-full sm:w-auto">
          <Button
            variant="outline"
            onClick={handleDeployPanel}
            disabled={deploying || !config.panelChannelId}
            className="flex-1 sm:flex-initial text-xs h-9"
          >
            <Send className="w-3.5 h-3.5 mr-1" />
            {deploying ? 'Deploying...' : 'Deploy Panel to Discord'}
          </Button>

          <Button
            variant="success"
            onClick={handleSave}
            disabled={saving}
            className="flex-1 sm:flex-initial text-xs h-9"
          >
            <Save className="w-3.5 h-3.5 mr-1" />
            {saving ? 'Saving...' : 'Save Settings'}
          </Button>
        </div>
      </div>
    </div>
  );
};
