const {
    ContainerBuilder,
    SectionBuilder,
    TextDisplayBuilder,
    ThumbnailBuilder,
    SeparatorBuilder,
    ActionRowBuilder,
    ButtonBuilder,
    ChannelSelectMenuBuilder,
    RoleSelectMenuBuilder,
    StringSelectMenuBuilder,
    ChannelType
} = require('discord.js');
const { dbConfigs, dbUsers } = require('../Database');
const discordOauth = require("discord-oauth2");
const oauth = new discordOauth();
const { url_apiHost } = require('../config.json');

async function panel(interaction, client) {
    const container = new ContainerBuilder()
        .addSectionComponents(
            new SectionBuilder()
                .addTextDisplayComponents(
                    new TextDisplayBuilder().setContent(`# \`💻\` ${interaction.guild.name} - Oauth`),
                    new TextDisplayBuilder().setContent(`- **Use as opções disponíveis abaixo para configurar, administrar e controlar todas as funcionalidades do sistema de OAuth da plataforma.**`)
                )
                .setThumbnailAccessory(
                    new ThumbnailBuilder().setURL(client.user.displayAvatarURL({ dynamic: true }))
                )
        )
        .addSeparatorComponents(
            new SeparatorBuilder().setSpacing('Small').setDivider(true)
        )
        .addTextDisplayComponents(
            new TextDisplayBuilder().setContent(`- **Informações do sistema:**\n  - -# **Sistema:** \`🟢 Estável\`\n  - -# **Data de criação:** \`25/12/2025 - Natal\``)
        )
        .addSeparatorComponents(
            new SeparatorBuilder().setSpacing('Small').setDivider(true)
        )
        .addActionRowComponents(
            new ActionRowBuilder().addComponents(
                new StringSelectMenuBuilder()
                    .setCustomId("MenuNavegacao")
                    .setPlaceholder("[📦] - Navegação do painel")
                    .addOptions([
                        { label: "Gerenciar Permissões", description: "Administre os usuários autorizados a gerenciar o OAuth2.", value: "responsePerms", emoji: "1453077982976540697" },
                        { label: "Gerenciar Mensagem", description: "Administre a mensagem de verificação do OAuth2.", value: "responseMessage", emoji: "1453080640403673119" },
                        { label: "Blacklist", description: "Gerencie IPs e usuários bloqueados do sistema.", value: "responseBlacklist", emoji: "1453080665385078850" }
                    ])
            )
        )
        .addSeparatorComponents(
            new SeparatorBuilder().setSpacing('Small').setDivider(true)
        )
        .addTextDisplayComponents(
            new TextDisplayBuilder().setContent(`-# **Controles do sistema**`)
        )
        .addActionRowComponents(
            new ActionRowBuilder().addComponents(
                new ButtonBuilder().setCustomId("responsPull").setLabel("Puxar Verificados").setEmoji("1453079168827789342").setStyle(3),
                new ButtonBuilder().setCustomId("responseDefinitions").setLabel("Definições do Sistema").setEmoji("1453078480206954649").setStyle(1),
                new ButtonBuilder().setCustomId("responseStyle").setLabel("WebSite").setEmoji("1453080049073782814").setStyle(1),
            )
        )

    const messageData = {
        components: [container],
        flags: ["IsComponentsV2", "Ephemeral"]
    };

    if (interaction.message === undefined) {
        await interaction.reply(messageData);
    } else {
        await interaction.update(messageData);
    }
}

async function panelPerms(interaction, client) {
    const dbPerms = dbConfigs.get("Perms");

    const container = new ContainerBuilder()
        .addSectionComponents(
            new SectionBuilder()
                .addTextDisplayComponents(
                    new TextDisplayBuilder().setContent(`# \`💻\` ${interaction.guild.name} - Oauth`),
                    new TextDisplayBuilder().setContent(`- **Utilize as opções abaixo para definir quais usuários possuem permissão para administrar o sistema OAuth2.**`)
                )
                .setButtonAccessory(
                    new ButtonBuilder().setCustomId("responseHome").setLabel("Close").setEmoji("1453077263716319252").setStyle(4)
                )
        )
        .addSeparatorComponents(
            new SeparatorBuilder().setSpacing('Small').setDivider(true)
        )
        .addTextDisplayComponents(
            new TextDisplayBuilder().setContent(`- **Informações de permissões:**\n  - -# **Usuários com permissões:** \`${dbPerms.length}/25\``)
        )
        .addSeparatorComponents(
            new SeparatorBuilder().setSpacing('Small').setDivider(true)
        )
        .addTextDisplayComponents(
            new TextDisplayBuilder().setContent(`-# **Controles do sistema**`)
        )
        .addActionRowComponents(
            new ActionRowBuilder().addComponents(
                new StringSelectMenuBuilder()
                    .setCustomId("MenuNavegacaoPerms")
                    .setPlaceholder("[📦] - Navegação do painel")
                    .addOptions([
                        { label: "Adicionar Permissão", value: "responsePermsAdd", emoji: "1453077487654404247", disabled: dbPerms.length >= 25 },
                        { label: "Remover Permissão", value: "responsePermsRem", emoji: "1453077279616798861" },
                        { label: "Visualizar Permissões", value: "responsePermsList", emoji: "1453080654966427800" },
                    ])
            )
        )

    const messageData = {
        components: [container],
        flags: ["IsComponentsV2", "Ephemeral"]
    };

    await interaction.update(messageData);
}

async function panelDefinitions(interaction, client) {
    const container = new ContainerBuilder()
        .addSectionComponents(
            new SectionBuilder()
                .addTextDisplayComponents(
                    new TextDisplayBuilder().setContent(`# \`💻\` ${interaction.guild.name} - Oauth`),
                    new TextDisplayBuilder().setContent(`- **Use as opções disponíveis abaixo para configurar as logs e cargos do sistema.**`)
                )
                .setButtonAccessory(
                    new ButtonBuilder().setCustomId("responseHome").setLabel("Close").setEmoji("1453077263716319252").setStyle(4)
                )
        )
        .addSeparatorComponents(
            new SeparatorBuilder().setSpacing('Small').setDivider(true)
        )
        .addTextDisplayComponents(
            new TextDisplayBuilder().setContent(`## Cargos:\n- **Informações Abaixo:**\n  - -# **Cargo de verificado:** ${dbConfigs.get("Definitions.Roles.Verified") ? interaction.guild.roles.cache.get(dbConfigs.get("Definitions.Roles.Verified")) : "\`🔴 Não Configurado\`"}`)
        )
        .addActionRowComponents(
            new ActionRowBuilder().addComponents(
                new ButtonBuilder().setCustomId("responseRolesVerified").setLabel("Cargo de Verificado").setEmoji("1453080838630805687").setStyle(1),
                new ButtonBuilder().setCustomId("responseRolesStaff").setLabel("Cargo de Staff").setEmoji("1453080640403673119").setStyle(1).setDisabled(true),
            )
        )
        .addSeparatorComponents(
            new SeparatorBuilder().setSpacing('Small').setDivider(true)
        )
        .addTextDisplayComponents(
            new TextDisplayBuilder().setContent(`## Logs:\n- **Informações Abaixo:**\n  - -# **Logs de verificado:** ${dbConfigs.get("Definitions.Logs.Verified") ? interaction.guild.channels.cache.get(dbConfigs.get("Definitions.Logs.Verified")) : "\`🔴 Não Configurado\`"}`)
        )
        .addActionRowComponents(
            new ActionRowBuilder().addComponents(
                new ButtonBuilder().setCustomId("responseChannelsVerified").setLabel("Logs de Verificado").setEmoji("1453080041767571581").setStyle(1),
                new ButtonBuilder().setCustomId("responseChannelsStaff").setLabel("Logs de Compras").setEmoji("1453078728895889438").setStyle(1).setDisabled(true),
            )
        )

    const messageData = {
        components: [container],
        flags: ["IsComponentsV2", "Ephemeral"]
    };

    await interaction.update(messageData);
}

async function panelWebsite(interaction, client) {
    const uri = oauth.generateAuthUrl({
        clientId: dbConfigs.get("WebSite.Oauth.clientID"),
        clientSecret: dbConfigs.get("WebSite.Oauth.clientSecret"),
        scope: ["identify", "guilds.join", "email"],
        redirectUri: `${url_apiHost}/response/callback`
    });

    const users = dbUsers.get("users");
    const totalUsers = users.length;

    const container = new ContainerBuilder()
        .addSectionComponents(
            new SectionBuilder()
                .addTextDisplayComponents(
                    new TextDisplayBuilder().setContent(`# \`💻\` ${interaction.guild.name} - Oauth`),
                    new TextDisplayBuilder().setContent(`- **Utilize as opções abaixo para visualizar as informações do sistema OAuth2 e a integração com o WebSite.**`)
                )
                .setButtonAccessory(
                    new ButtonBuilder().setCustomId("responseHome").setLabel("Close").setEmoji("1453077263716319252").setStyle(4)
                )
        )
        .addSeparatorComponents(
            new SeparatorBuilder().setSpacing('Small').setDivider(true)
        )
        .addTextDisplayComponents(
            new TextDisplayBuilder().setContent(`## Estatísticas:\n- **Informações do Sistema:**\n  - -# **Total de Verificados:** \`${totalUsers}\``)
        )
        .addSeparatorComponents(
            new SeparatorBuilder().setSpacing('Small').setDivider(true)
        )
        .addTextDisplayComponents(
            new TextDisplayBuilder().setContent(`## OAuth2:\n- **Informações Abaixo:**\n  - -# **Client Secret:** ${dbConfigs.get("WebSite.Oauth.clientSecret") ? `\`${dbConfigs.get("WebSite.Oauth.clientSecret")}\`` : "\`🔴 Não Configurado\`"}\n  - -# **Client ID:** ${dbConfigs.get("WebSite.Oauth.clientID") ? `\`${dbConfigs.get("WebSite.Oauth.clientID")}\`` : "\`🔴 Não Configurado\`"}\n  - -# **Link Verificação:**\n \`\`\`${uri}\`\`\``)
        )
        .addActionRowComponents(
            new ActionRowBuilder().addComponents(
                new ButtonBuilder().setCustomId("responseWebsiteSecret").setLabel("Client Secret").setEmoji("1246953149009367173").setStyle(1),
                new ButtonBuilder().setCustomId("responseWebsiteCopyUri").setLabel("Copiar Link Verificação").setEmoji("1414272218149687386").setStyle(2).setDisabled(dbConfigs.get("WebSite.Oauth.clientSecret") ? false : true),
                new ButtonBuilder().setCustomId("responseWebsiteCopyRedirect").setLabel("Copiar Redirect URL").setEmoji("1414272218149687386").setStyle(2).setDisabled(dbConfigs.get("WebSite.Oauth.clientSecret") ? false : true),
            )
        )
        .addActionRowComponents(
            new ActionRowBuilder().addComponents(
                new ButtonBuilder().setCustomId("responseWebsiteGenUri").setLabel("Regenerar URI").setEmoji("1246953228655132772").setStyle(2).setDisabled(dbConfigs.get("WebSite.Oauth.clientSecret") ? false : true),
            )
        );

    const messageData = {
        components: [container],
        flags: ["IsComponentsV2", "Ephemeral"]
    };

    await interaction.update(messageData);
}

async function panelBlacklist(interaction, client) {
    const blacklistIPs = dbConfigs.get("Blacklist.IPs");
    const blacklistUsers = dbConfigs.get("Blacklist.Users");

    const container = new ContainerBuilder()
        .addSectionComponents(
            new SectionBuilder()
                .addTextDisplayComponents(
                    new TextDisplayBuilder().setContent(`# \`💻\` ${interaction.guild.name} - Oauth`),
                    new TextDisplayBuilder().setContent(`- **Use as opções disponíveis abaixo para configurar IPs e usuários bloqueados do sistema.**`)
                )
                .setButtonAccessory(
                    new ButtonBuilder().setCustomId("responseHome").setLabel("Close").setEmoji("1453077263716319252").setStyle(4)
                )
        )
        .addSeparatorComponents(
            new SeparatorBuilder().setSpacing('Small').setDivider(true)
        )
        .addTextDisplayComponents(
            new TextDisplayBuilder().setContent(`## IPs:\n- **Informações Abaixo:**\n  - -# **IPs bloqueados:** \`${blacklistIPs.length}/25\``)
        )
        .addActionRowComponents(
            new ActionRowBuilder().addComponents(
                new StringSelectMenuBuilder()
                    .setCustomId("MenuNavegacaoBlacklistIPs")
                    .setPlaceholder("[📦] - Navegação de IPs")
                    .addOptions([
                        { label: "Adicionar IP", value: "responseBlacklistAddIP", emoji: "1453077487654404247" },
                        { label: "Remover IP", value: "responseBlacklistRemIP", emoji: "1453077279616798861" },
                        { label: "Visualizar IPs", value: "responseBlacklistListIPs", emoji: "1453080654966427800" }
                    ])
            )
        )
        .addSeparatorComponents(
            new SeparatorBuilder().setSpacing('Small').setDivider(true)
        )
        .addTextDisplayComponents(
            new TextDisplayBuilder().setContent(`## Usuários:\n- **Informações Abaixo:**\n  - -# **Usuários bloqueados:** \`${blacklistUsers.length}/25\``)
        )
        .addActionRowComponents(
            new ActionRowBuilder().addComponents(
                new StringSelectMenuBuilder()
                    .setCustomId("MenuNavegacaoBlacklistUsers")
                    .setPlaceholder("[📦] - Navegação de Usuários")
                    .addOptions([
                        { label: "Adicionar Usuário", value: "responseBlacklistAddUser", emoji: "1453077487654404247" },
                        { label: "Remover Usuário", value: "responseBlacklistRemUser", emoji: "1453077279616798861" },
                        { label: "Visualizar Usuários", value: "responseBlacklistListUsers", emoji: "1453080654966427800" }
                    ])
            )
        );

    const messageData = {
        components: [container],
        flags: ["IsComponentsV2", "Ephemeral"]
    };

    await interaction.update(messageData);
}

async function panelMessage(interaction, client) {
    const dbMessage = dbConfigs.get("Message.Botão");
    const messageJson = dbConfigs.get("Message.Json");
    const hasJsonConfig = messageJson && Object.keys(messageJson).length > 0;
    const clientID = dbConfigs.get("WebSite.Oauth.clientID");
    const clientSecret = dbConfigs.get("WebSite.Oauth.clientSecret");
    
    const isOAuthConfigured = clientID && clientSecret;
    const canPostMessage = hasJsonConfig && dbMessage.buttonName && isOAuthConfigured;

    const container = new ContainerBuilder()
        .addSectionComponents(
            new SectionBuilder()
                .addTextDisplayComponents(
                    new TextDisplayBuilder().setContent(`# \`💻\` ${interaction.guild.name} - Oauth`),
                    new TextDisplayBuilder().setContent(`- **Utilize as opções abaixo para personalizar a mensagem de verificação do sistema OAuth2.**`)
                )
                .setButtonAccessory(
                    new ButtonBuilder().setCustomId("responseHome").setLabel("Close").setEmoji("1453077263716319252").setStyle(4)
                )
        )
        .addSeparatorComponents(
            new SeparatorBuilder().setSpacing('Small').setDivider(true)
        )
        .addTextDisplayComponents(
            new TextDisplayBuilder().setContent(`- **Informações de Configuração:**\n  - -# **Json:** \`${hasJsonConfig ? "🟢 Configurado" : "🔴 Não Configurado"}\`\n  - -# **Nome do botão:** \`${dbMessage.buttonName ? dbMessage.buttonName : "🔴 Não configurado"}\`\n  - -# **Emoji do botão:** \`${dbMessage.buttonEmoji ? dbMessage.buttonEmoji : "🔴 Não configurado"}\`\n  - -# **Client ID:** \`${clientID ? "🟢 Configurado" : "🔴 Não Configurado"}\`\n  - -# **Client Secret:** \`${clientSecret ? "🟢 Configurado" : "🔴 Não Configurado"}\``)
        )
        .addSeparatorComponents(
            new SeparatorBuilder().setSpacing('Small').setDivider(true)
        )
        .addActionRowComponents(
            new ActionRowBuilder().addComponents(
                new StringSelectMenuBuilder()
                    .setCustomId("MenuNavegacaoMessage")
                    .setPlaceholder("[📦] - Navegação do painel")
                    .addOptions([
                        { label: "Importar JSON", description: "Importe a configuração da mensagem do Message Style", value: "responseImportJson", emoji: "1453077734711496839" },
                        { label: "Exportar JSON", description: "Exporte a configuração da mensagem de verificação.", value: "responseExportJson", emoji: "1453080840723632302" },
                        { label: "Limpar JSON", description: "Limpe a configuração da mensagem de verificação.", value: "responseResetMessage", emoji: "1453078946324156417" }
                    ])
            )
        )
        .addSeparatorComponents(
            new SeparatorBuilder().setSpacing('Small').setDivider(true)
        )
        .addActionRowComponents(
            new ActionRowBuilder().addComponents(
                new ButtonBuilder().setCustomId("responseButtonMessage").setLabel("Gerenciar botão").setEmoji("1453080638218567803").setStyle(1),
                new ButtonBuilder().setCustomId("responsePreviewJson").setLabel("Visualizar Preview").setEmoji("1453080654966427800").setStyle(1).setDisabled(!hasJsonConfig || !isOAuthConfigured),
                new ButtonBuilder().setURL("https://message.style/app/editor").setLabel("Abrir Editor").setEmoji("1453077743334981733").setStyle(5)
            )
        )
        .addSeparatorComponents(
            new SeparatorBuilder().setSpacing('Small').setDivider(true)
        )
        .addActionRowComponents(
            new ActionRowBuilder().addComponents(
                new ButtonBuilder().setCustomId("responsePostMessage").setLabel("Postar Mensagem").setEmoji("1453078919006654697").setStyle(3).setDisabled(!canPostMessage)
            )
        );

    const messageData = {
        components: [container],
        flags: ["IsComponentsV2", "Ephemeral"]
    };

    await interaction.update(messageData);
}

module.exports = {
    panel,
    panelPerms,
    panelDefinitions,
    panelWebsite,
    panelBlacklist,
    panelMessage
};
