import { SlashCommandBuilder, EmbedBuilder } from 'discord.js';
import { Command } from '../../types/command.js';
import { getDisTube } from '../../music/player.js';

export const nowplayingCommand: Command = {
  data: new SlashCommandBuilder().setName('nowplaying').setDescription('Display details of the song currently playing'),
  async execute(interaction) {
    const guild = interaction.guild;
    if (!guild) return;

    const distube = getDisTube();
    const queue = distube.getQueue(guild.id);

    if (!queue || !queue.songs[0]) {
      await interaction.reply({ content: '❌ Nothing is currently playing in this server.', ephemeral: true });
      return;
    }

    const song = queue.songs[0];
    const currentTime = queue.currentTime;
    const duration = song.duration;

    // Build progress bar
    const totalBars = 15;
    const progress = Math.min(Math.floor((currentTime / duration) * totalBars), totalBars);
    const bar = '▬'.repeat(progress) + '🔘' + '▬'.repeat(Math.max(0, totalBars - progress - 1));

    const embed = new EmbedBuilder()
      .setColor(0x57f287)
      .setTitle('🎵 Currently Playing')
      .setDescription(`[**${song.name}**](${song.url})\n\n\`${queue.formattedCurrentTime}\` ${bar} \`${song.formattedDuration}\``)
      .addFields(
        { name: '👤 Requester', value: `${song.user}`, inline: true },
        { name: '🔊 Volume', value: `\`${queue.volume}%\``, inline: true },
        { name: '🔁 Loop', value: `\`${queue.repeatMode === 0 ? 'Disabled' : queue.repeatMode === 1 ? 'Song' : 'Queue'}\``, inline: true }
      )
      .setFooter({ text: `Source: ${song.source}` })
      .setTimestamp();

    if (song.thumbnail) {
      embed.setThumbnail(song.thumbnail);
    }

    await interaction.reply({ embeds: [embed] });
  },
};
