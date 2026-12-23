import {
  SlashCommandBuilder,
  PermissionsBitField,
  GuildMember,
  AttachmentBuilder,
} from 'discord.js';
import { Command } from '../../types/command.js';
import { getGuildSettings, DEFAULT_BANNER_CONFIG } from '../../../config/guildConfig.js';
import { formatWelcomeString } from '../../welcome/welcomeHandler.js';
import { generateWelcomeCard } from '../../welcome/cardGenerator.js';

export const testwelcomeCommand: Command = {
  data: new SlashCommandBuilder()
    .setName('test-welcome')
    .setDescription('Preview the clean Koya-style welcome card (standalone, no embed)')
    .setDefaultMemberPermissions(PermissionsBitField.Flags.ManageGuild),
  async execute(interaction) {
    const guild = interaction.guild;
    if (!guild) {
      await interaction.reply({
        content: '❌ This command can only be used in a Discord server.',
        ephemeral: true,
      });
      return;
    }

    await interaction.deferReply({ ephemeral: true });

    try {
      const member = interaction.member as GuildMember;
      const settings = getGuildSettings(guild.id);
      const bannerConfig = settings.welcome.banner || DEFAULT_BANNER_CONFIG;
      const files: AttachmentBuilder[] = [];

      const cardBuffer = await generateWelcomeCard({
        username: member.user.username,
        avatarUrl: member.user.displayAvatarURL({ extension: 'png', size: 512 }),
        guildName: guild.name,
        memberCount: guild.memberCount,
        config: bannerConfig,
      });

      files.push(new AttachmentBuilder(cardBuffer, { name: 'welcome-card.png' }));
      const messageText = formatWelcomeString(settings.welcome.message, member);

      // Send as pure Discord native message with standalone attachment (NO embed box!)
      await interaction.followUp({
        content: `🧪 **[PREVIEW MODE]**\n${messageText}`,
        files,
        ephemeral: true,
      });
    } catch (error) {
      console.error('Error generating welcome card preview:', error);
      await interaction.followUp({
        content: `❌ Failed to render welcome card: ${error}`,
        ephemeral: true,
      });
    }
  },
};

export const testwelcomeAliasCommand: Command = {
  data: new SlashCommandBuilder()
    .setName('testwelcome')
    .setDescription('Preview the clean Koya-style welcome card (standalone, no embed)')
    .setDefaultMemberPermissions(PermissionsBitField.Flags.ManageGuild),
  async execute(interaction) {
    await testwelcomeCommand.execute(interaction);
  },
};
