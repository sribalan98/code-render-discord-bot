import { SlashCommandBuilder, GuildMember, VoiceBasedChannel } from 'discord.js';
import { Command } from '../../types/command.js';
import { getDisTube } from '../../music/player.js';

export const joinCommand: Command = {
  data: new SlashCommandBuilder().setName('join').setDescription('Connect the bot to your current voice channel'),
  async execute(interaction) {
    const member = interaction.member as GuildMember;
    const voiceChannel = member?.voice?.channel as VoiceBasedChannel | null;

    if (!voiceChannel) {
      await interaction.reply({ content: '❌ You must be connected to a voice channel.', ephemeral: true });
      return;
    }

    const distube = getDisTube();
    try {
      await distube.voices.join(voiceChannel);
      await interaction.reply(`🔊 Connected to **${voiceChannel.name}**.`);
    } catch (err) {
      console.error('Failed to join voice channel:', err);
      await interaction.reply({ content: '❌ Failed to connect to the voice channel.', ephemeral: true });
    }
  },
};

export const leaveCommand: Command = {
  data: new SlashCommandBuilder().setName('leave').setDescription('Disconnect the bot from the voice channel'),
  async execute(interaction) {
    const guild = interaction.guild;
    if (!guild) return;

    const distube = getDisTube();
    try {
      distube.voices.leave(guild.id);
      await interaction.reply('👋 Disconnected from voice channel.');
    } catch (err) {
      await interaction.reply({ content: '❌ The bot is not connected to a voice channel in this server.', ephemeral: true });
    }
  },
};
