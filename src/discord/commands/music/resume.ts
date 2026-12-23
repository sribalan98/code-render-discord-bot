import { SlashCommandBuilder } from 'discord.js';
import { Command } from '../../types/command.js';
import { getDisTube } from '../../music/player.js';

export const resumeCommand: Command = {
  data: new SlashCommandBuilder().setName('resume').setDescription('Resume paused music playback'),
  async execute(interaction) {
    const guild = interaction.guild;
    if (!guild) return;

    const distube = getDisTube();
    const queue = distube.getQueue(guild.id);

    if (!queue) {
      await interaction.reply({ content: '❌ There is no active music playback in this server.', ephemeral: true });
      return;
    }

    if (!queue.paused) {
      await interaction.reply({ content: '▶️ Playback is already playing!', ephemeral: true });
      return;
    }

    queue.resume();
    await interaction.reply('▶️ Resumed music playback.');
  },
};
