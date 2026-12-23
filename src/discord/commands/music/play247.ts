import {
  SlashCommandBuilder,
  GuildMember,
  VoiceBasedChannel,
  TextChannel,
  MessageFlags,
} from 'discord.js';
import { Command } from '../../types/command.js';
import { startRadio, stopRadio, activeRadioSessions } from '../../music/radio247.js';

export const play247Command: Command = {
  data: new SlashCommandBuilder()
    .setName('play-247')
    .setDescription('Launch a 24/7 non-stop radio station filtered by Language, Actor, or Music Director')
    .addStringOption((option) =>
      option
        .setName('language')
        .setDescription('Music language (e.g., Tamil, Telugu, Hindi, English, Malayalam)')
        .setRequired(false)
    )
    .addStringOption((option) =>
      option
        .setName('actor')
        .setDescription('Actor / Hero name (e.g., Vijay, Rajinikanth, Kamal, Ajith, Dhanush, Suriya)')
        .setRequired(false)
    )
    .addStringOption((option) =>
      option
        .setName('music_director')
        .setDescription('Music Director name (e.g., Anirudh, AR Rahman, Yuvan, Ilaiyaraaja, Harris Jayaraj)')
        .setRequired(false)
    ),
  async execute(interaction) {
    const member = interaction.member as GuildMember;
    const voiceChannel = member?.voice?.channel as VoiceBasedChannel | null;

    if (!voiceChannel) {
      await interaction.reply({
        content: '❌ You must be connected to a voice channel to start the 24/7 music station!',
        ephemeral: true,
      });
      return;
    }

    const language = interaction.options.getString('language')?.trim();
    const actor = interaction.options.getString('actor')?.trim();
    const musicDirector = interaction.options.getString('music_director')?.trim();

    // Enforce requirement: At least one must be non-empty
    if (!language && !actor && !musicDirector) {
      await interaction.reply({
        content:
          '❌ **All three filters cannot be empty!**\nPlease provide at least one option:\n' +
          '• `language` (e.g. *Tamil*)\n' +
          '• `actor` (e.g. *Vijay*)\n' +
          '• `music_director` (e.g. *Anirudh*)',
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    const filters: string[] = [];
    if (language) filters.push(`Language: **${language}**`);
    if (actor) filters.push(`Actor: **${actor}**`);
    if (musicDirector) filters.push(`Music Director: **${musicDirector}**`);

    // Ephemeral acknowledge so only the single controller deck is visible in chat
    await interaction.reply({
      content: `📻 Initializing 24/7 non-stop music station for ${filters.join(', ')}... Connecting to voice!`,
      flags: MessageFlags.Ephemeral,
    });

    const result = await startRadio(
      voiceChannel,
      interaction.channel as TextChannel,
      member,
      language,
      actor,
      musicDirector
    );

    if (result.success) {
      await interaction.editReply(`📡 **24/7 Radio Station Launched!** Controller console deployed below.`);
    } else {
      await interaction.editReply(`❌ ${result.message}`);
    }
  },
};

export const stop247Command: Command = {
  data: new SlashCommandBuilder()
    .setName('stop-247')
    .setDescription('Stop the active 24/7 radio station and clear playback'),
  async execute(interaction) {
    const guild = interaction.guild;
    if (!guild) return;

    if (!activeRadioSessions.has(guild.id)) {
      await interaction.reply({ content: '❌ There is no active 24/7 radio station running in this server.', flags: MessageFlags.Ephemeral });
      return;
    }

    await stopRadio(guild.id);
    await interaction.reply({
      content: '⏹️ 24/7 Radio Station stopped, console removed, and disconnected from voice.',
      flags: MessageFlags.Ephemeral,
    });
  },
};
