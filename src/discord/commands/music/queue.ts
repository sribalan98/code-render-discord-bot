import { SlashCommandBuilder, EmbedBuilder } from 'discord.js';
import { Command } from '../../types/command.js';
import { getDisTube } from '../../music/player.js';

export const queueCommand: Command = {
  data: new SlashCommandBuilder().setName('queue').setDescription('Display the upcoming songs in the server queue'),
  async execute(interaction) {
    const guild = interaction.guild;
    if (!guild) return;

    const distube = getDisTube();
    const queue = distube.getQueue(guild.id);

    if (!queue || queue.songs.length === 0) {
      await interaction.reply({ content: '❌ The music queue is currently empty.', ephemeral: true });
      return;
    }

    const current = queue.songs[0];
    const upcoming = queue.songs.slice(1, 11);

    const descriptionList = upcoming
      .map((song, i) => `\`${i + 1}.\` [${song.name}](${song.url}) - \`${song.formattedDuration}\``)
      .join('\n');

    const embed = new EmbedBuilder()
      .setColor(0x5865f2)
      .setTitle(`🎶 Queue for ${guild.name}`)
      .setDescription(
        `▶️ **Now Playing:**\n[${current.name}](${current.url}) - \`${current.formattedDuration}\` (Requested by ${current.user})\n\n` +
          `📜 **Upcoming Tracks (${queue.songs.length - 1}):**\n` +
          (descriptionList || '*No more tracks queued.*')
      )
      .addFields(
        { name: '⏱️ Total Queue Duration', value: `\`${queue.formattedDuration}\``, inline: true },
        { name: '🔊 Volume', value: `\`${queue.volume}%\``, inline: true },
        { name: '🔁 Loop Mode', value: `\`${queue.repeatMode === 0 ? 'Off' : queue.repeatMode === 1 ? 'Song' : 'Queue'}\``, inline: true }
      )
      .setFooter({ text: `Page 1 of ${Math.ceil(queue.songs.length / 10)}` })
      .setTimestamp();

    await interaction.reply({ embeds: [embed] });
  },
};
