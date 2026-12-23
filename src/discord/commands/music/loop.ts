import { SlashCommandBuilder } from 'discord.js';
import { RepeatMode } from 'distube';
import { Command } from '../../types/command.js';
import { getDisTube } from '../../music/player.js';

export const loopCommand: Command = {
  data: new SlashCommandBuilder()
    .setName('loop')
    .setDescription('Configure music repeat/loop mode')
    .addIntegerOption((option) =>
      option
        .setName('mode')
        .setDescription('Select repeat mode')
        .setRequired(true)
        .addChoices(
          { name: 'Disabled (Off)', value: RepeatMode.DISABLED },
          { name: 'Repeat Current Song', value: RepeatMode.SONG },
          { name: 'Repeat Entire Queue', value: RepeatMode.QUEUE }
        )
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

    const mode = interaction.options.getInteger('mode', true);
    queue.setRepeatMode(mode);

    const modeName = mode === RepeatMode.DISABLED ? 'Off' : mode === RepeatMode.SONG ? 'Repeat Song' : 'Repeat Queue';
    await interaction.reply(`🔁 Loop mode updated to: **${modeName}**.`);
  },
};
