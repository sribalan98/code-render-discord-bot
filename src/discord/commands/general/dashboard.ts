import {
  SlashCommandBuilder,
  PermissionsBitField,
  ChatInputCommandInteraction,
  GuildMember,
} from 'discord.js';
import { Command } from '../../types/command.js';
import {
  openDashboardModal,
  buildDashboardPayload,
  checkDashboardPermission,
} from '../../dashboard/dashboardHandler.js';

export const dashboardCommand: Command = {
  data: new SlashCommandBuilder()
    .setName('dashboard')
    .setDescription('Open the native Discord settings modal panel directly on your screen')
    .setDefaultMemberPermissions(PermissionsBitField.Flags.ManageGuild)
    .addStringOption((opt) =>
      opt
        .setName('section')
        .setDescription('Specific settings modal to open')
        .setRequired(false)
        .addChoices(
          { name: 'Master Settings (All)', value: 'master' },
          { name: 'Welcome & Greetings', value: 'welcome' },
          { name: 'Auto-Roles', value: 'autorole' },
          { name: 'Support Tickets', value: 'tickets' }
        )
    ),
  async execute(interaction: ChatInputCommandInteraction) {
    const guild = interaction.guild;
    if (!guild) {
      await interaction.reply({
        content: '❌ This command can only be used inside a Discord server.',
        ephemeral: true,
      });
      return;
    }

    if (!checkDashboardPermission(interaction.member as GuildMember)) {
      await interaction.reply({
        content: '❌ You need **Manage Server** or **Administrator** permissions to access the Dashboard.',
        ephemeral: true,
      });
      return;
    }

    const section = interaction.options.getString('section') || 'master';
    await openDashboardModal(interaction, section);
  },
};

export const settingsCommand: Command = {
  data: new SlashCommandBuilder()
    .setName('settings')
    .setDescription('Open the native Discord configuration modal panel')
    .setDefaultMemberPermissions(PermissionsBitField.Flags.ManageGuild)
    .addStringOption((opt) =>
      opt
        .setName('section')
        .setDescription('Specific settings modal to open')
        .setRequired(false)
        .addChoices(
          { name: 'Master Settings (All)', value: 'master' },
          { name: 'Welcome & Greetings', value: 'welcome' },
          { name: 'Auto-Roles', value: 'autorole' },
          { name: 'Support Tickets', value: 'tickets' }
        )
    ),
  async execute(interaction: ChatInputCommandInteraction) {
    await dashboardCommand.execute(interaction);
  },
};

export const panelCommand: Command = {
  data: new SlashCommandBuilder()
    .setName('panel')
    .setDescription('Display the interactive server control embed with menus and buttons')
    .setDefaultMemberPermissions(PermissionsBitField.Flags.ManageGuild),
  async execute(interaction: ChatInputCommandInteraction) {
    const guild = interaction.guild;
    if (!guild) {
      await interaction.reply({
        content: '❌ This command can only be used inside a Discord server.',
        ephemeral: true,
      });
      return;
    }

    if (!checkDashboardPermission(interaction.member as GuildMember)) {
      await interaction.reply({
        content: '❌ You need **Manage Server** or **Administrator** permissions to access the Panel.',
        ephemeral: true,
      });
      return;
    }

    const payload = await buildDashboardPayload(guild, 'overview');
    await interaction.reply({
      ...payload,
      ephemeral: true,
    });
  },
};
