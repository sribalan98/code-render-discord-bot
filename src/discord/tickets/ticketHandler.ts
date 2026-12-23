import {
  ButtonInteraction,
  ChannelType,
  PermissionsBitField,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  EmbedBuilder,
  TextChannel,
  Guild,
  User,
  AttachmentBuilder,
} from 'discord.js';
import { getGuildSettings, incrementTicketCounter } from '../../config/guildConfig.js';

export async function handleTicketButtonInteraction(interaction: ButtonInteraction): Promise<boolean> {
  const customId = interaction.customId;
  if (!customId.startsWith('ticket_')) return false;

  const guild = interaction.guild;
  if (!guild) {
    await interaction.reply({ content: 'Tickets can only be managed inside a server.', ephemeral: true });
    return true;
  }

  if (customId === 'ticket_create') {
    await handleCreateTicket(interaction, guild);
    return true;
  }

  if (customId === 'ticket_close_request') {
    await handleCloseRequest(interaction);
    return true;
  }

  if (customId === 'ticket_close_confirm') {
    await handleCloseConfirm(interaction);
    return true;
  }

  if (customId === 'ticket_close_cancel') {
    await interaction.reply({ content: 'Ticket closure cancelled.', ephemeral: true });
    return true;
  }

  if (customId === 'ticket_claim') {
    await handleClaimTicket(interaction);
    return true;
  }

  return false;
}

async function handleCreateTicket(interaction: ButtonInteraction, guild: Guild): Promise<void> {
  await interaction.deferReply({ ephemeral: true });

  const settings = getGuildSettings(guild.id);
  const botMember = guild.members.me;

  if (!botMember || !botMember.permissions.has(PermissionsBitField.Flags.ManageChannels)) {
    await interaction.editReply({ content: '❌ The bot lacks `Manage Channels` permission to create tickets.' });
    return;
  }

  // Prevent duplicate tickets per user if one already exists
  const existingTicket = guild.channels.cache.find(
    (c) => c.isTextBased() && (c as TextChannel).topic?.includes(`owner:${interaction.user.id}`)
  );

  if (existingTicket) {
    await interaction.editReply({
      content: `❌ You already have an open ticket in <#${existingTicket.id}>! Please finish or close that one first.`,
    });
    return;
  }

  const ticketNumber = incrementTicketCounter(guild.id);
  const channelName = `ticket-${String(ticketNumber).padStart(4, '0')}`;

  const permissionOverwrites: Array<{
    id: string;
    allow?: bigint[];
    deny?: bigint[];
  }> = [
    {
      id: guild.id, // @everyone
      deny: [PermissionsBitField.Flags.ViewChannel],
    },
    {
      id: botMember.id, // Bot itself
      allow: [
        PermissionsBitField.Flags.ViewChannel,
        PermissionsBitField.Flags.SendMessages,
        PermissionsBitField.Flags.ManageChannels,
        PermissionsBitField.Flags.ReadMessageHistory,
        PermissionsBitField.Flags.AttachFiles,
        PermissionsBitField.Flags.EmbedLinks,
      ],
    },
    {
      id: interaction.user.id, // Ticket owner
      allow: [
        PermissionsBitField.Flags.ViewChannel,
        PermissionsBitField.Flags.SendMessages,
        PermissionsBitField.Flags.ReadMessageHistory,
        PermissionsBitField.Flags.AttachFiles,
        PermissionsBitField.Flags.EmbedLinks,
      ],
    },
  ];

  // Add support role if configured
  if (settings.tickets.supportRoleId) {
    const supportRole = guild.roles.cache.get(settings.tickets.supportRoleId);
    if (supportRole) {
      permissionOverwrites.push({
        id: supportRole.id,
        allow: [
          PermissionsBitField.Flags.ViewChannel,
          PermissionsBitField.Flags.SendMessages,
          PermissionsBitField.Flags.ReadMessageHistory,
          PermissionsBitField.Flags.AttachFiles,
          PermissionsBitField.Flags.EmbedLinks,
        ],
      });
    }
  }

  try {
    const ticketChannel = await guild.channels.create({
      name: channelName,
      type: ChannelType.GuildText,
      parent: settings.tickets.categoryId || undefined,
      topic: `Ticket #${ticketNumber} | owner:${interaction.user.id} | created:${Date.now()}`,
      permissionOverwrites,
    });

    const actionRow = new ActionRowBuilder<ButtonBuilder>().addComponents(
      new ButtonBuilder()
        .setCustomId('ticket_close_request')
        .setLabel('Close Ticket')
        .setStyle(ButtonStyle.Danger)
        .setEmoji('🔒'),
      new ButtonBuilder()
        .setCustomId('ticket_claim')
        .setLabel('Claim Ticket')
        .setStyle(ButtonStyle.Success)
        .setEmoji('🙋')
    );

    const supportMention = settings.tickets.supportRoleId ? `<@&${settings.tickets.supportRoleId}>` : 'Support Staff';

    const embed = new EmbedBuilder()
      .setColor(0x5865f2)
      .setTitle(`🎫 Support Ticket #${ticketNumber}`)
      .setDescription(
        `Hello <@${interaction.user.id}>, welcome to your private support channel!\n\nPlease detail your inquiry or issue below. ${supportMention} has been alerted and will assist you shortly.`
      )
      .addFields(
        { name: '👤 Creator', value: `<@${interaction.user.id}>`, inline: true },
        { name: '📌 Ticket ID', value: `\`#${ticketNumber}\``, inline: true },
        { name: '🔒 Actions', value: 'Use the buttons below to close or claim this ticket.', inline: false }
      )
      .setFooter({ text: 'Multi-server Support Ticket Engine' })
      .setTimestamp();

    await ticketChannel.send({
      content: `<@${interaction.user.id}> ${supportMention}`,
      embeds: [embed],
      components: [actionRow],
    });

    await interaction.editReply({
      content: `✅ Your ticket has been created: <#${ticketChannel.id}>`,
    });
  } catch (err) {
    console.error('Failed to create ticket channel:', err);
    await interaction.editReply({ content: '❌ Failed to create ticket channel. Verify bot permissions.' });
  }
}

async function handleCloseRequest(interaction: ButtonInteraction): Promise<void> {
  const row = new ActionRowBuilder<ButtonBuilder>().addComponents(
    new ButtonBuilder()
      .setCustomId('ticket_close_confirm')
      .setLabel('Yes, Close & Delete')
      .setStyle(ButtonStyle.Danger)
      .setEmoji('🗑️'),
    new ButtonBuilder()
      .setCustomId('ticket_close_cancel')
      .setLabel('Cancel')
      .setStyle(ButtonStyle.Secondary)
  );

  await interaction.reply({
    content: '⚠️ Are you sure you want to close this ticket? A transcript will be compiled and the channel deleted.',
    components: [row],
    ephemeral: true,
  });
}

async function handleCloseConfirm(interaction: ButtonInteraction): Promise<void> {
  const channel = interaction.channel as TextChannel;
  if (!channel || channel.type !== ChannelType.GuildText) return;

  await interaction.reply('📁 Generating transcript and closing ticket in 5 seconds...');

  try {
    // Generate transcript
    const messages = await channel.messages.fetch({ limit: 100 });
    const transcriptLines = messages
      .reverse()
      .map((m) => `[${new Date(m.createdTimestamp).toISOString()}] ${m.author.tag}: ${m.cleanContent}`)
      .join('\n');

    const transcriptBuffer = Buffer.from(transcriptLines || 'No messages.', 'utf-8');
    const attachment = new AttachmentBuilder(transcriptBuffer, { name: `${channel.name}-transcript.txt` });

    // Extract owner from channel topic
    const ownerMatch = channel.topic?.match(/owner:(\d+)/);
    if (ownerMatch && ownerMatch[1]) {
      const owner = await interaction.guild?.members.fetch(ownerMatch[1]).catch(() => null);
      if (owner) {
        owner.send({
          content: `📄 Here is the transcript for your closed ticket **${channel.name}** in **${interaction.guild?.name}**:`,
          files: [attachment],
        }).catch(() => {});
      }
    }

    setTimeout(async () => {
      try {
        await channel.delete('Ticket closed by ' + interaction.user.tag);
      } catch (err) {
        console.error('Failed to delete ticket channel:', err);
      }
    }, 5000);
  } catch (err) {
    console.error('Failed during ticket closing:', err);
    setTimeout(() => {
      channel.delete().catch(() => {});
    }, 3000);
  }
}

async function handleClaimTicket(interaction: ButtonInteraction): Promise<void> {
  const channel = interaction.channel as TextChannel;
  if (!channel) return;

  const row = new ActionRowBuilder<ButtonBuilder>().addComponents(
    new ButtonBuilder()
      .setCustomId('ticket_close_request')
      .setLabel('Close Ticket')
      .setStyle(ButtonStyle.Danger)
      .setEmoji('🔒')
  );

  const embed = new EmbedBuilder()
    .setColor(0x57f287)
    .setTitle('📌 Ticket Claimed')
    .setDescription(`This ticket has been claimed by <@${interaction.user.id}>. They will be assisting you.`)
    .setTimestamp();

  await interaction.reply({ embeds: [embed] });
  // Update original message if possible to disable claim button
  try {
    if (interaction.message) {
      await interaction.message.edit({ components: [row] });
    }
  } catch {}
}
