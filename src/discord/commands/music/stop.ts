import { SlashCommandBuilder, MessageFlags } from 'discord.js';
import { Command } from '../../types/command.js';
import { stopRadio } from '../../music/radio247.js';

export const stopCommand: Command = {
  data: new SlashCommandBuilder().setName('stop').setDescription('Stop playback, delete console card, and leave voice channel'),
  async execute(interaction) {
    const guild = interaction.guild;
    if (!guild) return;

    await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    const stopped = await stopRadio(guild.id);

    if (stopped) {
      await interaction.editReply('⏹️ Playback stopped, console card removed, and disconnected from voice.');
    } else {
      await interaction.editReply('❌ No active playback in this server.');
    }
  },
};
