import {
  SlashCommandBuilder,
  PermissionsBitField,
  EmbedBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  Role,
  TextChannel,
} from 'discord.js';
import { Command } from '../../types/command.js';

export const rolepanelCommand: Command = {
  data: new SlashCommandBuilder()
    .setName('role-panel')
    .setDescription('Create an interactive button role menu for self-service role assignment')
    .setDefaultMemberPermissions(PermissionsBitField.Flags.ManageRoles)
    .addStringOption((option) =>
      option.setName('title').setDescription('Title of the role menu embed').setRequired(true)
    )
    .addStringOption((option) =>
      option.setName('description').setDescription('Description/instructions for members').setRequired(true)
    )
    .addRoleOption((option) =>
      option.setName('role1').setDescription('First selectable role').setRequired(true)
    )
    .addRoleOption((option) =>
      option.setName('role2').setDescription('Second selectable role').setRequired(false)
    )
    .addRoleOption((option) =>
      option.setName('role3').setDescription('Third selectable role').setRequired(false)
    )
    .addRoleOption((option) =>
      option.setName('role4').setDescription('Fourth selectable role').setRequired(false)
    )
    .addRoleOption((option) =>
      option.setName('role5').setDescription('Fifth selectable role').setRequired(false)
    ),
  async execute(interaction) {
    const title = interaction.options.getString('title', true);
    const description = interaction.options.getString('description', true);

    const roles: Role[] = [];
    for (let i = 1; i <= 5; i++) {
      const r = interaction.options.getRole(`role${i}`);
      if (r && r instanceof Role) {
        roles.push(r);
      }
    }

    if (roles.length === 0) {
      await interaction.reply({ content: '❌ You must specify at least one valid role.', ephemeral: true });
      return;
    }

    const row = new ActionRowBuilder<ButtonBuilder>();
    const roleListText: string[] = [];

    roles.forEach((role) => {
      row.addComponents(
        new ButtonBuilder()
          .setCustomId(`btn_role_toggle:${role.id}`)
          .setLabel(role.name)
          .setStyle(ButtonStyle.Primary)
      );
      roleListText.push(`• <@&${role.id}>`);
    });

    const embed = new EmbedBuilder()
      .setColor(0x5865f2)
      .setTitle(`🎭 ${title}`)
      .setDescription(`${description}\n\n**Available Roles:**\n${roleListText.join('\n')}`)
      .setFooter({ text: 'Click a button below to get or remove the role' })
      .setTimestamp();

    if (interaction.channel && 'send' in interaction.channel) {
      await (interaction.channel as TextChannel).send({ embeds: [embed], components: [row] });
      await interaction.reply({ content: '✅ Role menu published in this channel!', ephemeral: true });
    } else {
      await interaction.reply({ content: '❌ Cannot send message to this channel type.', ephemeral: true });
    }
  },
};
