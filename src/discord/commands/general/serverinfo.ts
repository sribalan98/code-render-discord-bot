import { SlashCommandBuilder, EmbedBuilder, ChannelType } from 'discord.js';
import { Command } from '../../types/command.js';
import { getGuildSettings } from '../../../config/guildConfig.js';

export const serverinfoCommand: Command = {
  data: new SlashCommandBuilder()
    .setName('serverinfo')
    .setDescription('Displays information and statistics about the current server'),
  async execute(interaction) {
    const guild = interaction.guild;
    if (!guild) {
      await interaction.reply({ content: 'This command can only be used in a server.', ephemeral: true });
      return;
    }

    const owner = await guild.fetchOwner().catch(() => null);
    const settings = getGuildSettings(guild.id);
    const textChannels = guild.channels.cache.filter((c) => c.type === ChannelType.GuildText).size;
    const voiceChannels = guild.channels.cache.filter((c) => c.type === ChannelType.GuildVoice).size;

    const embed = new EmbedBuilder()
      .setColor(0x5865f2)
      .setTitle(`📊 Server Profile: ${guild.name}`)
      .setThumbnail(guild.iconURL({ size: 256 }) || null)
      .addFields(
        { name: '👑 Owner', value: owner ? `<@${owner.id}>` : 'Unknown', inline: true },
        { name: '👥 Members', value: `\`${guild.memberCount}\``, inline: true },
        { name: '💬 Channels', value: `💬 ${textChannels} Text | 🔊 ${voiceChannels} Voice`, inline: true },
        { name: '🎭 Roles', value: `\`${guild.roles.cache.size}\``, inline: true },
        { name: '🎂 Created On', value: `<t:${Math.floor(guild.createdTimestamp / 1000)}:D>`, inline: true },
        { name: '🆔 Server ID', value: `\`${guild.id}\``, inline: true },
        {
          name: '⚙️ Bot Features Status',
          value:
            `• **Welcome:** ${settings.welcome.enabled ? '🟢 Enabled' : '🔴 Disabled'}\n` +
            `• **Auto-Role:** ${settings.autoRole.enabled ? `🟢 (${settings.autoRole.roleIds.length} roles)` : '🔴 Disabled'}\n` +
            `• **Tickets:** ${settings.tickets.enabled ? `🟢 (Count: #${settings.tickets.ticketCounter})` : '🔴 Disabled'}`,
          inline: false,
        }
      )
      .setFooter({ text: `Requested by ${interaction.user.tag}` })
      .setTimestamp();

    await interaction.reply({ embeds: [embed] });
  },
};
