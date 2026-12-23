import { GuildMember, TextChannel, AttachmentBuilder } from 'discord.js';
import { getGuildSettings, WelcomeConfig } from '../../config/guildConfig.js';
import { generateWelcomeCard } from './cardGenerator.js';

export function formatWelcomeString(template: string | undefined, member: GuildMember): string {
  const fallback = 'Welcome to **{server}**, {user}! You are member #{memberCount}.';
  const str = template || fallback;
  return str
    .replace(/{user}/g, `<@${member.id}>`)
    .replace(/{username}/g, member.user.username)
    .replace(/{server}/g, member.guild.name)
    .replace(/{memberCount}/g, member.guild.memberCount.toString());
}

export async function handleWelcome(member: GuildMember): Promise<void> {
  const settings = getGuildSettings(member.guild.id);
  if (!settings.welcome.enabled) return;

  const files: AttachmentBuilder[] = [];
  const bannerConfig = settings.welcome.banner;

  if (bannerConfig && bannerConfig.enabled) {
    try {
      const cardBuffer = await generateWelcomeCard({
        username: member.user.username,
        avatarUrl: member.user.displayAvatarURL({ extension: 'png', size: 512 }),
        guildName: member.guild.name,
        memberCount: member.guild.memberCount,
        config: bannerConfig,
      });
      files.push(new AttachmentBuilder(cardBuffer, { name: 'welcome-card.png' }));
    } catch (err) {
      console.error('Failed to generate welcome card image:', err);
    }
  }

  const welcomeMessage = formatWelcomeString(settings.welcome.message, member);

  // Send standalone message + card directly to welcome channel (No embeds!)
  if (settings.welcome.channelId) {
    try {
      const channel = await member.guild.channels.fetch(settings.welcome.channelId);
      if (channel && channel.isTextBased()) {
        await (channel as TextChannel).send({
          content: welcomeMessage,
          files,
        });
      }
    } catch (err) {
      console.error(`Failed to send welcome message in guild ${member.guild.id}:`, err);
    }
  }

  // Send standalone DM if enabled (No embeds!)
  if (settings.welcome.sendDm) {
    try {
      await member.send({
        content: welcomeMessage,
        files,
      });
    } catch {
      // User may have DMs disabled from server members
    }
  }
}
