import {
  Client,
  GatewayIntentBits,
  Events,
  ActivityType,
  ChatInputCommandInteraction,
  Interaction,
  GuildMember,
} from 'discord.js';
import { commands } from './commands/index.js';
import { getDisTube, handleMusicButton } from './music/player.js';
import { handleRadioButton } from './music/radio247.js';
import { handleWelcome } from './welcome/welcomeHandler.js';
import { handleAutoRoleOnJoin, handleRoleButtonInteraction } from './autorole/autoRoleHandler.js';
import { handleTicketButtonInteraction } from './tickets/ticketHandler.js';
import {
  handleDashboardButtonInteraction,
  handleDashboardSelectInteraction,
  handleDashboardModalSubmit,
} from './dashboard/dashboardHandler.js';
import { deployCommands } from './deploy.js';

export const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMembers,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
    GatewayIntentBits.GuildVoiceStates,
    GatewayIntentBits.GuildMessageReactions,
  ],
});

export function initDiscordBot(token: string | undefined): void {
  // 1. Ready event
  client.once(Events.ClientReady, async (readyClient) => {
    console.log(`🤖 Logged in as ${readyClient.user.tag}!`);
    console.log(`🌐 Operating across ${readyClient.guilds.cache.size} server(s).`);

    // Set bot status
    readyClient.user.setActivity({
      name: '/help | Multi-Server Music & Tickets',
      type: ActivityType.Custom,
      state: 'Serving multiple servers with Music, Tickets & Auto-Roles',
    });

    // Initialize DisTube music engine
    getDisTube(client);

    // Deploy slash commands globally
    deployCommands().catch((err) => console.error('Failed to auto-deploy commands on ready:', err));
  });

  // 2. Interaction handler (Slash Commands & Component Buttons)
  client.on(Events.InteractionCreate, async (interaction: Interaction) => {
    try {
      if (interaction.isChatInputCommand()) {
        const cmd = commands.get(interaction.commandName);
        if (!cmd) {
          await interaction.reply({ content: 'Unknown command.', ephemeral: true });
          return;
        }

        try {
          await cmd.execute(interaction as ChatInputCommandInteraction);
        } catch (err) {
          console.error(`Error executing command /${interaction.commandName}:`, err);
          const replyPayload = {
            content: '❌ There was an unexpected error executing this command!',
            ephemeral: true,
          };
          if (interaction.deferred || interaction.replied) {
            await interaction.followUp(replyPayload).catch(() => {});
          } else {
            await interaction.reply(replyPayload).catch(() => {});
          }
        }
        return;
      }

      if (interaction.isButton()) {
        // Route button to appropriate system
        if (await handleDashboardButtonInteraction(interaction)) return;
        if (await handleRadioButton(interaction)) return;
        if (await handleMusicButton(interaction)) return;
        if (await handleRoleButtonInteraction(interaction)) return;
        if (await handleTicketButtonInteraction(interaction)) return;
      }

      if (
        interaction.isStringSelectMenu() ||
        interaction.isChannelSelectMenu() ||
        interaction.isRoleSelectMenu()
      ) {
        if (await handleDashboardSelectInteraction(interaction)) return;
      }

      if (interaction.isModalSubmit()) {
        if (await handleDashboardModalSubmit(interaction)) return;
      }
    } catch (err) {
      console.error('Unhandled interaction error:', err);
    }
  });

  // 3. Member Join event (Welcome & Auto-roles)
  client.on(Events.GuildMemberAdd, async (member: GuildMember) => {
    try {
      // Execute welcome greeting
      await handleWelcome(member);
      // Execute join auto-role assignment
      await handleAutoRoleOnJoin(member);
    } catch (err) {
      console.error(`Error handling GuildMemberAdd for ${member.user.tag}:`, err);
    }
  });

  // 4. Fallback text commands (e.g. !ping)
  client.on(Events.MessageCreate, async (message) => {
    if (message.author.bot) return;

    if (message.content.toLowerCase() === '!ping') {
      await message.reply(`🏓 Pong! Latency: \`${client.ws.ping}ms\`. Use \`/help\` for modern slash commands.`);
    }
  });

  if (!token) {
    console.error('❌ Error: DISCORD_TOKEN is missing in environment variables (.env)');
  } else {
    client.login(token);
  }
}
