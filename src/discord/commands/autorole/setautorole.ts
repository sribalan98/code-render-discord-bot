import {
  SlashCommandBuilder,
  PermissionsBitField,
  EmbedBuilder,
} from 'discord.js';
import { Command } from '../../types/command.js';
import { getGuildSettings, updateGuildSettings } from '../../../config/guildConfig.js';

export const setautoroleCommand: Command = {
  data: new SlashCommandBuilder()
    .setName('set-autorole')
    .setDescription('Configure roles automatically granted to users upon joining')
    .setDefaultMemberPermissions(PermissionsBitField.Flags.ManageRoles)
    .addStringOption((option) =>
      option
        .setName('action')
        .setDescription('Action to perform')
        .setRequired(true)
        .addChoices(
          { name: 'Add Role', value: 'add' },
          { name: 'Remove Role', value: 'remove' },
          { name: 'View Configured Roles', value: 'view' },
          { name: 'Enable System', value: 'enable' },
          { name: 'Disable System', value: 'disable' }
        )
    )
    .addRoleOption((option) =>
      option
        .setName('role')
        .setDescription('The role to add or remove from the auto-assignment list')
        .setRequired(false)
    ),
  async execute(interaction) {
    const guild = interaction.guild;
    if (!guild) {
      await interaction.reply({ content: 'This command can only be used in a server.', ephemeral: true });
      return;
    }

    const action = interaction.options.getString('action', true);
    const role = interaction.options.getRole('role');
    const settings = getGuildSettings(guild.id);

    let roleIds = [...settings.autoRole.roleIds];
    let enabled = settings.autoRole.enabled;
    let message = '';

    if (action === 'enable') {
      enabled = true;
      message = '🟢 Auto-role assignment has been **enabled**.';
    } else if (action === 'disable') {
      enabled = false;
      message = '🔴 Auto-role assignment has been **disabled**.';
    } else if (action === 'add') {
      if (!role) {
        await interaction.reply({ content: '❌ You must specify a role to add.', ephemeral: true });
        return;
      }
      if (roleIds.includes(role.id)) {
        await interaction.reply({ content: `⚠️ Role <@&${role.id}> is already in the auto-role list.`, ephemeral: true });
        return;
      }
      roleIds.push(role.id);
      enabled = true;
      message = `✅ Added <@&${role.id}> to the join auto-roles.`;
    } else if (action === 'remove') {
      if (!role) {
        await interaction.reply({ content: '❌ You must specify a role to remove.', ephemeral: true });
        return;
      }
      roleIds = roleIds.filter((id) => id !== role.id);
      message = `🗑️ Removed <@&${role.id}> from the join auto-roles.`;
    }

    const updated = updateGuildSettings(guild.id, {
      autoRole: {
        enabled,
        roleIds,
      },
    });

    const rolesDisplay =
      updated.autoRole.roleIds.length > 0
        ? updated.autoRole.roleIds.map((id) => `<@&${id}>`).join(', ')
        : '*No auto-roles configured*';

    const embed = new EmbedBuilder()
      .setColor(0x5865f2)
      .setTitle('🛡️ Join Auto-Role Settings')
      .setDescription(message || 'Current auto-role status:')
      .addFields(
        { name: 'Status', value: updated.autoRole.enabled ? '🟢 Enabled' : '🔴 Disabled', inline: true },
        { name: 'Configured Roles', value: rolesDisplay, inline: false }
      )
      .setFooter({ text: 'Ensure the bot has "Manage Roles" and is higher in hierarchy than these roles.' })
      .setTimestamp();

    await interaction.reply({ embeds: [embed] });
  },
};
