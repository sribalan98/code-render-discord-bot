import {
  GuildMember,
  TextChannel,
  VoiceBasedChannel,
  EmbedBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  MessageComponentInteraction,
  MessageFlags,
  Message,
} from 'discord.js';
import { getDisTube } from './player.js';
import { Song } from 'distube';
import { spawn } from 'child_process';
import path from 'path';

const YTDLP_BIN = path.resolve(process.cwd(), 'node_modules/@distube/yt-dlp/bin/yt-dlp.exe');

export interface RadioTrack {
  id: string;
  title: string;
  url: string;
  thumbnail?: string;
  duration?: string;
}

export interface RadioState {
  guildId: string;
  is247: boolean;
  language?: string;
  actor?: string;
  musicDirector?: string;
  querySummary: string;
  active: boolean;
  page: number;
  playedSongTitles: Set<string>;
  voiceChannelId: string;
  textChannelId: string;
  messageId?: string;
  previewIndex: number;
  tracks: RadioTrack[];
}

export const activeRadioSessions = new Map<string, RadioState>();

// Generate varied search terms to keep 24/7 streams fresh with non-repetitive tracks
function buildSearchQuery(state: RadioState): string {
  const parts: string[] = [];
  if (state.language) parts.push(state.language);
  if (state.actor) parts.push(state.actor);
  if (state.musicDirector) parts.push(state.musicDirector);

  const base = parts.length > 0 ? parts.join(' ') : 'top hit songs';

  const variations = [
    `${base} hits playlist Spotify songs`,
    `${base} all songs jukebox`,
    `${base} best songs collection`,
    `${base} latest melody and dance hits`,
    `${base} popular video songs`,
    `${base} evergreen hits`,
  ];

  return variations[state.page % variations.length];
}

export async function fetchRadioTracks(state: RadioState, count: number = 10): Promise<RadioTrack[]> {
  const query = buildSearchQuery(state);
  console.log(`[Music Engine] Scraping batch for guild ${state.guildId}: "${query}" (page ${state.page})`);

  return new Promise((resolve) => {
    const args = [
      `ytsearch${count * 2}:${query}`,
      '--flat-playlist',
      '--dump-single-json',
      '--no-warnings',
      '--simulate',
      '--no-playlist',
    ];

    const proc = spawn(YTDLP_BIN, args, { windowsHide: true });
    let stdoutData = '';

    proc.stdout.on('data', (d) => {
      stdoutData += d.toString();
    });

    proc.on('close', (code) => {
      if (code === 0 && stdoutData.trim()) {
        try {
          const data = JSON.parse(stdoutData.trim());
          const entries = data.entries || [];
          const results: RadioTrack[] = [];

          for (const item of entries) {
            if (!item.title) continue;
            // Deduplicate against already played songs
            const normTitle = item.title.toLowerCase().trim();
            if (!state.playedSongTitles.has(normTitle)) {
              state.playedSongTitles.add(normTitle);

              let dur = 'Auto';
              if (typeof item.duration === 'number' && item.duration > 0) {
                const mins = Math.floor(item.duration / 60);
                const secs = String(item.duration % 60).padStart(2, '0');
                dur = `${mins}:${secs}`;
              }

              results.push({
                id: item.id || String(Date.now()),
                title: item.title,
                url: item.url || `https://www.youtube.com/watch?v=${item.id}`,
                thumbnail: item.thumbnails?.[0]?.url || item.thumbnail,
                duration: dur,
              });
              if (results.length >= count) break;
            }
          }

          resolve(results);
        } catch {
          resolve([]);
        }
      } else {
        resolve([]);
      }
    });

    proc.on('error', () => {
      resolve([]);
    });
  });
}

// Build the single unified controller card
export function buildControllerPayload(guildId: string): {
  embeds: EmbedBuilder[];
  components: ActionRowBuilder<ButtonBuilder>[];
} | null {
  const state = activeRadioSessions.get(guildId);
  if (!state || !state.active || state.tracks.length === 0) return null;

  const distube = getDisTube();
  const queue = distube.getQueue(guildId);
  const currentSong = queue?.songs[0];

  const total = state.tracks.length;
  const currentIdx = Math.max(0, Math.min(state.previewIndex, total - 1));
  state.previewIndex = currentIdx;
  const preview = state.tracks[currentIdx];

  // Determine relationship between preview and queue
  let statusBadge = '📂 In Station Library';
  if (currentSong && (currentSong.url === preview.url || currentSong.name === preview.title)) {
    statusBadge = '🟢 Currently Playing';
  } else if (queue) {
    const qIndex = queue.songs.findIndex((s) => s.url === preview.url || s.name === preview.title);
    if (qIndex > 0) {
      statusBadge = `⏳ Up Next in Queue (#${qIndex})`;
    }
  }

  const embedTitle = state.is247
    ? `📻 24/7 Radio Station • ${state.querySummary || 'Live Autoplay'}`
    : `🎶 Music Console • ${state.querySummary || 'Live Queue'}`;

  const modeLabel = state.is247
    ? '• **Mode:** 🟢 Live 24/7 Autoplay'
    : '• **Mode:** 🎵 Interactive Queue';

  const embed = new EmbedBuilder()
    .setColor(state.is247 ? 0x1db954 : 0x5865f2)
    .setTitle(embedTitle)
    .setDescription(
      `▶️ **Now Playing:**\n` +
        (currentSong
          ? `[**${currentSong.name}**](${currentSong.url}) • \`${currentSong.formattedDuration}\` (Requested by ${currentSong.user || 'Autoplay'})`
          : '*Connecting and tuning stream...*') +
        `\n\n───────────────────────────────\n` +
        `🔎 **Previewing Track [${currentIdx + 1}/${total}]:**\n` +
        `[**${preview.title}**](${preview.url})\n` +
        `⏱️ **Duration:** \`${preview.duration || 'Auto'}\` | 🏷️ **Status:** \`${statusBadge}\``
    )
    .addFields({
      name: '📊 Playback Status',
      value:
        `${modeLabel}\n` +
        `• **Queue Buffer:** \`${queue?.songs.length || 0}\` tracks\n` +
        `• **Console Library:** \`${total}\` tracks\n` +
        `• **Volume:** \`${queue?.volume || 100}%\``,
      inline: false,
    })
    .setFooter({
      text: `Track ${currentIdx + 1} of ${total} • Click ◀️ / ▶️ to browse, "Play Selected" to jump`,
    })
    .setTimestamp();

  if (preview.thumbnail) {
    embed.setThumbnail(preview.thumbnail);
  }

  // Row 1: Playback Controls
  const row1 = new ActionRowBuilder<ButtonBuilder>().addComponents(
    new ButtonBuilder()
      .setCustomId('radio_ctrl_pause_resume')
      .setLabel(queue?.paused ? 'Resume' : 'Pause')
      .setEmoji(queue?.paused ? '▶️' : '⏸️')
      .setStyle(ButtonStyle.Primary),
    new ButtonBuilder()
      .setCustomId('radio_ctrl_skip')
      .setLabel('Skip Current')
      .setEmoji('⏭️')
      .setStyle(ButtonStyle.Secondary),
    new ButtonBuilder()
      .setCustomId('radio_ctrl_play_selected')
      .setLabel(`Play Track #${currentIdx + 1}`)
      .setEmoji('⚡')
      .setStyle(ButtonStyle.Success),
    new ButtonBuilder()
      .setCustomId('radio_ctrl_stop')
      .setLabel('Stop Music')
      .setEmoji('⏹️')
      .setStyle(ButtonStyle.Danger)
  );

  // Row 2: Playlist Browser & Expansion
  const row2 = new ActionRowBuilder<ButtonBuilder>().addComponents(
    new ButtonBuilder()
      .setCustomId('radio_ctrl_prev')
      .setLabel('Previous')
      .setEmoji('◀️')
      .setStyle(ButtonStyle.Secondary)
      .setDisabled(currentIdx === 0),
    new ButtonBuilder()
      .setCustomId('radio_ctrl_sync_current')
      .setLabel('Point Playing')
      .setEmoji('🎯')
      .setStyle(ButtonStyle.Success),
    new ButtonBuilder()
      .setCustomId('radio_ctrl_next')
      .setLabel('Next')
      .setEmoji('▶️')
      .setStyle(ButtonStyle.Secondary)
      .setDisabled(currentIdx >= total - 1),
    new ButtonBuilder()
      .setCustomId('radio_ctrl_add_more')
      .setLabel('Add More')
      .setEmoji('➕')
      .setStyle(ButtonStyle.Primary),
    new ButtonBuilder()
      .setCustomId('radio_ctrl_view_all')
      .setLabel('Playlist')
      .setEmoji('📜')
      .setStyle(ButtonStyle.Secondary)
  );

  return { embeds: [embed], components: [row1, row2] };
}

// In-place updater for the single controller message
export async function updateRadioController(guildId: string, autoSyncPlaying: boolean = true): Promise<void> {
  const state = activeRadioSessions.get(guildId);
  if (!state || !state.active || !state.messageId) return;

  const distube = getDisTube();
  const queue = distube.getQueue(guildId);

  // Automatically sync preview index to newly playing track when songs change
  if (autoSyncPlaying && queue && queue.songs.length > 0) {
    const currentSong = queue.songs[0];
    const foundIdx = state.tracks.findIndex(
      (t) => t.url === currentSong.url || t.title === currentSong.name
    );
    if (foundIdx !== -1) {
      state.previewIndex = foundIdx;
    } else {
      state.tracks.unshift({
        id: currentSong.id || String(Date.now()),
        title: currentSong.name || 'Unknown Track',
        url: currentSong.url || '',
        thumbnail: currentSong.thumbnail,
        duration: currentSong.formattedDuration,
      });
      state.previewIndex = 0;
    }
  }

  const guild = distube.client.guilds.cache.get(guildId);
  if (!guild) return;

  const channel = (await guild.channels.fetch(state.textChannelId).catch(() => null)) as TextChannel | null;
  if (!channel || !channel.isTextBased()) return;

  const message = await channel.messages.fetch(state.messageId).catch(() => null);
  if (!message) return;

  const payload = buildControllerPayload(guildId);
  if (payload) {
    await message.edit(payload).catch(() => {});
  }
}

// Central console initializer for BOTH /play and /play-247
export async function ensureMusicConsole(
  voiceChannel: VoiceBasedChannel,
  textChannel: TextChannel,
  initialSong?: Song | { title: string; url: string; thumbnail?: string; duration?: string; id?: string }
): Promise<void> {
  const guild = voiceChannel.guild;
  let state = activeRadioSessions.get(guild.id);

  if (!state) {
    state = {
      guildId: guild.id,
      is247: false,
      querySummary: 'Live Music Queue',
      active: true,
      page: 0,
      playedSongTitles: new Set<string>(),
      voiceChannelId: voiceChannel.id,
      textChannelId: textChannel.id,
      previewIndex: 0,
      tracks: [],
    };
    activeRadioSessions.set(guild.id, state);
  }

  // Register song in tracks array if provided
  if (initialSong) {
    const rawSong = initialSong as any;
    const songTitle = rawSong.name || rawSong.title || 'Unknown Track';
    const songUrl = rawSong.url || '';
    const exists = state.tracks.some((t) => t.url === songUrl || t.title === songTitle);
    if (!exists) {
      state.tracks.push({
        id: rawSong.id || String(Date.now()),
        title: songTitle,
        url: songUrl,
        thumbnail: rawSong.thumbnail,
        duration: rawSong.formattedDuration || rawSong.duration || 'Auto',
      });
    }
  }

  // If no controller card exists in chat, deploy the SINGLE master card
  if (!state.messageId) {
    const payload = buildControllerPayload(guild.id);
    if (payload) {
      const msg = await textChannel.send(payload).catch(() => null);
      if (msg) {
        state.messageId = msg.id;
      }
    }
  } else {
    // Already deployed -> update in-place
    await updateRadioController(guild.id, false);
  }
}

export async function startRadio(
  voiceChannel: VoiceBasedChannel,
  textChannel: TextChannel,
  member: GuildMember,
  language?: string,
  actor?: string,
  musicDirector?: string
): Promise<{ success: boolean; message: string }> {
  const guild = voiceChannel.guild;
  const parts: string[] = [];
  if (language) parts.push(`Language: **${language}**`);
  if (actor) parts.push(`Actor: **${actor}**`);
  if (musicDirector) parts.push(`Music Director: **${musicDirector}**`);

  const summary = parts.join(' | ');

  const state: RadioState = {
    guildId: guild.id,
    is247: true,
    language,
    actor,
    musicDirector,
    querySummary: summary,
    active: true,
    page: 0,
    playedSongTitles: new Set<string>(),
    voiceChannelId: voiceChannel.id,
    textChannelId: textChannel.id,
    previewIndex: 0,
    tracks: [],
  };

  activeRadioSessions.set(guild.id, state);

  const initialTracks = await fetchRadioTracks(state, 12);
  if (initialTracks.length === 0) {
    activeRadioSessions.delete(guild.id);
    return { success: false, message: 'Could not find any tracks matching your 24/7 radio criteria.' };
  }

  state.tracks = initialTracks;

  const distube = getDisTube();

  try {
    // 1. Send the SINGLE controller card first
    const payload = buildControllerPayload(guild.id);
    if (!payload) throw new Error('Failed to generate radio console card');

    const controllerMsg = await textChannel.send(payload);
    state.messageId = controllerMsg.id;

    // 2. Play the first track and queue the rest silently (no spam)
    await distube.play(voiceChannel, initialTracks[0].url, {
      member,
      textChannel,
    });

    for (let i = 1; i < initialTracks.length; i++) {
      distube.play(voiceChannel, initialTracks[i].url, {
        member,
        textChannel,
      }).catch(() => {});
    }

    return { success: true, message: `✅ 24/7 Radio launched for **${summary}**!` };
  } catch (err: unknown) {
    activeRadioSessions.delete(guild.id);
    const msg = err instanceof Error ? err.message : String(err);
    return { success: false, message: `Failed to start 24/7 radio: ${msg}` };
  }
}

export async function refillRadioQueue(guildId: string): Promise<boolean> {
  const state = activeRadioSessions.get(guildId);
  if (!state || !state.active) return false;

  state.page += 1;
  const newTracks = await fetchRadioTracks(state, 10);
  if (newTracks.length === 0) return false;

  state.tracks.push(...newTracks);

  const distube = getDisTube();
  const queue = distube.getQueue(guildId);
  if (!queue) return false;

  for (const track of newTracks) {
    distube.play(queue.voice.channel, track.url, {
      textChannel: queue.textChannel,
    }).catch(() => {});
  }

  console.log(`[Music Engine] Auto-refilled ${newTracks.length} tracks. Total library: ${state.tracks.length}`);
  await updateRadioController(guildId);
  return true;
}

// Stop function: Deletes controller message from chat AND disconnects from voice
export async function stopRadio(guildId: string): Promise<boolean> {
  const state = activeRadioSessions.get(guildId);
  const distube = getDisTube();
  const queue = distube.getQueue(guildId);

  // 1. Delete the controller card message from the channel completely!
  if (state && state.messageId && state.textChannelId) {
    try {
      const guild = distube.client.guilds.cache.get(guildId);
      if (guild) {
        const channel = (await guild.channels.fetch(state.textChannelId).catch(() => null)) as TextChannel | null;
        if (channel && channel.isTextBased()) {
          const message = await channel.messages.fetch(state.messageId).catch(() => null);
          if (message) {
            await message.delete().catch(() => {});
          }
        }
      }
    } catch (e) {
      console.error('Error deleting controller card on stop:', e);
    }
  }

  // 2. Stop the queue completely
  if (queue) {
    try {
      await queue.stop();
    } catch {}
  }

  // 3. Disconnect from voice channel automatically!
  try {
    distube.voices.leave(guildId);
  } catch {}

  // 4. Remove session from memory
  if (state) {
    state.active = false;
    activeRadioSessions.delete(guildId);
    return true;
  }
  return false;
}

// Interactive button dispatcher for the Single Controller Card
export async function handleRadioButton(interaction: MessageComponentInteraction): Promise<boolean> {
  if (!interaction.customId.startsWith('radio_') && !interaction.customId.startsWith('music_')) return false;

  const guild = interaction.guild;
  if (!guild) return false;

  const state = activeRadioSessions.get(guild.id);
  const distube = getDisTube();
  const queue = distube.getQueue(guild.id);

  // 1. Navigation: Previous Track Preview
  if (interaction.customId === 'radio_ctrl_prev' || interaction.customId === 'music_ctrl_prev') {
    if (!state) return false;
    if (state.previewIndex > 0) {
      state.previewIndex -= 1;
    }
    const payload = buildControllerPayload(guild.id);
    if (payload) {
      await interaction.update(payload).catch(() => {});
    }
    return true;
  }

  // 2. Navigation: Next Track Preview
  if (interaction.customId === 'radio_ctrl_next' || interaction.customId === 'music_ctrl_next') {
    if (!state) return false;
    if (state.previewIndex < state.tracks.length - 1) {
      state.previewIndex += 1;
    }
    const payload = buildControllerPayload(guild.id);
    if (payload) {
      await interaction.update(payload).catch(() => {});
    }
    return true;
  }

  // Point out / Snap Preview to Currently Playing Track
  if (interaction.customId === 'radio_ctrl_sync_current' || interaction.customId === 'music_ctrl_sync_current') {
    if (!state || !queue) return false;
    const currentSong = queue.songs[0];
    if (currentSong) {
      const foundIdx = state.tracks.findIndex(
        (t) => t.url === currentSong.url || t.title === currentSong.name
      );
      if (foundIdx !== -1) {
        state.previewIndex = foundIdx;
      }
    }
    const payload = buildControllerPayload(guild.id);
    if (payload) {
      await interaction.update(payload).catch(() => {});
    }
    return true;
  }

  // 3. Play Selected Preview Track
  if (interaction.customId === 'radio_ctrl_play_selected' || interaction.customId === 'music_ctrl_play_selected') {
    if (!state || !queue) return false;
    const targetTrack = state.tracks[state.previewIndex];
    if (!targetTrack) return false;

    // Check if the track is in the active DisTube queue
    const qIndex = queue.songs.findIndex((s) => s.url === targetTrack.url || s.name === targetTrack.title);

    if (qIndex === 0) {
      await interaction.reply({ content: '▶️ This track is already playing!', flags: MessageFlags.Ephemeral });
      return true;
    }

    // Instantly acknowledge interaction within <10ms to prevent Discord timeout
    await interaction.deferUpdate();

    try {
      if (qIndex > 0) {
        // Jump directly to that track in the queue
        await queue.jump(qIndex);
      } else {
        // Prioritize and play immediately
        const member = interaction.member as GuildMember;
        await distube.play(queue.voice.channel, targetTrack.url, {
          member,
          textChannel: queue.textChannel,
          position: 1,
          skip: true,
        });
      }
    } catch (err) {
      console.error('Error switching to selected track:', err);
    }

    const payload = buildControllerPayload(guild.id);
    if (payload) {
      await interaction.editReply(payload).catch(() => {});
    }
    return true;
  }

  // 4. Pause / Resume
  if (interaction.customId === 'radio_ctrl_pause_resume' || interaction.customId === 'music_pause_resume') {
    if (!queue) return false;
    if (queue.paused) {
      queue.resume();
    } else {
      queue.pause();
    }
    const payload = buildControllerPayload(guild.id);
    if (payload) {
      await interaction.update(payload).catch(() => {});
    }
    return true;
  }

  // 5. Skip Current Track
  if (interaction.customId === 'radio_ctrl_skip' || interaction.customId === 'music_skip') {
    if (!queue) return false;
    await interaction.deferUpdate();
    try {
      if (queue.songs.length <= 1) {
        await refillRadioQueue(guild.id);
      }
      await queue.skip();
    } catch {
      await refillRadioQueue(guild.id);
    }
    const payload = buildControllerPayload(guild.id);
    if (payload) {
      await interaction.editReply(payload).catch(() => {});
    }
    return true;
  }

  // 6. Add More Tracks
  if (interaction.customId === 'radio_ctrl_add_more' || interaction.customId === 'music_ctrl_add_more') {
    await interaction.deferUpdate();
    await refillRadioQueue(guild.id);
    const payload = buildControllerPayload(guild.id);
    if (payload) {
      await interaction.editReply(payload);
    }
    return true;
  }

  // 7. Full Playlist View (Ephemeral popup)
  if (interaction.customId === 'radio_ctrl_view_all' || interaction.customId === 'music_queue') {
    if (!state) return false;
    const currentSong = queue?.songs[0];
    const list = state.tracks
      .slice(0, 20)
      .map((t, idx) => {
        const isCurrent = currentSong && (currentSong.url === t.url || currentSong.name === t.title);
        const isPreview = idx === state.previewIndex;
        const pointer = isCurrent ? '▶️' : isPreview ? '👉' : `\`${idx + 1}.\``;
        return `${pointer} [${t.title}](${t.url}) - \`${t.duration || 'Auto'}\``;
      })
      .join('\n');

    const popupEmbed = new EmbedBuilder()
      .setColor(0x1db954)
      .setTitle(`📜 Music Console Library (${state.tracks.length} Songs Loaded)`)
      .setDescription(list || 'Empty playlist')
      .setFooter({ text: 'Use the ◀️ / ▶️ buttons on the controller to select and jump to any track' });

    await interaction.reply({ embeds: [popupEmbed], flags: MessageFlags.Ephemeral });
    return true;
  }

  // 8. Stop Music / Radio -> Deletes the console card and disconnects from voice
  if (
    interaction.customId === 'radio_ctrl_stop' ||
    interaction.customId === 'radio_stop' ||
    interaction.customId === 'music_ctrl_stop' ||
    interaction.customId === 'music_stop'
  ) {
    await interaction.deferUpdate();
    await stopRadio(guild.id);
    return true;
  }

  return false;
}
