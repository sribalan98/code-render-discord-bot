import { SlashCommandBuilder } from 'discord.js';
import { Command } from '../../types/command.js';
import { getDisTube } from '../../music/player.js';

export const pauseCommand: Command = {
  data: new SlashCommandBuilder().setName('pause').setDescription('Pause the currently playing track'),
  async execute(interaction) {
    const guild = interaction.guild;
    if (!guild) return;

    const distube = getDisTube();
    const queue = distube.getQueue(guild.id);

    if (!queue) {
      await interaction.reply({ content: '❌ There is no active music playback in this server.', ephemeral: true });
      return;
    }

    if (queue.paused) {
      await interaction.reply({ content: '⏸️ Playback is already paused! Use `/resume` to continue.', ephemeral: true });
      return;
    }

    queue.pause();
    await interaction.reply('⏸️ Paused the current track.');
  },
};
