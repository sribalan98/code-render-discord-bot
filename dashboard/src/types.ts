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

export interface DiscordGuild {
  id: string;
  name: string;
  icon: string | null;
  permissions?: string;
  memberCount?: number;
  botPresent?: boolean;
}

export interface GuildChannel {
  id: string;
  name: string;
  type: number;
  isText: boolean;
  isCategory: boolean;
  parentId?: string | null;
}

export interface GuildRole {
  id: string;
  name: string;
  color: string;
  position: number;
}

export interface BotInfo {
  id: string;
  tag: string;
  avatarUrl: string;
  guildCount: number;
  uptime: number;
  inviteUrl: string;
}

export interface UserProfile {
  id: string;
  username: string;
  discriminator: string;
  avatar: string | null;
}
