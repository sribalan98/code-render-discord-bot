import { Collection } from 'discord.js';
import { Command } from '../types/command.js';

// General
import { pingCommand } from './general/ping.js';
import { helpCommand } from './general/help.js';
import { serverinfoCommand } from './general/serverinfo.js';
import { dashboardCommand, settingsCommand, panelCommand } from './general/dashboard.js';

// Welcome
import { setwelcomeCommand } from './welcome/setwelcome.js';
import { testwelcomeCommand, testwelcomeAliasCommand } from './welcome/testwelcome.js';

// Auto-roles
import { setautoroleCommand } from './autorole/setautorole.js';
import { rolepanelCommand } from './autorole/rolepanel.js';

// Tickets
import { setupticketsCommand } from './tickets/setuptickets.js';
import { ticketcloseCommand } from './tickets/ticketclose.js';

// Music
import { playCommand } from './music/play.js';
import { pauseCommand } from './music/pause.js';
import { resumeCommand } from './music/resume.js';
import { skipCommand } from './music/skip.js';
import { stopCommand } from './music/stop.js';
import { queueCommand } from './music/queue.js';
import { nowplayingCommand } from './music/nowplaying.js';
import { volumeCommand } from './music/volume.js';
import { loopCommand } from './music/loop.js';
import { joinCommand, leaveCommand } from './music/voicecontrols.js';
import { play247Command, stop247Command } from './music/play247.js';

export const commands = new Collection<string, Command>();

const commandList: Command[] = [
  // General
  pingCommand,
  helpCommand,
  serverinfoCommand,
  dashboardCommand,
  settingsCommand,
  panelCommand,

  // Welcome
  setwelcomeCommand,
  testwelcomeCommand,
  testwelcomeAliasCommand,

  // Auto-role
  setautoroleCommand,
  rolepanelCommand,

  // Tickets
  setupticketsCommand,
  ticketcloseCommand,

  // Music
  playCommand,
  play247Command,
  stop247Command,
  pauseCommand,
  resumeCommand,
  skipCommand,
  stopCommand,
  queueCommand,
  nowplayingCommand,
  volumeCommand,
  loopCommand,
  joinCommand,
  leaveCommand,
];

for (const cmd of commandList) {
  commands.set(cmd.data.name, cmd);
}

export function getAllCommandsData() {
  return commandList.map((cmd) => cmd.data.toJSON());
}
