import { SlashCommandBuilder, TextChannel, ActionRowBuilder, ButtonBuilder, ButtonStyle } from 'discord.js';
import { Command } from '../../types/command.js';

export const ticketcloseCommand: Command = {
  data: new SlashCommandBuilder()
    .setName('ticket-close')
    .setDescription('Close the current ticket channel'),
  async execute(interaction) {
    const channel = interaction.channel as TextChannel;
    if (!channel || !channel.name.startsWith('ticket-')) {
      await interaction.reply({
        content: '❌ This command can only be used inside an active ticket channel.',
        ephemeral: true,
      });
      return;
    }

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
      content: '⚠️ Are you sure you want to close this ticket? A transcript will be compiled and sent to the owner before deletion.',
      components: [row],
    });
  },
};
