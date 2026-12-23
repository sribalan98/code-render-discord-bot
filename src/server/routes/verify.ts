import { Router, Request, Response } from 'express';
import { client } from '../../discord/bot.js';
import { Role } from 'discord.js';

const router = Router();
let count = 0;

// GET /api/verify-member?userId=...&guildId=...
router.get('/verify-member', async (req: Request, res: Response): Promise<void> => {
  const userId = req.query.userId as string;
  const guildId = (req.query.guildId as string) || process.env.GUILD_ID;

  if (!userId) {
    res.status(400).json({
      isMember: false,
      message: 'userId query parameter is required',
    });
    return;
  }

  console.log('Member verification request:', { userId, guildId, count: ++count });

  if (!guildId) {
    res.status(400).json({
      isMember: false,
      message: 'guildId query parameter or GUILD_ID environment variable is required',
    });
    return;
  }

  try {
    const guild = await client.guilds.fetch(guildId);
    if (!guild) {
      res.status(404).json({
        isMember: false,
        message: 'Bot is not in the specified server',
      });
      return;
    }

    const member = await guild.members.fetch(userId);
    res.json({
      isMember: true,
      guildId: guild.id,
      guildName: guild.name,
      userId: member.id,
      username: member.user.username,
      roles: member.roles.cache.map((r: Role) => r.name),
    });
  } catch (error) {
    res.json({
      isMember: false,
      message: 'User is not in the server',
    });
  }
});

export default router;
