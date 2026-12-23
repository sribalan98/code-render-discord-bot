import fs from 'fs';
import path from 'path';

export interface WelcomeBannerConfig {
  enabled: boolean;
  backgroundUrl: string;
  overlayOpacity: number;
  avatarShape: 'circle' | 'square' | 'triangle' | 'squircle';
  avatarPosition: 'center' | 'left' | 'custom';
  avatarX?: number;
  avatarY?: number;
  avatarSize: number;
  borderColor: string;
  borderWidth: number;
  usernameColor: string;
  usernameSize: number;
  memberCountPosition: 'right' | 'center' | 'bottom';
  memberCountText: string;
  memberCountColor: string;
  tagline: string;
  taglineColor: string;
}

export interface WelcomeConfig {
  enabled: boolean;
  channelId?: string;
  message?: string;
  title?: string;
  color?: number;
  sendDm?: boolean;
  banner?: WelcomeBannerConfig;
}

export interface AutoRoleConfig {
  enabled: boolean;
  roleIds: string[];
}

export interface TicketConfig {
  enabled: boolean;
  panelChannelId?: string;
  categoryId?: string;
  supportRoleId?: string;
  ticketCounter: number;
}

export interface GuildSettings {
  guildId: string;
  welcome: WelcomeConfig;
  autoRole: AutoRoleConfig;
  tickets: TicketConfig;
}

const DATA_DIR = fs.existsSync(path.resolve(process.cwd(), '..', 'data'))
  ? path.resolve(process.cwd(), '..', 'data')
  : path.resolve(process.cwd(), 'data');
const DATA_FILE = path.join(DATA_DIR, 'guilds.json');

// In-memory cache for ultra-fast access
const cache = new Map<string, GuildSettings>();

function ensureStorage(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(DATA_FILE)) {
    fs.writeFileSync(DATA_FILE, JSON.stringify({}, null, 2), 'utf-8');
  }
}

function loadAll(): void {
  try {
    ensureStorage();
    const raw = fs.readFileSync(DATA_FILE, 'utf-8');
    const parsed = JSON.parse(raw);
    for (const [guildId, settings] of Object.entries(parsed)) {
      cache.set(guildId, settings as GuildSettings);
    }
  } catch (error) {
    console.error('Failed to load guild settings from file:', error);
  }
}

function saveAll(): void {
  try {
    ensureStorage();
    const obj: Record<string, GuildSettings> = {};
    for (const [guildId, settings] of cache.entries()) {
      obj[guildId] = settings;
    }
    const tempFile = `${DATA_FILE}.tmp`;
    fs.writeFileSync(tempFile, JSON.stringify(obj, null, 2), 'utf-8');
    fs.renameSync(tempFile, DATA_FILE);
  } catch (error) {
    console.error('Failed to save guild settings to file:', error);
  }
}

// Initial load
loadAll();

export const DEFAULT_BANNER_CONFIG: WelcomeBannerConfig = {
  enabled: true,
  backgroundUrl: 'https://images.unsplash.com/photo-1550745165-9bc0b252726f?q=80&w=1200&auto=format&fit=crop',
  overlayOpacity: 0.65,
  avatarShape: 'circle',
  avatarPosition: 'center',
  avatarX: 512,
  avatarY: 155,
  avatarSize: 130,
  borderColor: '#5865F2',
  borderWidth: 4,
  usernameColor: '#FFFFFF',
  usernameSize: 34,
  memberCountPosition: 'right',
  memberCountText: 'Member #{memberCount}',
  memberCountColor: '#00FFA3',
  tagline: 'Welcome to the server!',
  taglineColor: '#CBD5E1',
};

export function getDefaultSettings(guildId: string): GuildSettings {
  return {
    guildId,
    welcome: {
      enabled: false,
      channelId: undefined,
      message: 'Welcome to **{server}**, {user}! You are member #{memberCount}. Have a great time here!',
      title: '👋 Welcome to {server}!',
      color: 0x5865f2,
      sendDm: false,
      banner: { ...DEFAULT_BANNER_CONFIG },
    },
    autoRole: {
      enabled: false,
      roleIds: [],
    },
    tickets: {
      enabled: false,
      panelChannelId: undefined,
      categoryId: undefined,
      supportRoleId: undefined,
      ticketCounter: 0,
    },
  };
}

export function getGuildSettings(guildId: string): GuildSettings {
  let settings = cache.get(guildId);
  if (!settings) {
    settings = getDefaultSettings(guildId);
    cache.set(guildId, settings);
    saveAll();
  } else if (!settings.welcome.banner) {
    // Migrate existing settings without banner
    settings.welcome.banner = { ...DEFAULT_BANNER_CONFIG };
    saveAll();
  }
  return settings;
}

export function updateGuildSettings(guildId: string, partial: Partial<GuildSettings>): GuildSettings {
  const current = getGuildSettings(guildId);
  const updated: GuildSettings = {
    ...current,
    ...partial,
    welcome: {
      ...current.welcome,
      ...(partial.welcome || {}),
      banner: {
        ...(current.welcome.banner || DEFAULT_BANNER_CONFIG),
        ...(partial.welcome?.banner || {}),
      },
    },
    autoRole: {
      ...current.autoRole,
      ...(partial.autoRole || {}),
    },
    tickets: {
      ...current.tickets,
      ...(partial.tickets || {}),
    },
  };
  cache.set(guildId, updated);
  saveAll();
  return updated;
}

export function incrementTicketCounter(guildId: string): number {
  const current = getGuildSettings(guildId);
  const nextVal = (current.tickets.ticketCounter || 0) + 1;
  updateGuildSettings(guildId, {
    tickets: {
      ...current.tickets,
      ticketCounter: nextVal,
    },
  });
  return nextVal;
}
