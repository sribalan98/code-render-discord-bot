import { useEffect, useState, useCallback } from 'react';
import type {
  DiscordGuild,
  GuildSettings,
  GuildChannel,
  GuildRole,
  BotInfo,
  UserProfile,
  WelcomeConfig,
  AutoRoleConfig,
  TicketConfig,
} from './types';
import { ServerSelector } from './components/ServerSelector';
import { WelcomeDesigner } from './components/WelcomeDesigner';
import { AutoRoleManager } from './components/AutoRoleManager';
import { TicketManager } from './components/TicketManager';
import { Button } from './components/ui/button';
import { Badge } from './components/ui/badge';
import { Input } from './components/ui/input';
import {
  Sparkles,
  Shield,
  Ticket,
  ArrowLeft,
  Settings,
  LogIn,
  LogOut,
  Radio,
  PlusCircle,
  HelpCircle,
  Check,
} from 'lucide-react';

const DEFAULT_API_URL =
  window.location.port === '3001'
    ? window.location.origin
    : localStorage.getItem('code_render_api_url') || 'http://localhost:3001';

export const App = () => {
  // Connection & Auth State
  const [apiUrl, setApiUrl] = useState<string>(DEFAULT_API_URL);
  const [showApiModal, setShowApiModal] = useState<boolean>(false);
  const [tempApiUrl, setTempApiUrl] = useState<string>(apiUrl);
  const [apiConnected, setApiConnected] = useState<boolean>(false);

  const [token, setToken] = useState<string | null>(sessionStorage.getItem('discord_token'));
  const [user, setUser] = useState<UserProfile | null>(null);
  const [showOAuthHelp, setShowOAuthHelp] = useState<boolean>(false);

  // Bot & Guild Data
  const [botInfo, setBotInfo] = useState<BotInfo | null>(null);
  const [guilds, setGuilds] = useState<DiscordGuild[]>([]);
  const [selectedGuild, setSelectedGuild] = useState<DiscordGuild | null>(null);
  const [activeTab, setActiveTab] = useState<'welcome' | 'autorole' | 'tickets'>('welcome');

  // Selected Guild Work Environment
  const [guildSettings, setGuildSettings] = useState<GuildSettings | null>(null);
  const [channels, setChannels] = useState<GuildChannel[]>([]);
  const [roles, setRoles] = useState<GuildRole[]>([]);
  const [loading, setLoading] = useState<boolean>(false);

  const currentRedirectUri =
    window.location.origin +
    (window.location.pathname.endsWith('/') ? window.location.pathname : window.location.pathname + '/');

  // 1. Handle OAuth2 Token Fragment from Discord Redirect
  useEffect(() => {
    const hash = window.location.hash;
    if (hash && hash.includes('access_token=')) {
      const params = new URLSearchParams(hash.substring(1));
      const accessToken = params.get('access_token');
      if (accessToken) {
        sessionStorage.setItem('discord_token', accessToken);
        setToken(accessToken);
        window.history.replaceState(null, '', window.location.pathname);
      }
    }
  }, []);

  // 2. Fetch Discord User Profile
  useEffect(() => {
    if (!token) {
      setUser(null);
      setGuilds([]);
      return;
    }

    fetch('https://discord.com/api/v10/users/@me', {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((res) => {
        if (!res.ok) throw new Error('Token expired');
        return res.json();
      })
      .then((profile) => setUser(profile))
      .catch(() => {
        sessionStorage.removeItem('discord_token');
        setToken(null);
        setUser(null);
        setGuilds([]);
      });
  }, [token]);

  // 3. Ping Backend API & Fetch Bot Metadata
  const checkBackend = useCallback(async () => {
    try {
      const res = await fetch(`${apiUrl}/api/bot/info`);
      if (res.ok) {
        const info = await res.json();
        setBotInfo(info);
        setApiConnected(true);
        return true;
      }
    } catch {
      setApiConnected(false);
    }
    return false;
  }, [apiUrl]);

  useEffect(() => {
    checkBackend();
    const interval = setInterval(checkBackend, 15000);
    return () => clearInterval(interval);
  }, [checkBackend]);

  // 4. Strict Server Filtering: Only show servers where (1) user is admin AND (2) bot is present!
  useEffect(() => {
    async function loadFilteredGuilds() {
      // If user is not logged in, NEVER display any servers
      if (!token || !user) {
        setGuilds([]);
        return;
      }

      try {
        // Fetch Bot's Guilds
        const botRes = await fetch(`${apiUrl}/api/bot/guilds`);
        const botGuilds: Array<{ id: string; name: string; icon: string | null; memberCount: number }> =
          botRes.ok ? await botRes.json() : [];

        // Fetch User's Guilds from Discord API
        const userRes = await fetch('https://discord.com/api/v10/users/@me/guilds', {
          headers: { Authorization: `Bearer ${token}` },
        });

        if (userRes.ok) {
          const userGuilds: Array<{ id: string; name: string; icon: string | null; permissions: string }> =
            await userRes.json();

          const ADMIN_BIT = 0x8n;
          const MANAGE_BIT = 0x20n;

          // Strictly filter: User has admin perms AND bot is installed in that server
          const verified = userGuilds
            .filter((ug) => {
              const perms = BigInt(ug.permissions);
              const isAdmin = (perms & (ADMIN_BIT | MANAGE_BIT)) !== 0n;
              const isBotPresent = botGuilds.some((bg) => bg.id === ug.id);
              return isAdmin && isBotPresent;
            })
            .map((ug) => ({
              id: ug.id,
              name: ug.name,
              icon: ug.icon,
              botPresent: true,
            }));

          setGuilds(verified);
        }
      } catch (err) {
        console.error('Failed to load manageable guilds:', err);
      }
    }

    loadFilteredGuilds();
  }, [apiUrl, token, user, apiConnected]);

  // 5. Select a Guild & Load its Workspace Data
  const handleSelectGuild = async (guild: DiscordGuild) => {
    setSelectedGuild(guild);
    setLoading(true);

    try {
      const [cfgRes, chRes, rlRes] = await Promise.all([
        fetch(`${apiUrl}/api/guilds/${guild.id}/config`),
        fetch(`${apiUrl}/api/guilds/${guild.id}/channels`),
        fetch(`${apiUrl}/api/guilds/${guild.id}/roles`),
      ]);

      if (cfgRes.ok) setGuildSettings(await cfgRes.json());
      if (chRes.ok) setChannels(await chRes.json());
      if (rlRes.ok) setRoles(await rlRes.json());
    } catch (err) {
      console.error('Error loading guild data:', err);
    } finally {
      setLoading(false);
    }
  };

  // 6. Update Guild Settings API Call
  const handleSaveConfig = async (partial: Partial<GuildSettings>) => {
    if (!selectedGuild) return;
    const res = await fetch(`${apiUrl}/api/guilds/${selectedGuild.id}/config`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(partial),
    });
    if (!res.ok) throw new Error('Failed to persist configuration');
    const data = await res.json();
    setGuildSettings(data.settings);
  };

  const handleDiscordLogin = () => {
    const clientId = botInfo?.id || '1542002837133721701';
    const redirectUri = encodeURIComponent(currentRedirectUri);
    const oauthUrl = `https://discord.com/oauth2/authorize?client_id=${clientId}&response_type=token&scope=identify%20guilds&redirect_uri=${redirectUri}`;
    window.location.href = oauthUrl;
  };

  const handleLogout = () => {
    sessionStorage.removeItem('discord_token');
    setToken(null);
    setUser(null);
    setGuilds([]);
    setSelectedGuild(null);
  };

  const inviteUrl =
    botInfo?.inviteUrl ||
    'https://discord.com/oauth2/authorize?client_id=1542002837133721701&permissions=8&scope=bot%20applications.commands';

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 antialiased selection:bg-indigo-500/20 selection:text-indigo-300">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 pb-24">
        {/* Navigation Header */}
        <header className="flex items-center justify-between pb-6 mb-8 border-b border-zinc-800/60">
          {/* Brand Identity */}
          <div className="flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-500 to-indigo-700 p-0.5 shadow-md flex items-center justify-center">
              {botInfo?.avatarUrl ? (
                <img
                  src={botInfo.avatarUrl}
                  alt="Code Render"
                  className="w-full h-full rounded-[10px] object-cover"
                />
              ) : (
                <span className="font-bold text-white text-sm">CR</span>
              )}
            </div>

            <div>
              <div className="flex items-center gap-2">
                <span className="font-bold text-sm tracking-tight text-zinc-100">Code Render</span>
                <Badge
                  variant={apiConnected ? 'success' : 'warning'}
                  className="text-[10px] py-0 px-2 cursor-pointer font-mono"
                  onClick={() => setShowApiModal(true)}
                  title="Click to check backend status"
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full mr-1 ${
                      apiConnected ? 'bg-emerald-400' : 'bg-amber-400'
                    }`}
                  />
                  {apiConnected ? 'ONLINE' : 'CONNECT'}
                </Badge>
              </div>
              <p className="text-xs text-zinc-400">Multi-Server Command Console</p>
            </div>
          </div>

          {/* Header Action Suite */}
          <div className="flex items-center gap-2.5">
            {/* Prominent Default 'Add to your server' Button */}
            <Button
              variant="discord"
              size="sm"
              onClick={() => window.open(inviteUrl, '_blank')}
              className="gap-1.5 text-xs h-8 shadow-sm"
            >
              <PlusCircle className="w-3.5 h-3.5" />
              <span>Add to your server</span>
            </Button>

            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowApiModal(true)}
              className="h-8 text-xs text-zinc-400 hover:text-zinc-100"
              title="API Endpoint Configuration"
            >
              <Settings className="w-3.5 h-3.5 mr-1" />
              <span>API</span>
            </Button>

            {user ? (
              <div className="flex items-center gap-2 pl-1 border-l border-zinc-800">
                <div className="flex items-center gap-2 bg-zinc-900 border border-zinc-800/80 rounded-lg px-2.5 py-1">
                  {user.avatar ? (
                    <img
                      src={`https://cdn.discordapp.com/avatars/${user.id}/${user.avatar}.png?size=64`}
                      alt={user.username}
                      className="w-5 h-5 rounded-full object-cover"
                    />
                  ) : (
                    <div className="w-5 h-5 rounded-full bg-indigo-600 text-[10px] font-bold flex items-center justify-center">
                      {user.username.slice(0, 1)}
                    </div>
                  )}
                  <span className="text-xs font-medium text-zinc-200">{user.username}</span>
                </div>

                <Button
                  variant="ghost"
                  size="icon"
                  onClick={handleLogout}
                  className="h-8 w-8 text-zinc-400 hover:text-red-400"
                  title="Sign out"
                >
                  <LogOut className="w-3.5 h-3.5" />
                </Button>
              </div>
            ) : (
              <div className="flex items-center gap-1.5">
                <Button variant="secondary" size="sm" onClick={handleDiscordLogin} className="text-xs h-8">
                  <LogIn className="w-3.5 h-3.5 mr-1" /> Login
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => setShowOAuthHelp(true)}
                  className="h-8 w-8 text-zinc-400 hover:text-zinc-100"
                  title="OAuth2 Redirect Setup Guide"
                >
                  <HelpCircle className="w-3.5 h-3.5" />
                </Button>
              </div>
            )}
          </div>
        </header>

        {/* Main Workspace */}
        {selectedGuild ? (
          <div className="space-y-6">
            {/* Server Topbar */}
            <div className="flex items-center justify-between pb-4 border-b border-zinc-800/60">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setSelectedGuild(null)}
                className="text-xs text-zinc-400 hover:text-zinc-100 gap-1.5"
              >
                <ArrowLeft className="w-3.5 h-3.5" /> All Servers
              </Button>

              <div className="flex items-center gap-2.5">
                <span className="text-sm font-semibold text-zinc-100">{selectedGuild.name}</span>
                <Badge variant="success" className="text-[10px]">Active</Badge>
              </div>
            </div>

            {/* Clean Segmented Tab Controller */}
            <div className="inline-flex p-1 rounded-xl bg-zinc-900 border border-zinc-800 gap-1">
              <button
                onClick={() => setActiveTab('welcome')}
                className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-medium transition-all cursor-pointer ${
                  activeTab === 'welcome'
                    ? 'bg-zinc-800 text-zinc-100 shadow-sm font-semibold'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
                <span>Welcome Banner</span>
              </button>
              <button
                onClick={() => setActiveTab('autorole')}
                className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-medium transition-all cursor-pointer ${
                  activeTab === 'autorole'
                    ? 'bg-zinc-800 text-zinc-100 shadow-sm font-semibold'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                <Shield className="w-3.5 h-3.5 text-emerald-400" />
                <span>Auto-Roles</span>
              </button>
              <button
                onClick={() => setActiveTab('tickets')}
                className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-medium transition-all cursor-pointer ${
                  activeTab === 'tickets'
                    ? 'bg-zinc-800 text-zinc-100 shadow-sm font-semibold'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                <Ticket className="w-3.5 h-3.5 text-amber-400" />
                <span>Support Tickets</span>
              </button>
            </div>

            {loading ? (
              <div className="py-20 text-center text-zinc-500">
                <Radio className="w-6 h-6 mx-auto mb-2 animate-pulse text-indigo-400" />
                <p className="text-xs">Synchronizing settings from bot core...</p>
              </div>
            ) : (
              <>
                {activeTab === 'welcome' && guildSettings && (
                  <WelcomeDesigner
                    guildId={selectedGuild.id}
                    guildName={selectedGuild.name}
                    memberCount={selectedGuild.memberCount || 100}
                    channels={channels}
                    welcomeConfig={guildSettings.welcome}
                    apiUrl={apiUrl}
                    onSave={async (updated: WelcomeConfig) => {
                      await handleSaveConfig({ welcome: updated });
                    }}
                  />
                )}

                {activeTab === 'autorole' && guildSettings && (
                  <AutoRoleManager
                    roles={roles}
                    autoRoleConfig={guildSettings.autoRole}
                    onSave={async (updated: AutoRoleConfig) => {
                      await handleSaveConfig({ autoRole: updated });
                    }}
                  />
                )}

                {activeTab === 'tickets' && guildSettings && (
                  <TicketManager
                    guildId={selectedGuild.id}
                    channels={channels}
                    roles={roles}
                    ticketConfig={guildSettings.tickets}
                    apiUrl={apiUrl}
                    onSave={async (updated: TicketConfig) => {
                      await handleSaveConfig({ tickets: updated });
                    }}
                  />
                )}
              </>
            )}
          </div>
        ) : (
          <ServerSelector
            guilds={guilds}
            botInfo={botInfo}
            user={user}
            onSelectGuild={handleSelectGuild}
            onLogin={handleDiscordLogin}
            onOpenOAuthHelp={() => setShowOAuthHelp(true)}
          />
        )}

        {/* API Endpoint Modal */}
        {showApiModal && (
          <div className="fixed inset-0 bg-black/75 backdrop-blur-sm flex items-center justify-center z-50 p-4">
            <div className="max-w-md w-full bg-zinc-900 border border-zinc-800 rounded-2xl p-6 shadow-2xl space-y-4">
              <div>
                <h3 className="text-base font-bold text-zinc-100">Backend API URL</h3>
                <p className="text-xs text-zinc-400 mt-1 leading-relaxed">
                  When hosting this dashboard on GitHub Pages, configure your bot's public HTTPS URL (e.g. Cloudflare Tunnel or VPS domain). For local development, use <code>http://localhost:3001</code>.
                </p>
              </div>

              <div>
                <label className="text-xs text-zinc-400 block mb-1.5 font-medium">Server Endpoint</label>
                <Input
                  type="url"
                  value={tempApiUrl}
                  onChange={(e) => setTempApiUrl(e.target.value)}
                  placeholder="https://your-bot-api.example.com"
                  className="text-xs"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <Button variant="ghost" size="sm" onClick={() => setShowApiModal(false)} className="text-xs">
                  Cancel
                </Button>
                <Button
                  variant="default"
                  size="sm"
                  onClick={() => {
                    const cleaned = tempApiUrl.replace(/\/+$/, '');
                    setApiUrl(cleaned);
                    localStorage.setItem('code_render_api_url', cleaned);
                    setShowApiModal(false);
                  }}
                  className="text-xs"
                >
                  Save URL
                </Button>
              </div>
            </div>
          </div>
        )}

        {/* OAuth2 Redirect Setup Guide Modal */}
        {showOAuthHelp && (
          <div className="fixed inset-0 bg-black/75 backdrop-blur-sm flex items-center justify-center z-50 p-4">
            <div className="max-w-lg w-full bg-zinc-900 border border-zinc-800 rounded-2xl p-6 shadow-2xl space-y-4">
              <div>
                <h3 className="text-base font-bold text-zinc-100">Discord OAuth2 Redirect Setup</h3>
                <p className="text-xs text-zinc-400 mt-1 leading-relaxed">
                  To prevent the <strong>"Invalid OAuth2 redirect_uri"</strong> error, Discord requires you to whitelist your dashboard's exact redirect URL in the Developer Portal.
                </p>
              </div>

              <div className="p-3 rounded-lg bg-zinc-950 border border-zinc-800 space-y-1.5">
                <p className="text-[11px] text-zinc-500 font-medium">Your Current Redirect URI:</p>
                <div className="flex items-center gap-2">
                  <Input
                    readOnly
                    value={currentRedirectUri}
                    className="font-mono text-xs text-emerald-400 select-all"
                  />
                  <Button
                    size="sm"
                    variant="secondary"
                    className="h-9 px-3 text-xs"
                    onClick={() => {
                      navigator.clipboard.writeText(currentRedirectUri);
                      alert('Copied to clipboard!');
                    }}
                  >
                    Copy
                  </Button>
                </div>
              </div>

              <ol className="text-xs text-zinc-300 space-y-2 list-decimal pl-4 leading-relaxed">
                <li>
                  Open{' '}
                  <a
                    href="https://discord.com/developers/applications"
                    target="_blank"
                    rel="noreferrer"
                    className="text-indigo-400 hover:underline"
                  >
                    Discord Developer Portal
                  </a>
                  .
                </li>
                <li>Select application: <strong>Code Render</strong>.</li>
                <li>Click <strong>OAuth2</strong> → <strong>General</strong> in the sidebar.</li>
                <li>In the <strong>Redirects</strong> box, click <strong>Add Redirect</strong>.</li>
                <li>Paste the URL above and click <strong>Save Changes</strong>.</li>
              </ol>

              <div className="flex justify-end pt-2">
                <Button variant="default" size="sm" onClick={() => setShowOAuthHelp(false)} className="text-xs gap-1.5">
                  <Check className="w-3.5 h-3.5" /> Done
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default App;
