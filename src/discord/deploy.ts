import { REST, Routes } from 'discord.js';
import { getAllCommandsData } from './commands/index.js';
import { ENV } from '../config/env.js';

export async function deployCommands(): Promise<void> {
  if (!ENV.DISCORD_TOKEN || !ENV.CLIENT_ID) {
    console.error('Cannot deploy commands: DISCORD_TOKEN or CLIENT_ID is missing.');
    return;
  }

  const rest = new REST({ version: '10' }).setToken(ENV.DISCORD_TOKEN);
  const commandsData = getAllCommandsData();

  console.log(`Started refreshing ${commandsData.length} application (/) commands.`);

  try {
    // 1. If GUILD_ID is provided, register directly to that guild for instantaneous updates
    if (ENV.GUILD_ID) {
      await rest.put(
        Routes.applicationGuildCommands(ENV.CLIENT_ID, ENV.GUILD_ID),
        { body: commandsData }
      );
      console.log(`✅ Successfully deployed ${commandsData.length} commands to primary guild (${ENV.GUILD_ID})!`);
    }

    // 2. Also register globally so commands propagate to all current and future servers
    await rest.put(
      Routes.applicationCommands(ENV.CLIENT_ID),
      { body: commandsData }
    );
    console.log(`✅ Successfully deployed ${commandsData.length} global application commands across all servers!`);
  } catch (error) {
    console.error('Error deploying application commands:', error);
  }
}
