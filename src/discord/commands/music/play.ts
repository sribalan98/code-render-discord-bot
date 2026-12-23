import { SlashCommandBuilder, GuildMember, VoiceBasedChannel, TextChannel, MessageFlags } from 'discord.js';
import { Command } from '../../types/command.js';
import { getDisTube } from '../../music/player.js';

export const playCommand: Command = {
  data: new SlashCommandBuilder()
    .setName('play')
    .setDescription('Play audio from YouTube, SoundCloud, Spotify, or a search query')
    .addStringOption((option) =>
      option.setName('query').setDescription('The song name, YouTube URL, or playlist link').setRequired(true)
    ),
  async execute(interaction) {
    const member = interaction.member as GuildMember;
    const voiceChannel = member?.voice?.channel as VoiceBasedChannel | null;

    if (!voiceChannel) {
      await interaction.reply({
        content: '❌ You must be connected to a voice channel to play music!',
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    const query = interaction.options.getString('query', true);

    // Provide instant ephemeral feedback so chat remains completely clean
    await interaction.reply({
      content: `🔎 Searching for **${query}** and queueing to Music Console...`,
      flags: MessageFlags.Ephemeral,
    });

    const distube = getDisTube();

    try {
      console.log(`[Play Command] User ${interaction.user.tag} requested: "${query}" in channel "${voiceChannel.name}"`);
      await distube.play(voiceChannel, query, {
        member,
        textChannel: interaction.channel as TextChannel,
      });
      await interaction.editReply(`✅ Loaded **${query}** into the Music Console!`);
    } catch (err: unknown) {
      console.error('Error during /play execution:', err);
      const errMsg = err instanceof Error ? err.message : String(err);
      await interaction.editReply(`❌ Error queueing track: \`${errMsg.slice(0, 200)}\``);
    }
  },
};
