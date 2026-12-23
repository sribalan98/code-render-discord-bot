import { Router, Request, Response } from 'express';
import {
  ChannelType,
  TextChannel,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  EmbedBuilder,
  AttachmentBuilder,
} from 'discord.js';
import { client } from '../../discord/bot.js';
import {
  getGuildSettings,
  updateGuildSettings,
  DEFAULT_BANNER_CONFIG,
} from '../../config/guildConfig.js';
import { generateWelcomeCard } from '../../discord/welcome/cardGenerator.js';

const router = Router();

// ==========================================
// 1. Bot Metadata & Server Discovery
// ==========================================

/**
 * GET /api/bot/info
 * Returns core bot status, identity, and statistics
 */
router.get('/bot/info', (_req: Request, res: Response) => {
  if (!client.isReady()) {
    res.status(503).json({ error: 'Bot is currently initializing' });
    return;
  }

  res.json({
    id: client.user.id,
    tag: client.user.tag,
    avatarUrl: client.user.displayAvatarURL({ extension: 'png', size: 256 }),
    guildCount: client.guilds.cache.size,
    uptime: client.uptime,
    inviteUrl: `https://discord.com/oauth2/authorize?client_id=${client.user.id}&permissions=8&scope=bot%20applications.commands`,
  });
});

/**
 * GET /api/bot/guilds
 * Returns list of guild IDs and metadata where the bot is installed
 */
router.get('/bot/guilds', (_req: Request, res: Response) => {
  if (!client.isReady()) {
    res.json([]);
    return;
  }

  const guilds = client.guilds.cache.map((guild) => ({
    id: guild.id,
    name: guild.name,
    icon: guild.iconURL({ extension: 'png', size: 128 }),
    memberCount: guild.memberCount,
  }));

  res.json(guilds);
});

// ==========================================
// 2. Guild Specific Data (Channels & Roles)
// ==========================================

/**
 * GET /api/guilds/:guildId/channels
 * Returns text channels and categories in the guild
 */
router.get('/guilds/:guildId/channels', async (req: Request, res: Response) => {
  const guildId = String(req.params.guildId);
  const guild = client.guilds.cache.get(guildId);

  if (!guild) {
    res.status(404).json({ error: 'Bot is not in this guild' });
    return;
  }

  try {
    const channels = await guild.channels.fetch();
    const result = channels
      .filter((c) => c !== null)
      .map((c) => ({
        id: c!.id,
        name: c!.name,
        type: c!.type,
        isText: c!.type === ChannelType.GuildText,
        isCategory: c!.type === ChannelType.GuildCategory,
        parentId: c!.parentId,
      }));

    res.json(result);
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to fetch guild channels', details: err.message });
  }
});

/**
 * GET /api/guilds/:guildId/roles
 * Returns assignable roles in the guild
 */
router.get('/guilds/:guildId/roles', async (req: Request, res: Response) => {
  const guildId = String(req.params.guildId);
  const guild = client.guilds.cache.get(guildId);

  if (!guild) {
    res.status(404).json({ error: 'Bot is not in this guild' });
    return;
  }

  try {
    const roles = await guild.roles.fetch();
    const sorted = roles
      .filter((r) => r.id !== guild.id && !r.managed) // Exclude @everyone and bot managed roles
      .sort((a, b) => b.position - a.position)
      .map((r) => ({
        id: r.id,
        name: r.name,
        color: r.hexColor,
        position: r.position,
      }));

    res.json(sorted);
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to fetch guild roles', details: err.message });
  }
});

// ==========================================
// 3. Guild Configuration CRUD
// ==========================================

/**
 * GET /api/guilds/:guildId/config
 * Retrieves full settings for a guild
 */
router.get('/guilds/:guildId/config', (req: Request, res: Response) => {
  const guildId = String(req.params.guildId);
  const settings = getGuildSettings(guildId);
  res.json(settings);
});

/**
 * POST /api/guilds/:guildId/config
 * Updates guild settings (Welcome, Auto-Roles, Tickets)
 */
router.post('/guilds/:guildId/config', (req: Request, res: Response) => {
  const guildId = String(req.params.guildId);
  const partial = req.body;

  try {
    const updated = updateGuildSettings(guildId, partial);
    res.json({ success: true, settings: updated });
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to save settings', details: err.message });
  }
});

// ==========================================
// 4. Welcome Banner Generator & Test Dispatcher
// ==========================================

/**
 * POST /api/guilds/:guildId/welcome/preview
 * Renders a test banner image on-the-fly and streams PNG buffer back
 */
router.post('/guilds/:guildId/welcome/preview', async (req: Request, res: Response) => {
  const guildId = String(req.params.guildId);
  const guild = client.guilds.cache.get(guildId);

  const bannerConfig = req.body.banner || DEFAULT_BANNER_CONFIG;
  const username = req.body.username || 'SampleUser#0001';
  const avatarUrl =
    req.body.avatarUrl ||
    'https://cdn.discordapp.com/embed/avatars/0.png';
  const memberCount = req.body.memberCount || (guild ? guild.memberCount : 42);
  const guildName = req.body.guildName || (guild ? guild.name : 'Code Render Server');

  try {
    const buffer = await generateWelcomeCard({
      username,
      avatarUrl,
      guildName,
      memberCount,
      config: bannerConfig,
    });

    res.setHeader('Content-Type', 'image/png');
    res.setHeader('Cache-Control', 'no-cache, no-store');
    res.send(buffer);
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to generate preview image', details: err.message });
  }
});

/**
 * POST /api/guilds/:guildId/welcome/test
 * Sends a live test welcome embed + banner image directly to the configured welcome channel
 */
router.post('/guilds/:guildId/welcome/test', async (req: Request, res: Response) => {
  const guildId = String(req.params.guildId);
  const guild = client.guilds.cache.get(guildId);

  if (!guild) {
    res.status(404).json({ error: 'Bot is not in this guild' });
    return;
  }

  const settings = getGuildSettings(guildId);
  const channelId = req.body.channelId || settings.welcome.channelId;

  if (!channelId) {
    res.status(400).json({ error: 'No welcome channel specified or configured' });
    return;
  }

  try {
    const channel = await guild.channels.fetch(channelId);
    if (!channel || !channel.isTextBased()) {
      res.status(400).json({ error: 'Target channel is not a valid text channel' });
      return;
    }

    const testMemberCount = guild.memberCount;
    const testUsername = client.user?.username || 'TestMember';
    const testAvatar = client.user?.displayAvatarURL({ extension: 'png', size: 512 }) || '';

    const files: AttachmentBuilder[] = [];
    const bannerCfg = settings.welcome.banner || DEFAULT_BANNER_CONFIG;

    if (bannerCfg.enabled) {
      const cardBuffer = await generateWelcomeCard({
        username: testUsername,
        avatarUrl: testAvatar,
        guildName: guild.name,
        memberCount: testMemberCount,
        config: bannerCfg,
      });
      files.push(new AttachmentBuilder(cardBuffer, { name: 'welcome-banner.png' }));
    }

    const embed = new EmbedBuilder()
      .setColor(settings.welcome.color || 0x5865f2)
      .setTitle(`🧪 [TEST] Welcome to ${guild.name}!`)
      .setDescription(
        (settings.welcome.message || 'Welcome to **{server}**, {user}! You are member #{memberCount}.')
          .replace(/{user}/g, `<@${client.user?.id}>`)
          .replace(/{username}/g, testUsername)
          .replace(/{server}/g, guild.name)
          .replace(/{memberCount}/g, testMemberCount.toString())
      )
      .setThumbnail(testAvatar)
      .setFooter({ text: `${guild.name} • Test Welcome Preview` })
      .setTimestamp();

    if (files.length > 0) {
      embed.setImage('attachment://welcome-banner.png');
    }

    await (channel as TextChannel).send({
      content: `🔔 **Test Welcome Broadcast** (Triggered from Web Dashboard)`,
      embeds: [embed],
      files,
    });

    res.json({ success: true, message: `Test welcome message sent to #${channel.name}` });
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to dispatch test welcome message', details: err.message });
  }
});

// ==========================================
// 5. Ticket System Panel Deployment
// ==========================================

/**
 * POST /api/guilds/:guildId/tickets/deploy-panel
 * Posts the interactive "Create Ticket" embed panel into the target channel
 */
router.post('/guilds/:guildId/tickets/deploy-panel', async (req: Request, res: Response) => {
  const guildId = String(req.params.guildId);
  const guild = client.guilds.cache.get(guildId);

  if (!guild) {
    res.status(404).json({ error: 'Bot is not in this guild' });
    return;
  }

  const { channelId, categoryId, supportRoleId, title, description } = req.body;

  if (!channelId) {
    res.status(400).json({ error: 'Target panel channelId is required' });
    return;
  }

  try {
    const targetChannel = await guild.channels.fetch(channelId);
    if (!targetChannel || !targetChannel.isTextBased()) {
      res.status(400).json({ error: 'Target channel is not a valid text channel' });
      return;
    }

    // Save ticket configuration
    updateGuildSettings(guildId, {
      tickets: {
        enabled: true,
        panelChannelId: channelId,
        categoryId: categoryId || undefined,
        supportRoleId: supportRoleId || undefined,
        ticketCounter: getGuildSettings(guildId).tickets.ticketCounter || 0,
      },
    });

    const panelTitle = title || '🎫 Need Support? Open a Ticket!';
    const panelDesc =
      description ||
      'Click the button below to open a private ticket. A dedicated channel will be created between you and our support team.';

    const row = new ActionRowBuilder<ButtonBuilder>().addComponents(
      new ButtonBuilder()
        .setCustomId('ticket_create')
        .setLabel('Create Ticket')
        .setStyle(ButtonStyle.Primary)
        .setEmoji('📩')
    );

    const panelEmbed = new EmbedBuilder()
      .setColor(0x5865f2)
      .setTitle(panelTitle)
      .setDescription(panelDesc)
      .addFields(
        {
          name: '🛡️ Support Team',
          value: supportRoleId ? `<@&${supportRoleId}>` : 'Server Administrators',
          inline: true,
        },
        {
          name: '🔒 Confidentiality',
          value: 'Tickets are private and only visible to you and authorized staff.',
          inline: true,
        }
      )
      .setFooter({ text: `${guild.name} • Official Support Desk` })
      .setTimestamp();

    await (targetChannel as TextChannel).send({
      embeds: [panelEmbed],
      components: [row],
    });

    res.json({
      success: true,
      message: `Ticket panel successfully deployed to #${targetChannel.name}!`,
    });
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to deploy ticket panel', details: err.message });
  }
});

export default router;
