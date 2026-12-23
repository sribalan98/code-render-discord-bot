import { SlashCommandBuilder, EmbedBuilder } from 'discord.js';
import { Command } from '../../types/command.js';

export const helpCommand: Command = {
  data: new SlashCommandBuilder()
    .setName('help')
    .setDescription('Displays a comprehensive guide of all commands and features'),
  async execute(interaction) {
    const embed = new EmbedBuilder()
      .setColor(0x5865f2)
      .setTitle('📚 Command & Feature Navigation')
      .setDescription(
        'This bot is architected for **multi-server operation** with complete per-server configuration isolation.\nExplore the systems below:'
      )
      .addFields(
        {
          name: '🎛️ In-Discord Dashboard & Settings',
          value:
            '`/dashboard` or `/settings` - Open the interactive server control panel (Welcome, Auto-Roles, Tickets, Music)',
        },
        {
          name: '🎵 Music & Voice Chat',
          value:
            '`/play <query|url>` - Play audio from YouTube, SoundCloud, or Spotify\n' +
            '`/play-247 [language] [actor] [music_director]` - 24/7 Non-stop endless radio without API keys\n' +
            '`/stop-247` - Stop the active 24/7 radio station\n' +
            '`/pause` & `/resume` - Pause or continue playback\n' +
            '`/skip` - Skip current track\n' +
            '`/stop` - Stop audio and clear queue\n' +
            '`/queue` - View queued tracks\n' +
            '`/nowplaying` - Show current track progress\n' +
            '`/volume <1-100>` - Set audio volume\n' +
            '`/loop <mode>` - Repeat off / track / queue\n' +
            '`/join` & `/leave` - Voice channel connection control',
        },
        {
          name: '👋 Welcome Messages',
          value:
            '`/set-welcome` - Configure welcome channel, toggle, and message template\n' +
            '`/test-welcome` - Preview the welcome banner in the current server\n' +
            '*Templates support: `{user}`, `{username}`, `{server}`, `{memberCount}`*',
        },
        {
          name: '🛡️ Auto-Roles & Self-Assignment',
          value:
            '`/set-autorole` - Automatically assign roles when members join\n' +
            '`/role-panel` - Deploy interactive button menus for self-service roles',
        },
        {
          name: '🎫 Support Ticket System',
          value:
            '`/setup-tickets` - Create a dedicated ticket panel with interactive buttons\n' +
            '`/ticket-close` - Safely close an active ticket with transcript generation\n' +
            '*Features: Private channel isolation, ticket counter, claim button, and logs*',
        },
        {
          name: '⚙️ Utilities',
          value:
            '`/ping` - Test network and Discord gateway latency\n' +
            '`/serverinfo` - Display comprehensive server metrics\n' +
            '`/help` - Display this overview',
        }
      )
      .setFooter({ text: 'Multi-server Discord Engine • Fully Modular' })
      .setTimestamp();

    await interaction.reply({ embeds: [embed] });
  },
};
