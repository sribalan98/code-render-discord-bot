import {
  SlashCommandBuilder,
  PermissionsBitField,
  ChannelType,
  EmbedBuilder,
} from 'discord.js';
import { Command } from '../../types/command.js';
import { updateGuildSettings, getGuildSettings } from '../../../config/guildConfig.js';

export const setwelcomeCommand: Command = {
  data: new SlashCommandBuilder()
    .setName('set-welcome')
    .setDescription('Configure the server welcome system and greeting message')
    .setDefaultMemberPermissions(PermissionsBitField.Flags.ManageGuild)
    .addChannelOption((option) =>
      option
        .setName('channel')
        .setDescription('Channel where welcome messages should be dispatched')
        .addChannelTypes(ChannelType.GuildText)
        .setRequired(false)
    )
    .addBooleanOption((option) =>
      option
        .setName('enabled')
        .setDescription('Enable or disable welcome greetings in this server')
        .setRequired(false)
    )
    .addStringOption((option) =>
      option
        .setName('message')
        .setDescription('Custom template. Placeholders: {user}, {username}, {server}, {memberCount}')
        .setRequired(false)
    )
    .addBooleanOption((option) =>
      option
        .setName('send_dm')
        .setDescription('Also send a private welcome DM to new members')
        .setRequired(false)
    ),
  async execute(interaction) {
    const guild = interaction.guild;
    if (!guild) {
      await interaction.reply({ content: 'This command can only be used in a server.', ephemeral: true });
      return;
    }

    const current = getGuildSettings(guild.id);
    const channel = interaction.options.getChannel('channel');
    const enabled = interaction.options.getBoolean('enabled');
    const message = interaction.options.getString('message');
    const sendDm = interaction.options.getBoolean('send_dm');

    const updatedWelcome = {
      ...current.welcome,
      channelId: channel ? channel.id : current.welcome.channelId,
      enabled: enabled !== null ? enabled : current.welcome.enabled,
      message: message !== null ? message : current.welcome.message,
      sendDm: sendDm !== null ? sendDm : current.welcome.sendDm,
    };

    // If channel is newly assigned and enabled was not specified, automatically enable it
    if (channel && enabled === null) {
      updatedWelcome.enabled = true;
    }

    const saved = updateGuildSettings(guild.id, { welcome: updatedWelcome });

    const embed = new EmbedBuilder()
      .setColor(0x57f287)
      .setTitle('⚙️ Welcome Configuration Updated')
      .setDescription(`Settings for **${guild.name}** have been updated successfully!`)
      .addFields(
        { name: '🟢 Status', value: saved.welcome.enabled ? 'Enabled' : 'Disabled', inline: true },
        { name: '📢 Welcome Channel', value: saved.welcome.channelId ? `<#${saved.welcome.channelId}>` : '*None set*', inline: true },
        { name: '✉️ Send DM', value: saved.welcome.sendDm ? 'Yes' : 'No', inline: true },
        { name: '📝 Message Template', value: `\`\`\`${saved.welcome.message}\`\`\``, inline: false }
      )
      .setFooter({ text: 'Tip: Use /test-welcome to preview how it looks' })
      .setTimestamp();

    await interaction.reply({ embeds: [embed] });
  },
};
