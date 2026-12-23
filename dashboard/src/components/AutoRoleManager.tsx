import React, { useState } from 'react';
import type { AutoRoleConfig, GuildRole } from '../types';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from './ui/card';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Switch } from './ui/switch';
import { Badge } from './ui/badge';
import { Shield, Save, CheckCircle2, AlertCircle, Search } from 'lucide-react';

interface AutoRoleManagerProps {
  roles: GuildRole[];
  autoRoleConfig: AutoRoleConfig;
  onSave: (updated: AutoRoleConfig) => Promise<void>;
}

export const AutoRoleManager: React.FC<AutoRoleManagerProps> = ({
  roles,
  autoRoleConfig,
  onSave,
}) => {
  const [config, setConfig] = useState<AutoRoleConfig>(autoRoleConfig);
  const [search, setSearch] = useState('');
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{ text: string; type: 'success' | 'error' } | null>(
    null
  );

  const toggleRole = (roleId: string) => {
    setConfig((prev) => {
      const exists = prev.roleIds.includes(roleId);
      const nextRoles = exists
        ? prev.roleIds.filter((id) => id !== roleId)
        : [...prev.roleIds, roleId];
      return { ...prev, roleIds: nextRoles };
    });
  };

  const handleSave = async () => {
    setSaving(true);
    setStatusMsg(null);
    try {
      await onSave(config);
      setStatusMsg({ text: 'Auto-roles successfully saved!', type: 'success' });
      setTimeout(() => setStatusMsg(null), 4000);
    } catch (err: any) {
      setStatusMsg({ text: err.message || 'Failed to save auto-roles', type: 'error' });
    } finally {
      setSaving(false);
    }
  };

  const filteredRoles = roles.filter((r) =>
    r.name.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader className="pb-4 border-b border-zinc-800/60 flex flex-row items-center justify-between space-y-0">
          <div>
            <CardTitle className="text-base flex items-center gap-2">
              <Shield className="w-4 h-4 text-emerald-400" /> Member Join Auto-Roles
            </CardTitle>
            <CardDescription className="text-xs mt-0.5">
              Automatically grant assigned roles to newly joining members upon entry.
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

        <CardContent className="pt-5 space-y-4">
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

          {/* Search bar */}
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3 top-2.5 text-zinc-500" />
            <Input
              placeholder="Filter roles by name..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9 h-9 text-xs"
            />
          </div>

          {/* Roles Grid */}
          <div className="max-h-96 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5 p-1">
            {filteredRoles.map((role) => {
              const isSelected = config.roleIds.includes(role.id);
              const dotColor = role.color === '#000000' ? '#71717a' : role.color;

              return (
                <div
                  key={role.id}
                  onClick={() => toggleRole(role.id)}
                  className={`p-3 rounded-lg border text-xs flex items-center justify-between cursor-pointer transition-all select-none ${
                    isSelected
                      ? 'border-emerald-600 bg-emerald-950/20 text-zinc-100 shadow-sm'
                      : 'border-zinc-800/80 bg-zinc-950/40 text-zinc-400 hover:border-zinc-700 hover:text-zinc-200'
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: dotColor }}
                    />
                    <span className="font-medium truncate">{role.name}</span>
                  </div>

                  <Badge
                    variant={isSelected ? 'success' : 'outline'}
                    className="text-[10px] py-0 px-1.5"
                  >
                    {isSelected ? 'Granted' : 'Off'}
                  </Badge>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      <div className="flex justify-end p-4 rounded-xl border border-zinc-800 bg-zinc-900/40">
        <Button variant="success" onClick={handleSave} disabled={saving} className="text-xs h-9">
          <Save className="w-3.5 h-3.5 mr-1" />
          {saving ? 'Saving...' : 'Save Auto-Roles'}
        </Button>
      </div>
    </div>
  );
};
