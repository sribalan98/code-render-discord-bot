import { SlashCommandBuilder } from 'discord.js';
import { Command } from '../../types/command.js';
import { getDisTube } from '../../music/player.js';

export const volumeCommand: Command = {
  data: new SlashCommandBuilder()
    .setName('volume')
    .setDescription('Set the music playback volume')
    .addIntegerOption((option) =>
      option
        .setName('percent')
        .setDescription('Volume level between 1 and 100')
        .setMinValue(1)
        .setMaxValue(100)
        .setRequired(true)
    ),
  async execute(interaction) {
    const guild = interaction.guild;
    if (!guild) return;

    const distube = getDisTube();
    const queue = distube.getQueue(guild.id);

    if (!queue) {
      await interaction.reply({ content: '❌ No active playback in this server.', ephemeral: true });
      return;
    }

    const volume = interaction.options.getInteger('percent', true);
    queue.setVolume(volume);

    await interaction.reply(`🔊 Volume set to **${volume}%**.`);
  },
};
