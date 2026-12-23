import {
  PlayableExtractorPlugin,
  Song,
  Playlist,
  ResolveOptions,
  DisTubeError,
} from 'distube';
import { spawn } from 'child_process';
import path from 'path';

const YTDLP_BIN = path.resolve(process.cwd(), 'node_modules/@distube/yt-dlp/bin/yt-dlp.exe');

export class CustomYtDlpSong<T = unknown> extends Song<T> {
  public directStreamUrl?: string;

  constructor(plugin: PlayableExtractorPlugin, info: any, options: ResolveOptions<T> = {}) {
    super(
      {
        plugin,
        source: info.extractor || 'youtube',
        playFromSource: true,
        id: String(info.id || Date.now()),
        name: info.title || info.fulltitle || 'Unknown Title',
        url: info.webpage_url || info.original_url || info.url,
        isLive: Boolean(info.is_live),
        thumbnail: info.thumbnail || info.thumbnails?.[0]?.url,
        duration: info.is_live ? 0 : info.duration || 0,
        uploader: {
          name: info.uploader || info.channel,
          url: info.uploader_url || info.channel_url,
        },
        views: info.view_count,
        likes: info.like_count,
        dislikes: info.dislike_count,
        reposts: info.repost_count,
        ageRestricted: Boolean(info.age_limit) && info.age_limit >= 18,
      },
      options
    );
    this.directStreamUrl = info.url;
  }
}

export class CustomYtDlpPlugin extends PlayableExtractorPlugin {
  constructor() {
    super();
  }

  validate(): boolean {
    return true;
  }

  private executeYtDlp(target: string, noPlaylist: boolean = true): Promise<any> {
    return new Promise((resolve, reject) => {
      const args = [
        target,
        '--dump-single-json',
        '--no-warnings',
        '--prefer-free-formats',
        '--skip-download',
        '--simulate',
        '-f',
        'ba/ba*',
      ];

      if (noPlaylist) {
        args.push('--no-playlist');
      } else {
        args.push('--playlist-end', '20');
      }

      const proc = spawn(YTDLP_BIN, args, { windowsHide: true });
      let stdoutData = '';
      let stderrData = '';

      proc.stdout.on('data', (d) => {
        stdoutData += d.toString();
      });

      proc.stderr.on('data', (d) => {
        stderrData += d.toString();
      });

      proc.on('close', (code) => {
        if (code === 0 && stdoutData.trim()) {
          try {
            const parsed = JSON.parse(stdoutData.trim());
            resolve(parsed);
          } catch (err) {
            reject(new DisTubeError('YTDLP_ERROR', `Failed to parse yt-dlp JSON: ${err}`));
          }
        } else {
          reject(new DisTubeError('YTDLP_ERROR', stderrData.trim() || `yt-dlp exited with code ${code}`));
        }
      });

      proc.on('error', (err) => {
        reject(new DisTubeError('YTDLP_ERROR', `Failed to spawn yt-dlp: ${err.message}`));
      });
    });
  }

  async resolve<T>(url: string, options: ResolveOptions<T>): Promise<Song<T> | Playlist<T>> {
    // Strip automatic YouTube radio/mix parameters (e.g. list=RD..., list=UL...) that freeze scrapers
    let cleanUrl = url;
    if (cleanUrl.includes('list=RD') || cleanUrl.includes('list=UL') || cleanUrl.includes('list=LL')) {
      cleanUrl = cleanUrl
        .replace(/([?&])list=RD[^&]*/g, '')
        .replace(/([?&])list=UL[^&]*/g, '')
        .replace(/([?&])list=LL[^&]*/g, '');
      if (cleanUrl.endsWith('?') || cleanUrl.endsWith('&')) {
        cleanUrl = cleanUrl.slice(0, -1);
      }
    }

    const isHttp = cleanUrl.startsWith('http://') || cleanUrl.startsWith('https://');
    const isExplicitPlaylist =
      cleanUrl.includes('/playlist?') || cleanUrl.includes('&list=PL') || cleanUrl.includes('?list=PL');
    const target = isHttp ? cleanUrl : `ytsearch1:${cleanUrl}`;

    console.log(`[CustomYtDlpPlugin] Resolving target: "${target}" (noPlaylist: ${!isExplicitPlaylist})`);
    const info = await this.executeYtDlp(target, !isExplicitPlaylist);

    // If search results list or playlist
    if (info.entries && Array.isArray(info.entries)) {
      if (info.entries.length === 0) {
        throw new DisTubeError('YTDLP_ERROR', 'No search results found.');
      }
      // If single query search (ytsearch1:), return top song
      if (target.startsWith('ytsearch')) {
        return new CustomYtDlpSong(this, info.entries[0], options);
      }

      // Otherwise return as full playlist
      return new Playlist(
        {
          source: info.extractor || 'youtube',
          songs: info.entries.map((entry: any) => new CustomYtDlpSong(this, entry, options)),
          id: String(info.id || 'playlist'),
          name: info.title || 'Playlist',
          url: info.webpage_url || cleanUrl,
          thumbnail: info.thumbnails?.[0]?.url,
        },
        options
      );
    }

    return new CustomYtDlpSong(this, info, options);
  }

  async getStreamURL<T>(song: Song<T>): Promise<string> {
    const customSong = song as CustomYtDlpSong<T>;
    if (customSong.directStreamUrl) {
      return customSong.directStreamUrl;
    }

    console.log(`[CustomYtDlpPlugin] Extracting stream URL for: "${song.name || song.url}"`);
    const info = await this.executeYtDlp(song.url || song.name || '', true);
    if (info.url) {
      customSong.directStreamUrl = info.url;
      return info.url;
    }

    throw new DisTubeError('YTDLP_ERROR', 'Could not extract direct stream URL.');
  }

  getRelatedSongs(): any[] {
    return [];
  }
}
