import {
  SlashCommandBuilder,
  PermissionsBitField,
  ChannelType,
  EmbedBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  TextChannel,
} from 'discord.js';
import { Command } from '../../types/command.js';
import { updateGuildSettings } from '../../../config/guildConfig.js';

export const setupticketsCommand: Command = {
  data: new SlashCommandBuilder()
    .setName('setup-tickets')
    .setDescription('Deploy an interactive ticket creation panel in a channel')
    .setDefaultMemberPermissions(PermissionsBitField.Flags.ManageGuild)
    .addChannelOption((option) =>
      option
        .setName('channel')
        .setDescription('Channel where the ticket creation panel will be posted')
        .addChannelTypes(ChannelType.GuildText)
        .setRequired(true)
    )
    .addChannelOption((option) =>
      option
        .setName('category')
        .setDescription('Category under which new ticket channels will be created')
        .addChannelTypes(ChannelType.GuildCategory)
        .setRequired(false)
    )
    .addRoleOption((option) =>
      option
        .setName('support_role')
        .setDescription('Role that has access to view and respond to tickets')
        .setRequired(false)
    )
    .addStringOption((option) =>
      option
        .setName('title')
        .setDescription('Custom title for the ticket panel')
        .setRequired(false)
    )
    .addStringOption((option) =>
      option
        .setName('description')
        .setDescription('Custom description/instructions for the ticket panel')
        .setRequired(false)
    ),
  async execute(interaction) {
    const guild = interaction.guild;
    if (!guild) {
      await interaction.reply({ content: 'This command can only be used in a server.', ephemeral: true });
      return;
    }

    const targetChannel = interaction.options.getChannel('channel', true) as TextChannel;
    const category = interaction.options.getChannel('category');
    const supportRole = interaction.options.getRole('support_role');
    const title = interaction.options.getString('title') || '🎫 Need Support? Open a Ticket!';
    const description =
      interaction.options.getString('description') ||
      'Click the button below to open a private ticket. A dedicated channel will be created between you and our support team.';

    updateGuildSettings(guild.id, {
      tickets: {
        enabled: true,
        panelChannelId: targetChannel.id,
        categoryId: category ? category.id : undefined,
        supportRoleId: supportRole ? supportRole.id : undefined,
        ticketCounter: 0,
      },
    });

    const row = new ActionRowBuilder<ButtonBuilder>().addComponents(
      new ButtonBuilder()
        .setCustomId('ticket_create')
        .setLabel('Create Ticket')
        .setStyle(ButtonStyle.Primary)
        .setEmoji('📩')
    );

    const panelEmbed = new EmbedBuilder()
      .setColor(0x5865f2)
      .setTitle(title)
      .setDescription(description)
      .addFields(
        {
          name: '🛡️ Support Team',
          value: supportRole ? `<@&${supportRole.id}>` : 'Server Administrators',
          inline: true,
        },
        {
          name: '🔒 Privacy',
          value: 'Tickets are confidential and only visible to you and staff.',
          inline: true,
        }
      )
      .setFooter({ text: `${guild.name} • Ticket Support System` })
      .setTimestamp();

    await targetChannel.send({ embeds: [panelEmbed], components: [row] });

    await interaction.reply({
      content: `✅ Ticket panel has been successfully posted in <#${targetChannel.id}>!`,
      ephemeral: true,
    });
  },
};
