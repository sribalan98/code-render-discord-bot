import { ENV } from './config/env.js';
import { initDiscordBot } from './discord/bot.js';

console.log('====================================================');
console.log('🚀 Launching Multi-Server Modular Discord Bot Suite');
console.log('⚡ Running Native In-Discord Interactive Dashboard');
console.log('====================================================');

// Initialize Discord Bot Client
initDiscordBot(ENV.DISCORD_TOKEN);
