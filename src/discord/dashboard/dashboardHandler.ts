import {
  Guild,
  GuildMember,
  EmbedBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  StringSelectMenuBuilder,
  StringSelectMenuOptionBuilder,
  ChannelSelectMenuBuilder,
  RoleSelectMenuBuilder,
  ChannelType,
  PermissionsBitField,
  ButtonInteraction,
  StringSelectMenuInteraction,
  ChannelSelectMenuInteraction,
  RoleSelectMenuInteraction,
  ModalSubmitInteraction,
  ModalBuilder,
  LabelBuilder,
  TextInputBuilder,
  TextInputStyle,
  TextChannel,
  AttachmentBuilder,
  ChatInputCommandInteraction,
} from 'discord.js';
import {
  getGuildSettings,
  updateGuildSettings,
  DEFAULT_BANNER_CONFIG,
} from '../../config/guildConfig.js';
import { formatWelcomeString } from '../welcome/welcomeHandler.js';
import { generateWelcomeCard } from '../welcome/cardGenerator.js';
import { getDisTube } from '../music/player.js';
import { activeRadioSessions, stopRadio } from '../music/radio247.js';

export function checkDashboardPermission(member: GuildMember | null): boolean {
  if (!member) return false;
  return (
    member.permissions.has(PermissionsBitField.Flags.Administrator) ||
    member.permissions.has(PermissionsBitField.Flags.ManageGuild)
  );
}

// Safely extract string select values from modal submission
export function safeGetStringSelect(
  interaction: ModalSubmitInteraction,
  customId: string
): string[] {
  try {
    return [...(interaction.fields.getStringSelectValues(customId) || [])];
  } catch {
    return [];
  }
}

// Safely extract role IDs from role select inside modal
export function safeGetSelectedRoles(
  interaction: ModalSubmitInteraction,
  customId: string
): string[] {
  try {
    const col = interaction.fields.getSelectedRoles(customId);
    return col ? Array.from(col.keys()) : [];
  } catch {
    return [];
  }
}

// Safely extract channel IDs from channel select inside modal
export function safeGetSelectedChannels(
  interaction: ModalSubmitInteraction,
  customId: string
): string[] {
  try {
    const col = interaction.fields.getSelectedChannels(customId);
    return col ? Array.from(col.keys()) : [];
  } catch {
    return [];
  }
}

// Safely extract text input value from modal
export function safeGetTextInput(
  interaction: ModalSubmitInteraction,
  customId: string
): string {
  try {
    return interaction.fields.getTextInputValue(customId) || '';
  } catch {
    return '';
  }
}

// Opens the Advanced Discord Modal with native dropdowns and multi-select
export async function openDashboardModal(
  interaction: ChatInputCommandInteraction,
  section: string = 'master'
): Promise<void> {
  const guild = interaction.guild;
  if (!guild) return;

  const settings = getGuildSettings(guild.id);

  if (section === 'welcome') {
    const modal = new ModalBuilder()
      .setCustomId('dash_modal_welcome')
      .setTitle('👋 Welcome Settings Modal');

    // 1. Status Dropdown
    const statusSelect = new StringSelectMenuBuilder()
      .setCustomId('welcome_status')
      .setPlaceholder('Select Welcome System Status')
      .addOptions([
        new StringSelectMenuOptionBuilder()
          .setLabel('🟢 Enabled')
          .setDescription('Send greetings when new members join')
          .setValue('true')
          .setDefault(settings.welcome.enabled),
        new StringSelectMenuOptionBuilder()
          .setLabel('🔴 Disabled')
          .setDescription('Turn off welcome greeting system')
          .setValue('false')
          .setDefault(!settings.welcome.enabled),
      ]);
    const statusLabel = new LabelBuilder()
      .setLabel('Welcome System Status')
      .setDescription('Turn join greetings on or off')
      .setStringSelectMenuComponent(statusSelect);

    // 2. Channel Picker Dropdown
    const channelSelect = new ChannelSelectMenuBuilder()
      .setCustomId('welcome_channel')
      .setPlaceholder('Choose Welcome Channel...')
      .setRequired(false)
      .setChannelTypes(ChannelType.GuildText, ChannelType.GuildAnnouncement);
    if (settings.welcome.channelId && guild.channels.cache.has(settings.welcome.channelId)) {
      channelSelect.setDefaultChannels(settings.welcome.channelId);
    }
    const channelLabel = new LabelBuilder()
      .setLabel('Welcome Channel')
      .setDescription('Channel where welcome banners are posted')
      .setChannelSelectMenuComponent(channelSelect);

    // 3. DM Toggle Dropdown
    const dmSelect = new StringSelectMenuBuilder()
      .setCustomId('welcome_dm')
      .setPlaceholder('Send Direct Message (DM)?')
      .addOptions([
        new StringSelectMenuOptionBuilder()
          .setLabel('📬 Send DM to Member')
          .setDescription('Deliver the greeting card directly to member DMs')
          .setValue('true')
          .setDefault(Boolean(settings.welcome.sendDm)),
        new StringSelectMenuOptionBuilder()
          .setLabel('⚪ Channel Only (No DM)')
          .setDescription('Post only in the public welcome channel')
          .setValue('false')
          .setDefault(!Boolean(settings.welcome.sendDm)),
      ]);
    const dmLabel = new LabelBuilder()
      .setLabel('Direct Message (DM) Delivery')
      .setDescription('Whether to send welcome card via private message')
      .setStringSelectMenuComponent(dmSelect);

    // 4. Welcome Title Input
    const titleInput = new TextInputBuilder()
      .setCustomId('welcome_title')
      .setStyle(TextInputStyle.Short)
      .setValue(settings.welcome.title || '👋 Welcome to {server}!')
      .setRequired(false)
      .setMaxLength(100);
    const titleLabel = new LabelBuilder()
      .setLabel('Welcome Embed Title')
      .setDescription('Title displayed on the greeting banner')
      .setTextInputComponent(titleInput);

    // 5. Welcome Message Template Input
    const msgInput = new TextInputBuilder()
      .setCustomId('welcome_msg')
      .setStyle(TextInputStyle.Paragraph)
      .setValue(
        settings.welcome.message ||
          'Welcome to **{server}**, {user}! You are member #{memberCount}. Have a great time here!'
      )
      .setRequired(false)
      .setMaxLength(1000);
    const msgLabel = new LabelBuilder()
      .setLabel('Welcome Message Template')
      .setDescription('Supports {user}, {username}, {server}, {memberCount}')
      .setTextInputComponent(msgInput);

    modal.addComponents(statusLabel, channelLabel, dmLabel, titleLabel, msgLabel);
    await interaction.showModal(modal);
    return;
  }

  if (section === 'autorole') {
    const modal = new ModalBuilder()
      .setCustomId('dash_modal_autorole')
      .setTitle('🛡️ Auto-Role Settings Modal');

    // 1. Status Dropdown
    const statusSelect = new StringSelectMenuBuilder()
      .setCustomId('autorole_status')
      .setPlaceholder('Select Auto-Role Status')
      .addOptions([
        new StringSelectMenuOptionBuilder()
          .setLabel('🟢 Enabled')
          .setDescription('Automatically assign roles upon join')
          .setValue('true')
          .setDefault(settings.autoRole.enabled),
        new StringSelectMenuOptionBuilder()
          .setLabel('🔴 Disabled')
          .setDescription('Turn off automatic role assignment')
          .setValue('false')
          .setDefault(!settings.autoRole.enabled),
      ]);
    const statusLabel = new LabelBuilder()
      .setLabel('Auto-Role Status')
      .setDescription('Enable or disable join roles')
      .setStringSelectMenuComponent(statusSelect);

    // 2. Multi-Select Role Picker
    const roleSelect = new RoleSelectMenuBuilder()
      .setCustomId('autorole_roles')
      .setPlaceholder('Select Join Roles (Multi-Select up to 10)...')
      .setMinValues(0)
      .setMaxValues(10)
      .setRequired(false);
    const validRoles = (settings.autoRole.roleIds || []).filter((id) =>
      guild.roles.cache.has(id)
    );
    if (validRoles.length > 0) {
      roleSelect.setDefaultRoles(...validRoles);
    }
    const roleLabel = new LabelBuilder()
      .setLabel('Auto-Join Roles')
      .setDescription('Pick one or more roles given to members immediately on join')
      .setRoleSelectMenuComponent(roleSelect);

    modal.addComponents(statusLabel, roleLabel);
    await interaction.showModal(modal);
    return;
  }

  if (section === 'tickets') {
    const modal = new ModalBuilder()
      .setCustomId('dash_modal_tickets')
      .setTitle('🎫 Ticket Settings Modal');

    // 1. Status Dropdown
    const statusSelect = new StringSelectMenuBuilder()
      .setCustomId('tickets_status')
      .setPlaceholder('Select Ticket System Status')
      .addOptions([
        new StringSelectMenuOptionBuilder()
          .setLabel('🟢 Enabled')
          .setDescription('Enable support ticket channel generator')
          .setValue('true')
          .setDefault(settings.tickets.enabled),
        new StringSelectMenuOptionBuilder()
          .setLabel('🔴 Disabled')
          .setDescription('Disable ticket creation system')
          .setValue('false')
          .setDefault(!settings.tickets.enabled),
      ]);
    const statusLabel = new LabelBuilder()
      .setLabel('Ticket System Status')
      .setDescription('Enable or disable support ticketing')
      .setStringSelectMenuComponent(statusSelect);

    // 2. Support Staff Role Picker
    const roleSelect = new RoleSelectMenuBuilder()
      .setCustomId('tickets_role')
      .setPlaceholder('Select Staff / Support Role...')
      .setMinValues(0)
      .setMaxValues(1)
      .setRequired(false);
    if (settings.tickets.supportRoleId && guild.roles.cache.has(settings.tickets.supportRoleId)) {
      roleSelect.setDefaultRoles(settings.tickets.supportRoleId);
    }
    const roleLabel = new LabelBuilder()
      .setLabel('Support Staff Role')
      .setDescription('Role with permissions to manage support tickets')
      .setRoleSelectMenuComponent(roleSelect);

    // 3. Category Channel Picker
    const catSelect = new ChannelSelectMenuBuilder()
      .setCustomId('tickets_category')
      .setPlaceholder('Choose Ticket Category...')
      .setRequired(false)
      .setChannelTypes(ChannelType.GuildCategory);
    if (settings.tickets.categoryId && guild.channels.cache.has(settings.tickets.categoryId)) {
      catSelect.setDefaultChannels(settings.tickets.categoryId);
    }
    const catLabel = new LabelBuilder()
      .setLabel('Ticket Category')
      .setDescription('Category where private ticket channels are spawned')
      .setChannelSelectMenuComponent(catSelect);

    // 4. Panel Channel Picker
    const panelSelect = new ChannelSelectMenuBuilder()
      .setCustomId('tickets_panel')
      .setPlaceholder('Choose Panel Channel...')
      .setRequired(false)
      .setChannelTypes(ChannelType.GuildText);
    if (settings.tickets.panelChannelId && guild.channels.cache.has(settings.tickets.panelChannelId)) {
      panelSelect.setDefaultChannels(settings.tickets.panelChannelId);
    }
    const panelLabel = new LabelBuilder()
      .setLabel('Ticket Panel Channel')
      .setDescription('Channel where the ticket creation button is located')
      .setChannelSelectMenuComponent(panelSelect);

    modal.addComponents(statusLabel, roleLabel, catLabel, panelLabel);
    await interaction.showModal(modal);
    return;
  }

  // Master Settings Modal (Default /dashboard)
  const modal = new ModalBuilder()
    .setCustomId('dash_modal_master')
    .setTitle('⚙️ Server Control Modal Panel');

  // 1. Welcome Channel Picker Dropdown
  const welcomeChanSelect = new ChannelSelectMenuBuilder()
    .setCustomId('master_welcome_chan')
    .setPlaceholder('Select Welcome Channel...')
    .setRequired(false)
    .setChannelTypes(ChannelType.GuildText, ChannelType.GuildAnnouncement);
  if (settings.welcome.channelId && guild.channels.cache.has(settings.welcome.channelId)) {
    welcomeChanSelect.setDefaultChannels(settings.welcome.channelId);
  }
  const welcomeChanLabel = new LabelBuilder()
    .setLabel('Welcome Channel')
    .setDescription('Channel where new member greetings are posted')
    .setChannelSelectMenuComponent(welcomeChanSelect);

  // 2. Welcome Status Dropdown
  const welcomeStatusSelect = new StringSelectMenuBuilder()
    .setCustomId('master_welcome_toggle')
    .setPlaceholder('Welcome System Status')
    .setRequired(true)
    .addOptions([
      new StringSelectMenuOptionBuilder()
        .setLabel('🟢 Welcome System: Enabled')
        .setValue('true')
        .setDefault(settings.welcome.enabled),
      new StringSelectMenuOptionBuilder()
        .setLabel('🔴 Welcome System: Disabled')
        .setValue('false')
        .setDefault(!settings.welcome.enabled),
    ]);
  const welcomeStatusLabel = new LabelBuilder()
    .setLabel('Welcome System Status')
    .setDescription('Toggle join greetings on or off')
    .setStringSelectMenuComponent(welcomeStatusSelect);

  // 3. Multi-Select Role Picker Dropdown
  const autoRoleSelect = new RoleSelectMenuBuilder()
    .setCustomId('master_autorole_picker')
    .setPlaceholder('Select Join Roles (Multi-Select up to 5)...')
    .setMinValues(0)
    .setMaxValues(5)
    .setRequired(false);
  const currentRoles = (settings.autoRole.roleIds || []).filter((id) =>
    guild.roles.cache.has(id)
  );
  if (currentRoles.length > 0) {
    autoRoleSelect.setDefaultRoles(...currentRoles);
  }
  const autoRoleLabel = new LabelBuilder()
    .setLabel('Auto-Join Roles (Multi-Select)')
    .setDescription('Roles automatically given to new members on arrival')
    .setRoleSelectMenuComponent(autoRoleSelect);

  // 4. Ticket Status Dropdown
  const ticketStatusSelect = new StringSelectMenuBuilder()
    .setCustomId('master_ticket_toggle')
    .setPlaceholder('Tickets System Status')
    .setRequired(true)
    .addOptions([
      new StringSelectMenuOptionBuilder()
        .setLabel('🟢 Tickets: Enabled')
        .setValue('true')
        .setDefault(settings.tickets.enabled),
      new StringSelectMenuOptionBuilder()
        .setLabel('🔴 Tickets: Disabled')
        .setValue('false')
        .setDefault(!settings.tickets.enabled),
    ]);
  const ticketStatusLabel = new LabelBuilder()
    .setLabel('Support Tickets Status')
    .setDescription('Toggle ticket system on or off')
    .setStringSelectMenuComponent(ticketStatusSelect);

  // 5. Staff Role Picker Dropdown
  const staffRoleSelect = new RoleSelectMenuBuilder()
    .setCustomId('master_ticket_role')
    .setPlaceholder('Select Staff / Support Role...')
    .setMinValues(0)
    .setMaxValues(1)
    .setRequired(false);
  if (settings.tickets.supportRoleId && guild.roles.cache.has(settings.tickets.supportRoleId)) {
    staffRoleSelect.setDefaultRoles(settings.tickets.supportRoleId);
  }
  const staffRoleLabel = new LabelBuilder()
    .setLabel('Support Staff Role')
    .setDescription('Role with permissions to view & respond to tickets')
    .setRoleSelectMenuComponent(staffRoleSelect);

  modal.addComponents(
    welcomeChanLabel,
    welcomeStatusLabel,
    autoRoleLabel,
    ticketStatusLabel,
    staffRoleLabel
  );

  await interaction.showModal(modal);
}

// Builds the Interactive Embed View (for /panel command)
export async function buildDashboardPayload(guild: Guild, section: string = 'overview') {
  const settings = getGuildSettings(guild.id);

  const navMenu = new ActionRowBuilder<StringSelectMenuBuilder>().addComponents(
    new StringSelectMenuBuilder()
      .setCustomId('dash_select_section')
      .setPlaceholder('📂 Navigate Dashboard Section...')
      .addOptions([
        {
          label: 'Overview & Status',
          description: 'High-level server summary & toggle status',
          value: 'overview',
          emoji: '🏠',
          default: section === 'overview',
        },
        {
          label: 'Welcome & Join Greetings',
          description: 'Configure welcome channel, message, banner & DM',
          value: 'welcome',
          emoji: '👋',
          default: section === 'welcome',
        },
        {
          label: 'Auto-Roles on Join',
          description: 'Manage automated join roles for new members',
          value: 'autorole',
          emoji: '🛡️',
          default: section === 'autorole',
        },
        {
          label: 'Support Tickets System',
          description: 'Configure ticket category, support role & panel',
          value: 'tickets',
          emoji: '🎫',
          default: section === 'tickets',
        },
        {
          label: 'Music & 24/7 Radio',
          description: 'Playback state, radio station & active queue',
          value: 'music',
          emoji: '🎵',
          default: section === 'music',
        },
      ])
  );

  if (section === 'overview') {
    const embed = new EmbedBuilder()
      .setColor(0x5865f2)
      .setTitle(`🎛️ Server Control Dashboard — ${guild.name}`)
      .setDescription(
        `Manage all bot configurations directly inside Discord without any web browser or port binding.\nUse the dropdown below to switch sections or use quick actions.`
      )
      .setThumbnail(guild.iconURL({ size: 256 }) || null)
      .addFields(
        {
          name: '👋 Welcome System',
          value: [
            `**Status**: ${settings.welcome.enabled ? '🟢 Enabled' : '🔴 Disabled'}`,
            `**Channel**: ${settings.welcome.channelId ? `<#${settings.welcome.channelId}>` : '*None configured*'}`,
            `**Send DM**: ${settings.welcome.sendDm ? '✅ Yes' : '❌ No'}`,
            `**Banner Card**: ${settings.welcome.banner?.enabled ? '🎨 Enabled' : '⚪ Disabled'}`,
          ].join('\n'),
          inline: true,
        },
        {
          name: '🛡️ Auto-Roles',
          value: [
            `**Status**: ${settings.autoRole.enabled ? '🟢 Enabled' : '🔴 Disabled'}`,
            `**Roles**: ${
              settings.autoRole.roleIds && settings.autoRole.roleIds.length > 0
                ? settings.autoRole.roleIds.map((id) => `<@&${id}>`).join(', ')
                : '*None configured*'
            }`,
          ].join('\n'),
          inline: true,
        },
        {
          name: '🎫 Support Tickets',
          value: [
            `**Status**: ${settings.tickets.enabled ? '🟢 Enabled' : '🔴 Disabled'}`,
            `**Panel**: ${settings.tickets.panelChannelId ? `<#${settings.tickets.panelChannelId}>` : '*Not deployed*'}`,
            `**Support Role**: ${settings.tickets.supportRoleId ? `<@&${settings.tickets.supportRoleId}>` : '*None*'}`,
            `**Total Tickets**: \`${settings.tickets.ticketCounter || 0}\``,
          ].join('\n'),
          inline: true,
        },
        {
          name: '🎵 Music & Radio Engine',
          value: [
            `**Radio Station**: ${activeRadioSessions.has(guild.id) ? '📻 24/7 Active' : '⚪ Inactive'}`,
            `**Engine**: DisTube v5 + yt-dlp Bypass`,
          ].join('\n'),
          inline: true,
        },
        {
          name: '📊 Server Metrics',
          value: [
            `**Members**: \`${guild.memberCount}\``,
            `**Channels**: \`${guild.channels.cache.size}\``,
            `**Roles**: \`${guild.roles.cache.size}\``,
          ].join('\n'),
          inline: true,
        }
      )
      .setFooter({ text: 'In-Discord Server Dashboard • Real-time Sync', iconURL: guild.client.user?.displayAvatarURL() })
      .setTimestamp();

    const actionRow = new ActionRowBuilder<ButtonBuilder>().addComponents(
      new ButtonBuilder()
        .setCustomId('dash_refresh')
        .setLabel('Refresh Status')
        .setEmoji('🔄')
        .setStyle(ButtonStyle.Secondary),
      new ButtonBuilder()
        .setCustomId('dash_nav_welcome')
        .setLabel('Welcome Settings')
        .setEmoji('👋')
        .setStyle(ButtonStyle.Primary),
      new ButtonBuilder()
        .setCustomId('dash_nav_tickets')
        .setLabel('Ticket Settings')
        .setEmoji('🎫')
        .setStyle(ButtonStyle.Primary)
    );

    return { embeds: [embed], components: [navMenu, actionRow] };
  }

  if (section === 'welcome') {
    const w = settings.welcome;
    const embed = new EmbedBuilder()
      .setColor(w.enabled ? 0x57f287 : 0xed4245)
      .setTitle(`👋 Welcome & Greeting Settings — ${guild.name}`)
      .setDescription(
        `Configure how new members are welcomed when they join the server.\n\n` +
          `**Current Status**: ${w.enabled ? '🟢 **Enabled**' : '🔴 **Disabled**'}\n` +
          `**Target Channel**: ${w.channelId ? `<#${w.channelId}>` : '⚠️ *Not set*'}\n` +
          `**Direct Message (DM)**: ${w.sendDm ? '✅ **Enabled**' : '❌ **Disabled**'}\n` +
          `**Canvas Banner Card**: ${w.banner?.enabled ? '🎨 **Enabled**' : '⚪ **Disabled**'}\n\n` +
          `**Message Template**:\n> ${w.message || '*Default template*'}\n\n` +
          `*Variables available: \`{user}\`, \`{username}\`, \`{server}\`, \`{memberCount}\`*`
      )
      .setThumbnail(guild.iconURL({ size: 256 }) || null);

    const channelRow = new ActionRowBuilder<ChannelSelectMenuBuilder>().addComponents(
      new ChannelSelectMenuBuilder()
        .setCustomId('dash_welcome_channel')
        .setPlaceholder('📢 Select Welcome Channel...')
        .addChannelTypes(ChannelType.GuildText, ChannelType.GuildAnnouncement)
    );

    const buttonsRow1 = new ActionRowBuilder<ButtonBuilder>().addComponents(
      new ButtonBuilder()
        .setCustomId('dash_welcome_toggle')
        .setLabel(w.enabled ? 'Disable Welcome' : 'Enable Welcome')
        .setStyle(w.enabled ? ButtonStyle.Danger : ButtonStyle.Success)
        .setEmoji(w.enabled ? '🔴' : '🟢'),
      new ButtonBuilder()
        .setCustomId('dash_welcome_dm_toggle')
        .setLabel(`DM: ${w.sendDm ? 'ON' : 'OFF'}`)
        .setStyle(w.sendDm ? ButtonStyle.Primary : ButtonStyle.Secondary)
        .setEmoji('📬'),
      new ButtonBuilder()
        .setCustomId('dash_welcome_banner_toggle')
        .setLabel(`Banner: ${w.banner?.enabled ? 'ON' : 'OFF'}`)
        .setStyle(w.banner?.enabled ? ButtonStyle.Primary : ButtonStyle.Secondary)
        .setEmoji('🎨'),
      new ButtonBuilder()
        .setCustomId('dash_welcome_edit_modal')
        .setLabel('Edit Message')
        .setStyle(ButtonStyle.Primary)
        .setEmoji('✏️')
    );

    const buttonsRow2 = new ActionRowBuilder<ButtonBuilder>().addComponents(
      new ButtonBuilder()
        .setCustomId('dash_welcome_preview')
        .setLabel('Preview Greeting')
        .setStyle(ButtonStyle.Secondary)
        .setEmoji('👁️'),
      new ButtonBuilder()
        .setCustomId('dash_back_overview')
        .setLabel('Back to Overview')
        .setStyle(ButtonStyle.Secondary)
        .setEmoji('⬅️')
    );

    return { embeds: [embed], components: [navMenu, channelRow, buttonsRow1, buttonsRow2] };
  }

  if (section === 'autorole') {
    const ar = settings.autoRole;
    const roleList =
      ar.roleIds && ar.roleIds.length > 0
        ? ar.roleIds.map((id) => `<@&${id}>`).join(', ')
        : '*No roles assigned yet*';

    const embed = new EmbedBuilder()
      .setColor(ar.enabled ? 0x57f287 : 0xed4245)
      .setTitle(`🛡️ Auto-Roles Configuration — ${guild.name}`)
      .setDescription(
        `Automatically assign roles to new members when they join the server.\n\n` +
          `**Current Status**: ${ar.enabled ? '🟢 **Enabled**' : '🔴 **Disabled**'}\n` +
          `**Assigned Roles**:\n> ${roleList}\n\n` +
          `*Select roles from the dropdown below to set or update the join roles.*`
      )
      .setThumbnail(guild.iconURL({ size: 256 }) || null);

    const roleRow = new ActionRowBuilder<RoleSelectMenuBuilder>().addComponents(
      new RoleSelectMenuBuilder()
        .setCustomId('dash_autorole_select')
        .setPlaceholder('👑 Select Join Roles (up to 5)...')
        .setMinValues(0)
        .setMaxValues(5)
    );

    const buttonsRow = new ActionRowBuilder<ButtonBuilder>().addComponents(
      new ButtonBuilder()
        .setCustomId('dash_autorole_toggle')
        .setLabel(ar.enabled ? 'Disable Auto-Role' : 'Enable Auto-Role')
        .setStyle(ar.enabled ? ButtonStyle.Danger : ButtonStyle.Success)
        .setEmoji(ar.enabled ? '🔴' : '🟢'),
      new ButtonBuilder()
        .setCustomId('dash_autorole_clear')
        .setLabel('Clear All Roles')
        .setStyle(ButtonStyle.Danger)
        .setEmoji('🗑️'),
      new ButtonBuilder()
        .setCustomId('dash_back_overview')
        .setLabel('Back to Overview')
        .setStyle(ButtonStyle.Secondary)
        .setEmoji('⬅️')
    );

    return { embeds: [embed], components: [navMenu, roleRow, buttonsRow] };
  }

  if (section === 'tickets') {
    const t = settings.tickets;
    const embed = new EmbedBuilder()
      .setColor(t.enabled ? 0x57f287 : 0xed4245)
      .setTitle(`🎫 Support Tickets Settings — ${guild.name}`)
      .setDescription(
        `Configure automated private ticket creation, staff roles, and category isolation.\n\n` +
          `**Status**: ${t.enabled ? '🟢 **Enabled**' : '🔴 **Disabled**'}\n` +
          `**Panel Channel**: ${t.panelChannelId ? `<#${t.panelChannelId}>` : '⚠️ *Not deployed*'}\n` +
          `**Support Staff Role**: ${t.supportRoleId ? `<@&${t.supportRoleId}>` : '⚠️ *Not configured*'}\n` +
          `**Ticket Category**: ${t.categoryId ? `<#${t.categoryId}>` : '*Root (No category)*'}\n` +
          `**Total Tickets Handled**: \`${t.ticketCounter || 0}\`\n\n` +
          `*Use the controls below to configure roles, category, or deploy the ticket creation panel.*`
      )
      .setThumbnail(guild.iconURL({ size: 256 }) || null);

    const roleRow = new ActionRowBuilder<RoleSelectMenuBuilder>().addComponents(
      new RoleSelectMenuBuilder()
        .setCustomId('dash_tickets_support_role')
        .setPlaceholder('🛡️ Select Staff/Support Role...')
        .setMinValues(1)
        .setMaxValues(1)
    );

    const catRow = new ActionRowBuilder<ChannelSelectMenuBuilder>().addComponents(
      new ChannelSelectMenuBuilder()
        .setCustomId('dash_tickets_category')
        .setPlaceholder('📁 Select Ticket Category...')
        .addChannelTypes(ChannelType.GuildCategory)
    );

    const buttonRow = new ActionRowBuilder<ButtonBuilder>().addComponents(
      new ButtonBuilder()
        .setCustomId('dash_tickets_toggle')
        .setLabel(t.enabled ? 'Disable Tickets' : 'Enable Tickets')
        .setStyle(t.enabled ? ButtonStyle.Danger : ButtonStyle.Success)
        .setEmoji(t.enabled ? '🔴' : '🟢'),
      new ButtonBuilder()
        .setCustomId('dash_tickets_deploy_here')
        .setLabel('Deploy Panel in this Channel')
        .setStyle(ButtonStyle.Primary)
        .setEmoji('📩'),
      new ButtonBuilder()
        .setCustomId('dash_back_overview')
        .setLabel('Back to Overview')
        .setStyle(ButtonStyle.Secondary)
        .setEmoji('⬅️')
    );

    return { embeds: [embed], components: [navMenu, roleRow, catRow, buttonRow] };
  }

  // Music Section
  const isRadioActive = activeRadioSessions.has(guild.id);
  let queueSize = 0;
  try {
    const distube = getDisTube();
    const q = distube.getQueue(guild.id);
    queueSize = q ? q.songs.length : 0;
  } catch {}

  const embed = new EmbedBuilder()
    .setColor(0x5865f2)
    .setTitle(`🎵 Music & 24/7 Radio Console — ${guild.name}`)
    .setDescription(
      `Manage music streams and continuous 24/7 radio stations in real-time.\n\n` +
        `**24/7 Radio Station**: ${isRadioActive ? '📻 **Active & Streaming**' : '⚪ **Inactive**'}\n` +
        `**Active Queue**: \`${queueSize} song(s)\`\n` +
        `**Audio Quality**: High Fidelity Opus Stereo (128-320 kbps)\n` +
        `**Engines**: DisTube v5, Custom yt-dlp Bypass Engine, SoundCloud, Spotify`
    )
    .setThumbnail(guild.iconURL({ size: 256 }) || null);

  const buttonRow = new ActionRowBuilder<ButtonBuilder>().addComponents(
    new ButtonBuilder()
      .setCustomId('dash_music_stop247')
      .setLabel('Stop 24/7 Radio')
      .setStyle(ButtonStyle.Danger)
      .setDisabled(!isRadioActive)
      .setEmoji('⏹️'),
    new ButtonBuilder()
      .setCustomId('dash_back_overview')
      .setLabel('Back to Overview')
      .setStyle(ButtonStyle.Secondary)
      .setEmoji('⬅️')
  );

  return { embeds: [embed], components: [navMenu, buttonRow] };
}

// Handler for Section Select Menu & Channel/Role Select Menus (in /panel)
export async function handleDashboardSelectInteraction(
  interaction: StringSelectMenuInteraction | ChannelSelectMenuInteraction | RoleSelectMenuInteraction
): Promise<boolean> {
  const customId = interaction.customId;
  if (!customId.startsWith('dash_')) return false;

  const guild = interaction.guild;
  if (!guild) return false;

  if (!checkDashboardPermission(interaction.member as GuildMember)) {
    await interaction.reply({
      content: '❌ You need **Manage Server** or **Administrator** permissions to use the Dashboard.',
      ephemeral: true,
    });
    return true;
  }

  const settings = getGuildSettings(guild.id);

  if (customId === 'dash_select_section') {
    const selectedSection = (interaction as StringSelectMenuInteraction).values[0];
    const payload = await buildDashboardPayload(guild, selectedSection);
    await interaction.update(payload);
    return true;
  }

  if (customId === 'dash_welcome_channel') {
    const channelId = (interaction as ChannelSelectMenuInteraction).values[0];
    updateGuildSettings(guild.id, {
      welcome: { ...settings.welcome, channelId, enabled: true },
    });
    const payload = await buildDashboardPayload(guild, 'welcome');
    await interaction.update(payload);
    return true;
  }

  if (customId === 'dash_autorole_select') {
    const roleIds = (interaction as RoleSelectMenuInteraction).values;
    updateGuildSettings(guild.id, {
      autoRole: { ...settings.autoRole, roleIds, enabled: roleIds.length > 0 },
    });
    const payload = await buildDashboardPayload(guild, 'autorole');
    await interaction.update(payload);
    return true;
  }

  if (customId === 'dash_tickets_support_role') {
    const supportRoleId = (interaction as RoleSelectMenuInteraction).values[0];
    updateGuildSettings(guild.id, {
      tickets: { ...settings.tickets, supportRoleId },
    });
    const payload = await buildDashboardPayload(guild, 'tickets');
    await interaction.update(payload);
    return true;
  }

  if (customId === 'dash_tickets_category') {
    const categoryId = (interaction as ChannelSelectMenuInteraction).values[0];
    updateGuildSettings(guild.id, {
      tickets: { ...settings.tickets, categoryId },
    });
    const payload = await buildDashboardPayload(guild, 'tickets');
    await interaction.update(payload);
    return true;
  }

  return false;
}

// Handler for Dashboard Buttons
export async function handleDashboardButtonInteraction(
  interaction: ButtonInteraction
): Promise<boolean> {
  const customId = interaction.customId;
  if (!customId.startsWith('dash_')) return false;

  const guild = interaction.guild;
  if (!guild) return false;

  if (!checkDashboardPermission(interaction.member as GuildMember)) {
    await interaction.reply({
      content: '❌ You need **Manage Server** or **Administrator** permissions to use the Dashboard.',
      ephemeral: true,
    });
    return true;
  }

  const settings = getGuildSettings(guild.id);

  if (customId === 'dash_refresh' || customId === 'dash_back_overview') {
    const payload = await buildDashboardPayload(guild, 'overview');
    await interaction.update(payload);
    return true;
  }

  if (customId === 'dash_nav_welcome') {
    const payload = await buildDashboardPayload(guild, 'welcome');
    await interaction.update(payload);
    return true;
  }

  if (customId === 'dash_nav_tickets') {
    const payload = await buildDashboardPayload(guild, 'tickets');
    await interaction.update(payload);
    return true;
  }

  // Welcome actions
  if (customId === 'dash_welcome_toggle') {
    updateGuildSettings(guild.id, {
      welcome: { ...settings.welcome, enabled: !settings.welcome.enabled },
    });
    const payload = await buildDashboardPayload(guild, 'welcome');
    await interaction.update(payload);
    return true;
  }

  if (customId === 'dash_welcome_dm_toggle') {
    updateGuildSettings(guild.id, {
      welcome: { ...settings.welcome, sendDm: !settings.welcome.sendDm },
    });
    const payload = await buildDashboardPayload(guild, 'welcome');
    await interaction.update(payload);
    return true;
  }

  if (customId === 'dash_welcome_banner_toggle') {
    const currentBanner = settings.welcome.banner || DEFAULT_BANNER_CONFIG;
    updateGuildSettings(guild.id, {
      welcome: {
        ...settings.welcome,
        banner: { ...currentBanner, enabled: !currentBanner.enabled },
      },
    });
    const payload = await buildDashboardPayload(guild, 'welcome');
    await interaction.update(payload);
    return true;
  }

  if (customId === 'dash_welcome_edit_modal') {
    const modal = new ModalBuilder()
      .setCustomId('dash_welcome_modal')
      .setTitle('Edit Welcome Greeting Template');

    const titleInput = new TextInputBuilder()
      .setCustomId('welcome_title_input')
      .setStyle(TextInputStyle.Short)
      .setValue(settings.welcome.title || '👋 Welcome to {server}!')
      .setRequired(false)
      .setMaxLength(100);
    const titleLabel = new LabelBuilder()
      .setLabel('Welcome Embed Title')
      .setTextInputComponent(titleInput);

    const messageInput = new TextInputBuilder()
      .setCustomId('welcome_message_input')
      .setStyle(TextInputStyle.Paragraph)
      .setValue(
        settings.welcome.message ||
          'Welcome to **{server}**, {user}! You are member #{memberCount}. Have a great time here!'
      )
      .setRequired(true)
      .setMaxLength(1000);
    const messageLabel = new LabelBuilder()
      .setLabel('Welcome Message Template')
      .setTextInputComponent(messageInput);

    modal.addComponents(titleLabel, messageLabel);
    await interaction.showModal(modal);
    return true;
  }

  if (customId === 'dash_welcome_preview') {
    await interaction.deferReply({ ephemeral: true });
    try {
      const member = interaction.member as GuildMember;
      const bannerConfig = settings.welcome.banner || DEFAULT_BANNER_CONFIG;
      const files: AttachmentBuilder[] = [];

      const cardBuffer = await generateWelcomeCard({
        username: member.user.username,
        avatarUrl: member.user.displayAvatarURL({ extension: 'png', size: 512 }),
        guildName: guild.name,
        memberCount: guild.memberCount,
        config: bannerConfig,
      });

      files.push(new AttachmentBuilder(cardBuffer, { name: 'welcome-card.png' }));
      const messageText = formatWelcomeString(settings.welcome.message, member);

      // Clean standalone message + Koya card (no embed wrapper)
      await interaction.followUp({
        content: `🧪 **[PREVIEW MODE]**\n${messageText}`,
        files,
        ephemeral: true,
      });
    } catch (err) {
      await interaction.followUp({ content: `❌ Error generating preview: ${err}`, ephemeral: true });
    }
    return true;
  }

  // Auto-role actions
  if (customId === 'dash_autorole_toggle') {
    updateGuildSettings(guild.id, {
      autoRole: { ...settings.autoRole, enabled: !settings.autoRole.enabled },
    });
    const payload = await buildDashboardPayload(guild, 'autorole');
    await interaction.update(payload);
    return true;
  }

  if (customId === 'dash_autorole_clear') {
    updateGuildSettings(guild.id, {
      autoRole: { ...settings.autoRole, roleIds: [], enabled: false },
    });
    const payload = await buildDashboardPayload(guild, 'autorole');
    await interaction.update(payload);
    return true;
  }

  // Ticket actions
  if (customId === 'dash_tickets_toggle') {
    updateGuildSettings(guild.id, {
      tickets: { ...settings.tickets, enabled: !settings.tickets.enabled },
    });
    const payload = await buildDashboardPayload(guild, 'tickets');
    await interaction.update(payload);
    return true;
  }

  if (customId === 'dash_tickets_deploy_here') {
    const currentChannel = interaction.channel as TextChannel;
    if (!currentChannel || !currentChannel.isTextBased()) {
      await interaction.reply({ content: '❌ Must be deployed in a text channel.', ephemeral: true });
      return true;
    }

    const panelEmbed = new EmbedBuilder()
      .setColor(0x5865f2)
      .setTitle('🎫 Need Assistance? Open a Support Ticket')
      .setDescription(
        'Click the button below to create a private support ticket.\nOur support staff will assist you shortly!'
      )
      .setFooter({ text: `${guild.name} Support System`, iconURL: guild.iconURL() || undefined })
      .setTimestamp();

    const panelBtn = new ActionRowBuilder<ButtonBuilder>().addComponents(
      new ButtonBuilder()
        .setCustomId('ticket_create_btn')
        .setLabel('Create Ticket')
        .setEmoji('📩')
        .setStyle(ButtonStyle.Primary)
    );

    await currentChannel.send({ embeds: [panelEmbed], components: [panelBtn] });

    updateGuildSettings(guild.id, {
      tickets: {
        ...settings.tickets,
        enabled: true,
        panelChannelId: currentChannel.id,
      },
    });

    const payload = await buildDashboardPayload(guild, 'tickets');
    await interaction.update(payload);
    return true;
  }

  // Music actions
  if (customId === 'dash_music_stop247') {
    stopRadio(guild.id);
    const payload = await buildDashboardPayload(guild, 'music');
    await interaction.update(payload);
    return true;
  }

  return false;
}

// Handler for Dashboard Modal Submissions (Extracts from Dropdowns and Multi-selects)
export async function handleDashboardModalSubmit(
  interaction: ModalSubmitInteraction
): Promise<boolean> {
  const customId = interaction.customId;
  const guild = interaction.guild;
  if (!guild) return false;

  const settings = getGuildSettings(guild.id);

  if (customId === 'dash_modal_master') {
    // 1. Welcome Channel
    const wChans = safeGetSelectedChannels(interaction, 'master_welcome_chan');
    const wChan = wChans.length > 0 ? wChans[0] : settings.welcome.channelId;

    // 2. Welcome Status
    const wStatusValues = safeGetStringSelect(interaction, 'master_welcome_toggle');
    const wStatus =
      wStatusValues.length > 0 ? wStatusValues[0] === 'true' : settings.welcome.enabled;

    // 3. Auto-Role Multi-Select Roles
    const arRoles = safeGetSelectedRoles(interaction, 'master_autorole_picker');

    // 4. Ticket Status
    const tStatusValues = safeGetStringSelect(interaction, 'master_ticket_toggle');
    const tStatus =
      tStatusValues.length > 0 ? tStatusValues[0] === 'true' : settings.tickets.enabled;

    // 5. Staff Role
    const tRoles = safeGetSelectedRoles(interaction, 'master_ticket_role');
    const tRole = tRoles.length > 0 ? tRoles[0] : settings.tickets.supportRoleId;

    updateGuildSettings(guild.id, {
      welcome: { ...settings.welcome, enabled: wStatus, channelId: wChan },
      autoRole: {
        ...settings.autoRole,
        enabled: arRoles.length > 0,
        roleIds: arRoles,
      },
      tickets: { ...settings.tickets, enabled: tStatus, supportRoleId: tRole },
    });

    await interaction.reply({
      content:
        `✅ **Server Settings Successfully Updated via Advanced Modal!**\n\n` +
        `• **Welcome**: ${wStatus ? '🟢 Enabled' : '🔴 Disabled'} ${wChan ? `(<#${wChan}>)` : ''}\n` +
        `• **Auto-Roles (${arRoles.length})**: ${arRoles.length > 0 ? arRoles.map((id) => `<@&${id}>`).join(', ') : 'None'}\n` +
        `• **Tickets**: ${tStatus ? '🟢 Enabled' : '🔴 Disabled'} ${tRole ? `(<@&${tRole}>)` : ''}\n\n` +
        `*Changes have been applied live to bot memory and persisted to disk.*`,
      ephemeral: true,
    });
    return true;
  }

  if (customId === 'dash_modal_welcome') {
    const wStatusValues = safeGetStringSelect(interaction, 'welcome_status');
    const wStatus =
      wStatusValues.length > 0 ? wStatusValues[0] === 'true' : settings.welcome.enabled;

    const wChans = safeGetSelectedChannels(interaction, 'welcome_channel');
    const wChan = wChans.length > 0 ? wChans[0] : settings.welcome.channelId;

    const wDmValues = safeGetStringSelect(interaction, 'welcome_dm');
    const wDm = wDmValues.length > 0 ? wDmValues[0] === 'true' : settings.welcome.sendDm;

    const wTitle = safeGetTextInput(interaction, 'welcome_title').trim() || undefined;
    const wMsg = safeGetTextInput(interaction, 'welcome_msg').trim() || settings.welcome.message;

    updateGuildSettings(guild.id, {
      welcome: {
        ...settings.welcome,
        enabled: wStatus,
        channelId: wChan,
        sendDm: wDm,
        title: wTitle,
        message: wMsg,
      },
    });

    await interaction.reply({
      content:
        `✅ **Welcome System Settings Updated via Modal!**\n\n` +
        `• **Status**: ${wStatus ? '🟢 Enabled' : '🔴 Disabled'}\n` +
        `• **Channel**: ${wChan ? `<#${wChan}>` : '*None*'}\n` +
        `• **DM on Join**: ${wDm ? '✅ Yes' : '❌ No'}\n` +
        `• **Title**: ${wTitle || '*Default*'}\n` +
        `• **Message Template**:\n> ${wMsg}`,
      ephemeral: true,
    });
    return true;
  }

  if (customId === 'dash_modal_tickets') {
    const tStatusValues = safeGetStringSelect(interaction, 'tickets_status');
    const tStatus =
      tStatusValues.length > 0 ? tStatusValues[0] === 'true' : settings.tickets.enabled;

    const tRoles = safeGetSelectedRoles(interaction, 'tickets_role');
    const tRole = tRoles.length > 0 ? tRoles[0] : settings.tickets.supportRoleId;

    const tCats = safeGetSelectedChannels(interaction, 'tickets_category');
    const tCat = tCats.length > 0 ? tCats[0] : settings.tickets.categoryId;

    const tPanels = safeGetSelectedChannels(interaction, 'tickets_panel');
    const tPanel = tPanels.length > 0 ? tPanels[0] : settings.tickets.panelChannelId;

    updateGuildSettings(guild.id, {
      tickets: {
        ...settings.tickets,
        enabled: tStatus,
        supportRoleId: tRole,
        categoryId: tCat,
        panelChannelId: tPanel,
      },
    });

    await interaction.reply({
      content:
        `✅ **Ticket System Settings Updated via Modal!**\n\n` +
        `• **Status**: ${tStatus ? '🟢 Enabled' : '🔴 Disabled'}\n` +
        `• **Support Role**: ${tRole ? `<@&${tRole}>` : '*None*'}\n` +
        `• **Category**: ${tCat ? `<#${tCat}>` : '*Root*'}\n` +
        `• **Panel Channel**: ${tPanel ? `<#${tPanel}>` : '*Not set*'}`,
      ephemeral: true,
    });
    return true;
  }

  if (customId === 'dash_modal_autorole') {
    const arStatusValues = safeGetStringSelect(interaction, 'autorole_status');
    const arStatus =
      arStatusValues.length > 0 ? arStatusValues[0] === 'true' : settings.autoRole.enabled;

    const arRoles = safeGetSelectedRoles(interaction, 'autorole_roles');

    updateGuildSettings(guild.id, {
      autoRole: {
        ...settings.autoRole,
        enabled: arStatus,
        roleIds: arRoles,
      },
    });

    await interaction.reply({
      content:
        `✅ **Auto-Role Settings Updated via Modal!**\n\n` +
        `• **Status**: ${arStatus ? '🟢 Enabled' : '🔴 Disabled'}\n` +
        `• **Assigned Roles (${arRoles.length})**: ${
          arRoles.length > 0 ? arRoles.map((id) => `<@&${id}>`).join(', ') : '*None*'
        }`,
      ephemeral: true,
    });
    return true;
  }

  if (customId === 'dash_welcome_modal') {
    const title = safeGetTextInput(interaction, 'welcome_title_input');
    const message = safeGetTextInput(interaction, 'welcome_message_input');

    updateGuildSettings(guild.id, {
      welcome: {
        ...settings.welcome,
        title: title.trim() || undefined,
        message: message.trim(),
      },
    });

    const payload = await buildDashboardPayload(guild, 'welcome');
    if (interaction.isFromMessage()) {
      await interaction.update(payload);
    } else {
      await interaction.reply({ ...payload, ephemeral: true });
    }
    return true;
  }

  return false;
}
