# 🤖 Multi-Server Discord Bot Suite

A production-grade, modular Discord bot built with **Discord.js v14**, **TypeScript**, and **DisTube v5**, engineered for seamless multi-server operation with complete per-server configuration isolation.

---

## 🌟 Key Features

### 1. 🌐 Multi-Server Isolation (`src/config/guildConfig.ts`)
- Operates across any number of Discord servers independently.
- Persistent JSON-backed storage with atomic writes and memory caching (`data/guilds.json`).
- Each guild manages its own welcome messages, auto-roles, and ticket categories without cross-server pollution.

### 2. 🎵 High-Fidelity Music & Voice Chat (`src/discord/music/`)
- Powered by **DisTube v5** with multi-source fallback plugins:
  - **YouTube** (`@distube/youtube`)
  - **yt-dlp Engine** (`@distube/yt-dlp`) to bypass 403 blocks
  - **SoundCloud** (`@distube/soundcloud`)
  - **Spotify** (`@distube/spotify`)
- **Interactive Music Controls**: Rich now-playing embed with real-time buttons (`⏯️ Pause/Resume`, `⏭️ Skip`, `⏹️ Stop`, `📜 Queue`).
- **Slash Commands**:
  - `/play <query|url>` — Stream audio from YouTube, SoundCloud, Spotify, or keyword search.
  - `/play-247 [language] [actor] [music_director]` — 24/7 Continuous endless radio (Zero Spotify API key needed).
  - `/stop-247` — Stop active 24/7 radio station and clear queue.
  - `/pause` & `/resume` — Toggle audio playback.
  - `/skip` — Skip to the next track.
  - `/stop` — Stop playback, clear the queue, and disconnect.
  - `/queue` — Display paginated server playlist.
  - `/nowplaying` — Live track information with graphical playback progress bar.
  - `/volume <1-100>` — Real-time audio volume adjustment.
  - `/loop <off|song|queue>` — Repeat controls.
  - `/join` & `/leave` — Voice channel connection control.

### 3. 👋 Welcome Greetings System (`src/discord/welcome/`)
- Per-server customizable welcome channels and embeds.
- Template variables: `{user}`, `{username}`, `{server}`, `{memberCount}`.
- Optional direct message (DM) delivery for new members.
- **Slash Commands**:
  - `/set-welcome [channel] [message] [enabled] [send_dm]` — Configure greeting channel and template.
  - `/test-welcome` — Preview the welcome message banner for the server.

### 4. 🛡️ Auto-Roles & Self-Service Role Panels (`src/discord/autorole/`)
- **Join Roles**: Automatically grants roles when new members join.
- **Interactive Button Menus (`/role-panel`)**: Deploys click-to-assign buttons so members can self-manage roles without bot latency or reaction delay.
- **Slash Commands**:
  - `/set-autorole <action> [role]` — Add/remove/view join auto-roles.
  - `/role-panel <title> <description> <role1> [role2]...` — Deploy clickable role selection boards.

### 5. 🎫 Support Ticket Engine (`src/discord/tickets/`)
- Dedicated ticket creation panels with persistent `📩 Create Ticket` buttons.
- Generates private channels (`ticket-0001`, `ticket-0002`) with strict permission overwrites (visible only to the creator, bot, and configured support role).
- **Ticket Controls**:
  - `🔒 Close Ticket` — Confirms closure, generates a complete text transcript, sends it to the ticket owner, and deletes the channel after a 5-second countdown.
  - `🙋 Claim Ticket` — Marks the ticket as handled by a specific staff member.
- **Slash Commands**:
  - `/setup-tickets <channel> [category] [support_role] [title] [description]` — Deploy the ticket panel.
  - `/ticket-close` — Close active ticket directly from within the channel.

### 6. ⚙️ Utilities & General Commands (`src/discord/commands/general/`)
- `/ping` — WebSocket & roundtrip latency monitor.
- `/help` — Categorized interactive command directory.
- `/serverinfo` — Server metrics and active bot features summary.

### 7. 🔌 Integrated Express API (`src/server/`)
- High-performance REST API running alongside the bot on port `3001`.
- `GET /api/verify-member?userId=<ID>&guildId=<ID>` — Validates member presence and roles across any server.

---

## 🚀 Quick Start Guide

### 1. Requirements
- **Node.js**: v18.0.0 or higher (v24+ supported)
- **Discord Bot Token & Client ID** from the [Discord Developer Portal](https://discord.com/developers/applications).

### 2. Configure Environment (`.env`)
```env
DISCORD_TOKEN=your_bot_token_here
CLIENT_ID=your_client_application_id
GUILD_ID=optional_primary_dev_guild_id
PORT=3001
```

> [!IMPORTANT]
> **Privileged Gateway Intents**: In the Discord Developer Portal under your application's **Bot** tab, ensure you enable:
> 1. **Presence Intent**
> 2. **Server Members Intent** (Mandatory for Welcome & Auto-Roles)
> 3. **Message Content Intent**

### 3. Build & Run
```bash
# Compile TypeScript to JavaScript
npm run build

# Start bot in production
npm start

# Or run with live auto-reload for development
npm run dev
```

---

## 🔒 Bot Invite Permissions
To allow the bot to manage tickets, assign roles, and play music across servers, generate an invite URL with the following permissions:
- `Manage Roles`
- `Manage Channels`
- `Send Messages`
- `Embed Links`
- `Attach Files`
- `Read Message History`
- `Connect` & `Speak` (Voice permissions)
- *Recommended: `Administrator` for hassle-free server administration.*
