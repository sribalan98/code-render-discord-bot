import { GuildMember, ButtonInteraction, PermissionsBitField } from 'discord.js';
import { getGuildSettings } from '../../config/guildConfig.js';

export async function handleAutoRoleOnJoin(member: GuildMember): Promise<void> {
  const settings = getGuildSettings(member.guild.id);
  if (!settings.autoRole.enabled || settings.autoRole.roleIds.length === 0) return;

  const botMember = member.guild.members.me;
  if (!botMember || !botMember.permissions.has(PermissionsBitField.Flags.ManageRoles)) {
    console.warn(`Cannot grant auto-roles in ${member.guild.name}: Missing ManageRoles permission.`);
    return;
  }

  const validRoles = settings.autoRole.roleIds.filter((roleId) => {
    const role = member.guild.roles.cache.get(roleId);
    return role && role.position < botMember.roles.highest.position;
  });

  if (validRoles.length > 0) {
    try {
      await member.roles.add(validRoles, 'Automatic join role assignment');
    } catch (err) {
      console.error(`Failed to assign auto-roles in guild ${member.guild.id}:`, err);
    }
  }
}

export async function handleRoleButtonInteraction(interaction: ButtonInteraction): Promise<boolean> {
  if (!interaction.customId.startsWith('btn_role_toggle:')) return false;

  const roleId = interaction.customId.split(':')[1];
  const guild = interaction.guild;
  if (!guild) {
    await interaction.reply({ content: 'Role assignments must be done in a server.', ephemeral: true });
    return true;
  }

  const member = await guild.members.fetch(interaction.user.id).catch(() => null);
  if (!member) {
    await interaction.reply({ content: 'Could not fetch your server profile.', ephemeral: true });
    return true;
  }

  const role = guild.roles.cache.get(roleId);
  if (!role) {
    await interaction.reply({ content: '❌ Role not found on this server.', ephemeral: true });
    return true;
  }

  const botMember = guild.members.me;
  if (!botMember || !botMember.permissions.has(PermissionsBitField.Flags.ManageRoles) || role.position >= botMember.roles.highest.position) {
    await interaction.reply({
      content: '❌ The bot cannot assign this role. Please ensure the bot has "Manage Roles" and its role is above the target role.',
      ephemeral: true,
    });
    return true;
  }

  try {
    if (member.roles.cache.has(roleId)) {
      await member.roles.remove(roleId, 'Self-service button role removal');
      await interaction.reply({ content: `➖ Removed the **${role.name}** role.`, ephemeral: true });
    } else {
      await member.roles.add(roleId, 'Self-service button role addition');
      await interaction.reply({ content: `➕ Added the **${role.name}** role!`, ephemeral: true });
    }
  } catch (err) {
    console.error('Failed to toggle role via button:', err);
    await interaction.reply({ content: '❌ Failed to update your roles. Please contact an admin.', ephemeral: true });
  }

  return true;
}
