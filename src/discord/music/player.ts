import {
  Client,
  EmbedBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  MessageComponentInteraction,
  TextChannel,
} from 'discord.js';
import { DisTube, Queue, Song, Playlist, Events } from 'distube';
import { SoundCloudPlugin } from '@distube/soundcloud';
import { SpotifyPlugin } from '@distube/spotify';
import ffmpegPath from 'ffmpeg-static';
import { CustomYtDlpPlugin } from './customYtDlpPlugin.js';
import {
  activeRadioSessions,
  refillRadioQueue,
  updateRadioController,
  stopRadio,
  ensureMusicConsole,
  handleRadioButton,
} from './radio247.js';

let distubeInstance: DisTube | null = null;

export function getDisTube(client?: Client): DisTube {
  if (distubeInstance) return distubeInstance;
  if (!client) {
    throw new Error('DisTube must be initialized with client on first call');
  }

  distubeInstance = new DisTube(client, {
    emitNewSongOnly: false,
    emitAddSongWhenCreatingQueue: false,
    emitAddListWhenCreatingQueue: false,
    joinNewVoiceChannel: true,
    ffmpeg: {
      path: (ffmpegPath as unknown as string) || 'ffmpeg',
    },
    plugins: [
      new SoundCloudPlugin(),
      new SpotifyPlugin() as any,
      new CustomYtDlpPlugin(),
    ],
  });

  registerDisTubeEvents(distubeInstance);
  return distubeInstance;
}

function registerDisTubeEvents(distube: DisTube): void {
  // When a song starts playing
  distube.on(Events.PLAY_SONG, async (queue: Queue, song: Song) => {
    console.log(`🎶 [DisTube] Now playing in guild ${queue.id}: "${song.name}"`);

    // Ensure the Single Master Controller Card is deployed/updated
    if (queue.textChannel) {
      await ensureMusicConsole(queue.voice.channel, queue.textChannel as TextChannel, song);
    }

    // 24/7 continuous radio auto-refill
    const session = activeRadioSessions.get(queue.id);
    if (session?.is247 && queue.songs.length <= 3) {
      refillRadioQueue(queue.id).catch(() => {});
    }

    // Update the SINGLE Controller Card in-place and auto-sync preview to the new current song!
    await updateRadioController(queue.id, true);
  });

  // When a song is added to an existing queue
  distube.on(Events.ADD_SONG, async (queue: Queue, song: Song) => {
    console.log(`➕ [DisTube] Song queued in guild ${queue.id}: "${song.name}"`);

    if (queue.textChannel) {
      await ensureMusicConsole(queue.voice.channel, queue.textChannel as TextChannel, song);
    }
    await updateRadioController(queue.id, false);
  });

  // When a playlist is added
  distube.on(Events.ADD_LIST, async (queue: Queue, playlist: Playlist) => {
    console.log(`📑 [DisTube] Playlist queued: "${playlist.name}"`);

    if (queue.textChannel) {
      for (const song of playlist.songs) {
        await ensureMusicConsole(queue.voice.channel, queue.textChannel as TextChannel, song);
      }
    }
    await updateRadioController(queue.id, false);
  });

  // When bot is disconnected from voice channel -> Delete controller card and clean up
  distube.on(Events.DISCONNECT, async (queue: Queue) => {
    console.log(`🔌 [DisTube] Disconnected from guild: ${queue.id}`);
    await stopRadio(queue.id);
  });

  // When queue finishes
  distube.on(Events.FINISH, async (queue: Queue) => {
    console.log(`🏁 [DisTube] Finished queue in guild: ${queue.id}`);
    const session = activeRadioSessions.get(queue.id);
    if (session?.is247) {
      console.log(`[DisTube] 24/7 radio active on finish, auto-refilling queue for ${queue.id}...`);
      refillRadioQueue(queue.id).catch(() => {});
      return;
    }
    // For normal play, queue finished -> remove controller card and leave voice automatically!
    await stopRadio(queue.id);
  });

  // Error handling
  distube.on(Events.ERROR, (error: Error, queue: Queue) => {
    console.error('❌ [DisTube Error]:', error);
    if (queue && queue.textChannel) {
      queue.textChannel.send(`❌ Music playback error: \`${error.message.slice(0, 200)}\``).catch(() => {});
    }
  });

  // Init queue
  distube.on(Events.INIT_QUEUE, (queue: Queue) => {
    console.log(`🔊 [DisTube] Queue initialized for guild: ${queue.id}`);
  });
}

// Handler for music interactive buttons
export async function handleMusicButton(interaction: MessageComponentInteraction): Promise<boolean> {
  return handleRadioButton(interaction);
}

