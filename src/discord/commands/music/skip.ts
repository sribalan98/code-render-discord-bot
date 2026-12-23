import { SlashCommandBuilder } from 'discord.js';
import { Command } from '../../types/command.js';
import { getDisTube } from '../../music/player.js';

export const skipCommand: Command = {
  data: new SlashCommandBuilder().setName('skip').setDescription('Skip the currently playing track'),
  async execute(interaction) {
    const guild = interaction.guild;
    if (!guild) return;

    const distube = getDisTube();
    const queue = distube.getQueue(guild.id);

    if (!queue) {
      await interaction.reply({ content: '❌ There is no active music playback in this server.', ephemeral: true });
      return;
    }

    try {
      if (queue.songs.length <= 1) {
        await queue.stop();
        await interaction.reply('⏭️ Skipped track (no more songs in queue, playback stopped).');
      } else {
        await queue.skip();
        await interaction.reply('⏭️ Skipped current track!');
      }
    } catch {
      await queue.stop();
      await interaction.reply('⏹️ Stopped playback.');
    }
  },
};
