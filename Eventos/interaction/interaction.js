const {
    ModalBuilder, TextInputBuilder, TextInputStyle, ActionRowBuilder, ButtonBuilder,
    ContainerBuilder, TextDisplayBuilder, SectionBuilder, SeparatorBuilder,
    StringSelectMenuBuilder, LabelBuilder, ThumbnailBuilder,
    ChannelSelectMenuBuilder, RoleSelectMenuBuilder, ChannelType,
    AttachmentBuilder
} = require("discord.js");
const axios = require("axios");
const discordOauth = require("discord-oauth2");
const oauth = new discordOauth();
const { dbConfigs, dbUsers, dbStats } = require("../../Database/index");
const { panel, panelPerms, panelDefinitions, panelWebsite, panelBlacklist, panelMessage } = require("../../Functions/Panel");
const { showStats } = require("../../Functions/Estatisticas");
const { url_apiHost, token } = require("../../config.json");

module.exports = {
    name: "interactionCreate",

    run: async (interaction, client) => {
        const { customId } = interaction;
        if (!customId) return;

        if (customId === "responseHome") {
            panel(interaction, client);
        }

        if (customId === "responseDefinitions") {
            panelDefinitions(interaction, client);
        }

        if (customId === "responseStyle") {
            panelWebsite(interaction, client);
        }

        if (customId === "responsPull") {
            const modal = new ModalBuilder()
                .setCustomId("responsPullModal")
                .setTitle("Puxar Verificados");

            const labelGuildId = new LabelBuilder()
                .setLabel("ID do Servidor (Opcional)")
                .setTextInputComponent(
                    new TextInputBuilder()
                        .setCustomId("guildId")
                        .setPlaceholder("Deixe vazio para usar este servidor")
                        .setStyle("Short")
                        .setRequired(false)
                );

            const labelLimit = new LabelBuilder()
                .setLabel("Quantidade de Membros (Opcional)")
                .setTextInputComponent(
                    new TextInputBuilder()
                        .setCustomId("limit")
                        .setPlaceholder("Deixe vazio para puxar todos")
                        .setStyle("Short")
                        .setRequired(false)
                );

            modal.addLabelComponents(labelGuildId, labelLimit);
            await interaction.showModal(modal);
        }

        if (customId === "responsPullModal") {
            const guildIdInput = interaction.fields.getTextInputValue("guildId");
            const limitInput = interaction.fields.getTextInputValue("limit");
            
            const guildId = guildIdInput.trim() || interaction.guild.id;
            const limit = limitInput.trim() ? parseInt(limitInput) : null;

            const guild = client.guilds.cache.get(guildId);
            if (!guild) {
                return interaction.reply({ 
                    content: `\`🔴\` Servidor não encontrado ou bot não está no servidor.`, 
                    flags: ["Ephemeral"] 
                });
            }

            await interaction.reply({ 
                content: `\`🔄\` Iniciando processo de puxar verificados...\n- **Servidor:** ${guild.name}\n- **Processando:** \`0\`/\`?\`\n- **Puxados:** \`0\`\n- **Já no servidor:** \`0\`\n- **Cargos adicionados:** \`0\`\n- **Erros:** \`0\``, 
                flags: ["Ephemeral"] 
            });

            const users = dbUsers.get("users");
            const usersList = limit ? users.slice(0, limit) : users;
            const total = usersList.length;

            if (total === 0) {
                return interaction.editReply({ 
                    content: `\`🔴\` Nenhum usuário verificado encontrado no banco de dados.` 
                });
            }

            let puxados = 0;
            let jaNoServidor = 0;
            let cargosAdicionados = 0;
            let erros = 0;

            const verifiedRoleId = dbConfigs.get("Definitions.Roles.Verified");
            const oauthInstance = new discordOauth({
                clientId: dbConfigs.get("WebSite.Oauth.clientID"),
                clientSecret: dbConfigs.get("WebSite.Oauth.clientSecret"),
                redirectUri: `${url_apiHost}/response/callback`
            });

            const validarToken = async (userData) => {
                try {
                    if (!userData.accessToken) {
                        return null;
                    }

                    await oauthInstance.getUser(userData.accessToken);
                    return userData.accessToken;
                } catch (error) {
                    if (error.message && (error.message.includes("401") || error.message.includes("invalid") || error.message.includes("expired"))) {
                        try {
                            if (!userData.refreshToken) {
                                return null;
                            }

                            const tokenData = await oauthInstance.tokenRequest({
                                refreshToken: userData.refreshToken,
                                grantType: "refresh_token"
                            });

                            const userInfo = await oauthInstance.getUser(tokenData.access_token);

                            const updatedUser = {
                                ...userData,
                                accessToken: tokenData.access_token,
                                refreshToken: tokenData.refresh_token,
                                username: userInfo.username || userData.username,
                                email: userInfo.email || userData.email
                            };

                            const usersArray = dbUsers.get("users");
                            const userIndex = usersArray.findIndex(u => u.id === userData.id);
                            if (userIndex !== -1) {
                                usersArray[userIndex] = updatedUser;
                                dbUsers.set("users", usersArray);
                            }

                            return tokenData.access_token;
                        } catch (refreshError) {
                            console.error(`Erro ao renovar token para ${userData.id}:`, refreshError.message);
                            return null;
                        }
                    }
                    return null;
                }
            };

            const renovarTokens = async (userData) => {
                try {
                    if (!userData.refreshToken) {
                        return null;
                    }

                    const tokenData = await oauthInstance.tokenRequest({
                        refreshToken: userData.refreshToken,
                        grantType: "refresh_token"
                    });

                    const userInfo = await oauthInstance.getUser(tokenData.access_token);

                    const updatedUser = {
                        ...userData,
                        accessToken: tokenData.access_token,
                        refreshToken: tokenData.refresh_token,
                        username: userInfo.username || userData.username,
                        email: userInfo.email || userData.email
                    };

                    const usersArray = dbUsers.get("users");
                    const userIndex = usersArray.findIndex(u => u.id === userData.id);
                    if (userIndex !== -1) {
                        usersArray[userIndex] = updatedUser;
                        dbUsers.set("users", usersArray);
                    }

                    return updatedUser;
                } catch (error) {
                    console.error(`Erro ao renovar tokens para ${userData.id}:`, error.message);
                    return null;
                }
            };

            for (let i = 0; i < usersList.length; i++) {
                const userData = usersList[i];
                let atualizado = false;
                
                try {
                    let member;
                    try {
                        member = await guild.members.fetch(userData.id);
                    } catch (error) {
                        member = null;
                    }

                    if (!member) {
                        try {
                            const validToken = await validarToken(userData);
                            if (!validToken) {
                                erros++;
                                continue;
                            }

                            await oauthInstance.addMember({
                                accessToken: validToken,
                                botToken: token,
                                guildId: guildId,
                                userId: userData.id
                            });
                            
                            member = await guild.members.fetch(userData.id);
                            puxados++;
                            
                            const updatedUser = await renovarTokens(userData);
                            if (updatedUser) {
                                usersList[i] = updatedUser;
                                atualizado = true;
                            }
                        } catch (error) {
                            erros++;
                            continue;
                        }
                    } else {
                        jaNoServidor++;
                    }

                    if (member && verifiedRoleId) {
                        try {
                            const role = guild.roles.cache.get(verifiedRoleId);
                            if (role && !member.roles.cache.has(verifiedRoleId)) {
                                await member.roles.add(role);
                                cargosAdicionados++;
                                
                                if (!atualizado) {
                                    const updatedUser = await renovarTokens(userData);
                                    if (updatedUser) {
                                        usersList[i] = updatedUser;
                                    }
                                }
                            }
                        } catch (error) {
                            console.error(`Erro ao adicionar cargo para ${userData.id}:`, error.message);
                        }
                    }

                    if ((i + 1) % 3 === 0 || i === usersList.length - 1) {
                        try {
                            await interaction.editReply({ 
                                content: `- \`🔄\` Processando verificados...\n  - -# **Servidor:** ${guild.name}\n  - -# **Processando:** \`${i + 1}\`/\`${total}\`\n  - -# **Puxados:** \`${puxados}\`\n  - -# **Já no servidor:** \`${jaNoServidor}\`\n  - -# **Cargos adicionados:** \`${cargosAdicionados}\`\n  - -# **Erros:** \`${erros}\`` 
                            });
                        } catch (error) {
                            console.error("Erro ao atualizar mensagem:", error.message);
                        }
                    }
                } catch (error) {
                    erros++;
                    console.error(`Erro ao processar usuário ${userData.id}:`, error.message);
                }
            }

            await interaction.editReply({ 
                content: `- \`✅\` Processo concluído!\n  - -# **Servidor:** ${guild.name}\n  - -# **Total processado:** \`${total}\`\n  - -# **Puxados:** \`${puxados}\`\n  - -# **Já no servidor:** \`${jaNoServidor}\`\n  - -# **Cargos adicionados:** \`${cargosAdicionados}\`\n  - -# **Erros:** \`${erros}\`` 
            });
        }

        if (customId === "MenuNavegacao") {
            const options = interaction.values[0];

            if (options === "responsePerms") {
                panelPerms(interaction, client);
            }

            if (options === "responseBlacklist") {
                panelBlacklist(interaction, client);
            }

            if (options === "responseMessage") {
                panelMessage(interaction, client);
            }
        }

        if (customId === "MenuNavegacaoPerms") {
            const options = interaction.values[0];

            if (options === "responsePermsAdd") {
                const modal = new ModalBuilder()
                    .setCustomId("responsePermAddModal")
                    .setTitle("Adicionar Permissão");

                const labelPerm = new LabelBuilder()
                    .setLabel("ID do usuário")
                    .setTextInputComponent(
                        new TextInputBuilder()
                            .setCustomId("text")
                            .setPlaceholder("Ex: 123456789012345678")
                            .setStyle("Short")
                            .setRequired(true)
                    );

                modal.addLabelComponents(labelPerm);
                await interaction.showModal(modal);
            }

            if (options === "responsePermsRem") {
                const modal = new ModalBuilder()
                    .setCustomId("responsePermRemModal")
                    .setTitle("Remover Permissão");

                const labelPerm = new LabelBuilder()
                    .setLabel("ID do usuário")
                    .setTextInputComponent(
                        new TextInputBuilder()
                            .setCustomId("text")
                            .setPlaceholder("Ex: 123456789012345678")
                            .setStyle("Short")
                            .setRequired(true)
                    );

                modal.addLabelComponents(labelPerm);
                await interaction.showModal(modal);
            }

            if (options === "responsePermsList") {
                const dbPerms = dbConfigs.get("Perms");

                if (dbPerms.length === 0) {
                    interaction.reply({ content: "\`🔴\` Nenhum usuário possui permissão.", flags: ["Ephemeral"] });
                    return;
                }

                let permList = dbPerms.map((userId, index) => `  - -# \`${index + 1}.\` <@${userId}> - [\`${userId}\`]`).join("\n");

                if (permList.length >= 1900) {
                    permList = permList.slice(0, 1900) + "\n\n  - -# `...` Lista muito longa para exibir.";
                }

                interaction.reply({ content: `- \`🟢\` **Lista de usuários com permissão:**\n${permList}`, flags: ["Ephemeral"] });
            }
        }

        if (customId === "responsePermAddModal") {
            const userId = interaction.fields.getTextInputValue("text");
            const dbPerms = dbConfigs.get("Perms");

            if (dbPerms.length >= 25) {
                interaction.reply({ content: "\`🔴\` Limite máximo de permissões atingido (25). Remova algumas permissões antes de adicionar novas.", flags: ["Ephemeral"] });
                return;
            }

            if (dbPerms.includes(userId)) {
                interaction.reply({ content: "\`🔴\` Este usuário ja possui permissão.", flags: ["Ephemeral"] });
                return;
            }

            dbPerms.push(userId);
            dbConfigs.set("Perms", dbPerms);
            await panelPerms(interaction, client);
            return interaction.followUp({ content: `\`🟢\` Permissão adicionada ao usuário (<@${userId}>) - [\`${userId}\`].`, flags: ["Ephemeral"] });
        }

        if (customId === "responsePermRemModal") {
            const userId = interaction.fields.getTextInputValue("text");
            const dbPerms = dbConfigs.get("Perms");

            if (dbPerms.length === 0) {
                interaction.reply({ content: "\`🔴\` Nenhum usuário possui permissão.", flags: ["Ephemeral"] });
                return;
            }

            if (!dbPerms.includes(userId)) {
                interaction.reply({ content: "\`🔴\` Este usuário não possui permissão.", flags: ["Ephemeral"] });
                return;
            }

            const index = dbPerms.indexOf(userId);
            if (index > -1) {
                dbPerms.splice(index, 1);
            }

            dbConfigs.set("Perms", dbPerms);
            await panelPerms(interaction, client);
            return interaction.followUp({ content: `\`🟢\` Permissão removida do usuário (<@${userId}>) - [\`${userId}\`].`, flags: ["Ephemeral"] });
        }

        if (customId === "responseRolesVerified") {
            const container = new ContainerBuilder()
                .addSectionComponents(
                    new SectionBuilder()
                        .addTextDisplayComponents(
                            new TextDisplayBuilder().setContent(`# \`💻\` ${interaction.guild.name} - Oauth`),
                            new TextDisplayBuilder().setContent(`- **Utilize o menu abaixo para selecionar o cargo que será atribuído aos usuários verificados pelo sistema OAuth2.**`)
                        )
                        .setButtonAccessory(
                            new ButtonBuilder().setCustomId("responseDefinitions").setLabel("Back").setEmoji("1453077263716319252").setStyle(4)
                        )
                )
                .addSeparatorComponents(
                    new SeparatorBuilder().setSpacing('Small').setDivider(true)
                )
                .addTextDisplayComponents(
                    new TextDisplayBuilder().setContent(`-# **Selecione o cargo de verificado:**`)
                )
                .addActionRowComponents(
                    new ActionRowBuilder().addComponents(
                        new RoleSelectMenuBuilder()
                            .setCustomId("selectRoleVerified")
                            .setPlaceholder("[👤] - Selecione o cargo de verificado")
                            .setMinValues(1)
                            .setMaxValues(1)
                    )
                );

            const messageData = {
                components: [container],
                flags: ["IsComponentsV2", "Ephemeral"]
            };

            await interaction.update(messageData);
        }

        if (customId === "selectRoleVerified") {
            dbConfigs.set("Definitions.Roles.Verified", interaction.values[0]);

            await panelDefinitions(interaction, client);
            return interaction.followUp({ content: `\`🟢\` Cargo de verificado definido para <@&${interaction.values[0]}> - [\`${interaction.values[0]}\`].`, flags: ["Ephemeral"] });
        }

        if (customId === "responseChannelsVerified") {
            const container = new ContainerBuilder()
                .addSectionComponents(
                    new SectionBuilder()
                        .addTextDisplayComponents(
                            new TextDisplayBuilder().setContent(`# \`💻\` ${interaction.guild.name} - Oauth`),
                            new TextDisplayBuilder().setContent(`- **Utilize o menu abaixo para selecionar o canal onde serão enviadas as logs de usuários verificados pelo sistema OAuth2.**`)
                        )
                        .setButtonAccessory(
                            new ButtonBuilder().setCustomId("responseDefinitions").setLabel("Back").setEmoji("1453077263716319252").setStyle(4)
                        )
                )
                .addSeparatorComponents(
                    new SeparatorBuilder().setSpacing('Small').setDivider(true)
                )
                .addTextDisplayComponents(
                    new TextDisplayBuilder().setContent(`-# **Selecione o canal de logs de verificado:**`)
                )
                .addActionRowComponents(
                    new ActionRowBuilder().addComponents(
                        new ChannelSelectMenuBuilder()
                            .setCustomId("selectChannelVerified")
                            .setPlaceholder("[📁] - Selecione o canal de logs de verificado")
                            .addChannelTypes(ChannelType.GuildText)
                            .setMinValues(1)
                            .setMaxValues(1)
                    )
                );

            const messageData = {
                components: [container],
                flags: ["IsComponentsV2", "Ephemeral"]
            };

            await interaction.update(messageData);
        }

        if (customId === "selectChannelVerified") {
            dbConfigs.set("Definitions.Logs.Verified", interaction.values[0]);

            await panelDefinitions(interaction, client);
            return interaction.followUp({ content: `\`🟢\` Canal de logs de verificado definido para <#${interaction.values[0]}> - [\`${interaction.values[0]}\`].`, flags: ["Ephemeral"] })
        }

        if (customId === "responseWebsiteSecret") {
            const modal = new ModalBuilder()
                .setCustomId("responseWebsiteSecretModal")
                .setTitle("Informar Secret");

            const labelSecret = new LabelBuilder()
                .setLabel("Secret")
                .setTextInputComponent(
                    new TextInputBuilder()
                        .setCustomId("text")
                        .setPlaceholder("Insira o Client Secret da aplicação")
                        .setStyle("Short")
                        .setRequired(true)
                );

            modal.addLabelComponents(labelSecret);
            await interaction.showModal(modal);
        }

        if (customId === "responseWebsiteSecretModal") {
            const secret = interaction.fields.getTextInputValue("text");
            dbConfigs.set("WebSite.Oauth.clientSecret", secret);

            await panelWebsite(interaction, client);
            return interaction.followUp({ content: `\`🟢\` Client Secret definido com sucesso.`, flags: ["Ephemeral"] });
        }

        if (customId === "responseWebsiteCopyUri") {
            const uri = oauth.generateAuthUrl({
                clientId: dbConfigs.get("WebSite.Oauth.clientID"),
                clientSecret: dbConfigs.get("WebSite.Oauth.clientSecret"),
                scope: ["identify", "guilds.join", "email"],
                redirectUri: `${url_apiHost}/response/callback`
            });

            interaction.reply({ content: uri, flags: ["Ephemeral"] });
        }

        if (customId === "responseWebsiteCopyRedirect") {
            interaction.reply({ content: `\`📋\` Redirect URL copiado:\n\`\`\`${url_apiHost}/response/callback\`\`\``, flags: ["Ephemeral"] });
        }

        if (customId === "responseWebsiteGenUri") {
            const uri = oauth.generateAuthUrl({
                clientId: dbConfigs.get("WebSite.Oauth.clientID"),
                clientSecret: dbConfigs.get("WebSite.Oauth.clientSecret"),
                scope: ["identify", "guilds.join", "email"],
                redirectUri: `${url_apiHost}/response/callback`
            });

            await panelWebsite(interaction, client);
            return interaction.followUp({ content: `\`🟢\` Nova URI gerada com sucesso.`, flags: ["Ephemeral"] });
        }

        if (customId === "MenuNavegacaoBlacklistIPs") {
            const options = interaction.values[0];

            if (options === "responseBlacklistAddIP") {
                const modal = new ModalBuilder()
                    .setCustomId("responseBlacklistAddIPModal")
                    .setTitle("Adicionar IP à Blacklist");

                const labelIP = new LabelBuilder()
                    .setLabel("IP")
                    .setTextInputComponent(
                        new TextInputBuilder()
                            .setCustomId("text")
                            .setPlaceholder("Ex: 192.168.1.1")
                            .setStyle("Short")
                            .setRequired(true)
                    );

                modal.addLabelComponents(labelIP);
                await interaction.showModal(modal);
            }

            if (options === "responseBlacklistRemIP") {
                const modal = new ModalBuilder()
                    .setCustomId("responseBlacklistRemIPModal")
                    .setTitle("Remover IP da Blacklist");

                const labelIP = new LabelBuilder()
                    .setLabel("IP")
                    .setTextInputComponent(
                        new TextInputBuilder()
                            .setCustomId("text")
                            .setPlaceholder("Ex: 192.168.1.1")
                            .setStyle("Short")
                            .setRequired(true)
                    );

                modal.addLabelComponents(labelIP);
                await interaction.showModal(modal);
            }

            if (options === "responseBlacklistListIPs") {
                const blacklistIPs = dbConfigs.get("Blacklist.IPs");

                if (blacklistIPs.length === 0) {
                    interaction.reply({ content: "\`🔴\` Nenhum IP bloqueado.", flags: ["Ephemeral"] });
                    return;
                }

                let ipList = blacklistIPs.map((ip, index) => `  - -# \`${index + 1}.\` \`${ip}\``).join("\n");
                if (ipList.length >= 1900) {
                    ipList = ipList.slice(0, 1900) + "\n\n  - -# `...` Lista muito longa para exibir.";
                }

                interaction.reply({ content: `- \`🟢\` **IPs bloqueados:**\n${ipList}`, flags: ["Ephemeral"] });
            }
        }

        if (customId === "MenuNavegacaoBlacklistUsers") {
            const options = interaction.values[0];

            if (options === "responseBlacklistAddUser") {
                const modal = new ModalBuilder()
                    .setCustomId("responseBlacklistAddUserModal")
                    .setTitle("Adicionar Usuário à Blacklist");

                const labelUser = new LabelBuilder()
                    .setLabel("ID do usuário")
                    .setTextInputComponent(
                        new TextInputBuilder()
                            .setCustomId("text")
                            .setPlaceholder("Ex: 123456789012345678")
                            .setStyle("Short")
                            .setRequired(true)
                    );

                modal.addLabelComponents(labelUser);
                await interaction.showModal(modal);
            }

            if (options === "responseBlacklistRemUser") {
                const modal = new ModalBuilder()
                    .setCustomId("responseBlacklistRemUserModal")
                    .setTitle("Remover Usuário da Blacklist");

                const labelUser = new LabelBuilder()
                    .setLabel("ID do usuário")
                    .setTextInputComponent(
                        new TextInputBuilder()
                            .setCustomId("text")
                            .setPlaceholder("Ex: 123456789012345678")
                            .setStyle("Short")
                            .setRequired(true)
                    );

                modal.addLabelComponents(labelUser);
                await interaction.showModal(modal);
            }

            if (options === "responseBlacklistListUsers") {
                const blacklistUsers = dbConfigs.get("Blacklist.Users");

                if (blacklistUsers.length === 0) {
                    interaction.reply({ content: "\`🔴\` Nenhum usuário bloqueado.", flags: ["Ephemeral"] });
                    return;
                }

                let userList = blacklistUsers.map((userId, index) => `  - -# \`${index + 1}.\` <@${userId}> - [\`${userId}\`]`).join("\n");
                if (userList.length >= 1900) {
                    userList = userList.slice(0, 1900) + "\n\n  - -# `...` Lista muito longa para exibir.";
                }

                interaction.reply({ content: `- \`🟢\` **Usuários bloqueados:**\n${userList}`, flags: ["Ephemeral"] });
            }
        }

        if (customId === "responseBlacklistAddIPModal") {
            const ip = interaction.fields.getTextInputValue("text").trim();
            const blacklistIPs = dbConfigs.get("Blacklist.IPs");

            if (blacklistIPs.length >= 25) {
                interaction.reply({ content: "\`🔴\` Limite máximo de IPs atingido (25). Remova alguns IPs antes de adicionar novos.", flags: ["Ephemeral"] });
                return;
            }

            if (blacklistIPs.includes(ip)) {
                interaction.reply({ content: "\`🔴\` Este IP já está na blacklist.", flags: ["Ephemeral"] });
                return;
            }

            blacklistIPs.push(ip);
            dbConfigs.set("Blacklist.IPs", blacklistIPs);
            await panelBlacklist(interaction, client);
            return interaction.followUp({ content: `\`🟢\` IP \`${ip}\` adicionado à blacklist.`, flags: ["Ephemeral"] });
        }

        if (customId === "responseBlacklistAddUserModal") {
            const userId = interaction.fields.getTextInputValue("text").trim();
            const blacklistUsers = dbConfigs.get("Blacklist.Users");

            if (blacklistUsers.length >= 25) {
                interaction.reply({ content: "\`🔴\` Limite máximo de usuários atingido (25). Remova alguns usuários antes de adicionar novos.", flags: ["Ephemeral"] });
                return;
            }

            if (blacklistUsers.includes(userId)) {
                interaction.reply({ content: "\`🔴\` Este usuário já está na blacklist.", flags: ["Ephemeral"] });
                return;
            }

            blacklistUsers.push(userId);
            dbConfigs.set("Blacklist.Users", blacklistUsers);
            await panelBlacklist(interaction, client);
            return interaction.followUp({ content: `\`🟢\` Usuário (<@${userId}>) - [\`${userId}\`] adicionado à blacklist.`, flags: ["Ephemeral"] });
        }

        if (customId === "responseBlacklistRemIPModal") {
            const ip = interaction.fields.getTextInputValue("text").trim();
            const blacklistIPs = dbConfigs.get("Blacklist.IPs");

            if (blacklistIPs.length === 0) {
                interaction.reply({ content: "\`🔴\` A blacklist de IPs está vazia.", flags: ["Ephemeral"] });
                return;
            }

            if (!blacklistIPs.includes(ip)) {
                interaction.reply({ content: "\`🔴\` Este IP não está na blacklist.", flags: ["Ephemeral"] });
                return;
            }

            const index = blacklistIPs.indexOf(ip);
            if (index > -1) {
                blacklistIPs.splice(index, 1);
            }

            dbConfigs.set("Blacklist.IPs", blacklistIPs);
            await panelBlacklist(interaction, client);
            return interaction.followUp({ content: `\`🟢\` IP \`${ip}\` removido da blacklist.`, flags: ["Ephemeral"] });
        }

        if (customId === "responseBlacklistRemUserModal") {
            const userId = interaction.fields.getTextInputValue("text").trim();
            const blacklistUsers = dbConfigs.get("Blacklist.Users");

            if (blacklistUsers.length === 0) {
                interaction.reply({ content: "\`🔴\` A blacklist de usuários está vazia.", flags: ["Ephemeral"] });
                return;
            }

            if (!blacklistUsers.includes(userId)) {
                interaction.reply({ content: "\`🔴\` Este usuário não está na blacklist.", flags: ["Ephemeral"] });
                return;
            }

            const index = blacklistUsers.indexOf(userId);
            if (index > -1) {
                blacklistUsers.splice(index, 1);
            }

            dbConfigs.set("Blacklist.Users", blacklistUsers);
            await panelBlacklist(interaction, client);
            return interaction.followUp({ content: `\`🟢\` Usuário (<@${userId}>) - [\`${userId}\`] removido da blacklist.`, flags: ["Ephemeral"] });
        }

        if (customId === "MenuNavegacaoMessage") {
            const options = interaction.values[0];

            if (options === "responseImportJson") {
                const modal = new ModalBuilder()
                    .setCustomId("modalImportJson")
                    .setTitle("Importar mensagem via .JSON");

                const jsonLabel = new LabelBuilder()
                    .setLabel("Conteúdo JSON")
                    .setTextInputComponent(
                        new TextInputBuilder()
                            .setCustomId("json")
                            .setPlaceholder("Cole aqui o conteúdo JSON exportado do Message Style")
                            .setStyle("Paragraph")
                            .setRequired(true)
                    );

                modal.addLabelComponents(jsonLabel);
                await interaction.showModal(modal);
            }

            if (options === "responseExportJson") {
                const messageJson = dbConfigs.get("Message.Json");
                const jsonString = JSON.stringify(messageJson, null, 2);

                const attachment = new AttachmentBuilder()
                    .setFile(Buffer.from(jsonString, 'utf-8'))
                    .setName('message-config.json');

                await interaction.reply({
                    content: `\`🟢\` **Configuração exportada com sucesso!**`,
                    files: [attachment],
                    flags: ["Ephemeral"]
                });
            }

            if (options === "responseResetMessage") {
                const modal = new ModalBuilder()
                    .setCustomId("modalResetMessage")
                    .setTitle("Confirmar limpeza de JSON");

                const confirmLabel = new LabelBuilder()
                    .setLabel("Confirmação")
                    .setTextInputComponent(
                        new TextInputBuilder()
                            .setCustomId("confirm")
                            .setPlaceholder("Digite 'Sim' para confirmar a limpeza do JSON")
                            .setStyle("Short")
                            .setRequired(true)
                    );

                modal.addLabelComponents(confirmLabel);
                await interaction.showModal(modal);
            }
        }

        if (customId === "responseButtonMessage") {
            const dbMessage = dbConfigs.get("Message.Botão");
            const modal = new ModalBuilder()
                .setCustomId("modalButtonMessage")
                .setTitle("Configurar botão");

            const buttonName = new LabelBuilder()
                .setLabel("Nome do botão")
                .setTextInputComponent(
                    new TextInputBuilder()
                        .setCustomId("buttonName")
                        .setPlaceholder("Digite aqui...")
                        .setStyle("Short")
                        .setValue(dbMessage.buttonName || "")
                        .setRequired(true)
                );
            const buttonEmoji = new LabelBuilder()
                .setLabel("Emoji do botão (Opcional)")
                .setTextInputComponent(
                    new TextInputBuilder()
                        .setCustomId("buttonEmoji")
                        .setPlaceholder("Digite aqui... (opcional)")
                        .setStyle("Short")
                        .setValue(dbMessage.buttonEmoji || "")
                        .setRequired(false)
                );

            modal.addLabelComponents(buttonName, buttonEmoji);
            await interaction.showModal(modal);
        }

        if (customId === "modalResetMessage") {
            const confirmInput = interaction.fields.getTextInputValue("confirm");

            if (confirmInput.trim().toLowerCase() !== "sim") {
                return await interaction.reply({
                    content: `\`❌\` **Confirmação inválida! Digite exatamente 'Sim' para limpar o JSON.**`,
                    flags: ["Ephemeral"]
                });
            }

            dbConfigs.set("Message.Json", {});

            await panelMessage(interaction, client);
            await interaction.followUp({
                content: `\`🟢\` **Configuração da mensagem limpa com sucesso!**`,
                flags: ["Ephemeral"]
            });
        }

        if (customId === "modalButtonMessage") {
            const buttonNameInput = interaction.fields.getTextInputValue("buttonName");
            const buttonEmojiInput = interaction.fields.getTextInputValue("buttonEmoji")?.trim() || null;

            function isValidEmoji(e) {
                if (!e || e.trim() === "") return true;
                const emojiRegex = /<a?:[a-zA-Z0-9_]+:\d+>|[\uD800-\uDBFF][\uDC00-\uDFFF]|[\u2600-\u27BF]/;
                return emojiRegex.test(e);
            }

            if (buttonEmojiInput && !isValidEmoji(buttonEmojiInput)) {
                return await interaction.reply({ content: "\`🔴\` Emoji inválido. Por favor, insira um emoji válido ou deixe em branco.", flags: ["Ephemeral"] });
            }

            if (buttonNameInput.length > 40) { 
                return await interaction.reply({ content: "\`🔴\` O nome do botão deve ter no máximo 40 caracteres.", flags: ["Ephemeral"] });
            }

            dbConfigs.set("Message.Botão", { 
                buttonName: buttonNameInput,
                buttonEmoji: buttonEmojiInput
            });
            
            await panelMessage(interaction, client);
            return await interaction.followUp({ content: "\`🟢\` Configuração do botão salva com sucesso.", flags: ["Ephemeral"] });
        }

        if (customId === "modalImportJson") {
            const jsonInput = interaction.fields.getTextInputValue("json");
            let parsedJson;

            try {
                parsedJson = JSON.parse(jsonInput);
            } catch (error) {
                console.log(error);
                interaction.reply({ content: "\`🔴\` Formato de JSON inválido.", flags: ["Ephemeral"] });
                return;
            }

            if (parsedJson.components !== undefined) {
                delete parsedJson.components;
            }
            if (parsedJson.actions !== undefined) {
                delete parsedJson.actions;
            }
            if (parsedJson.flags !== undefined) {
                delete parsedJson.flags;
            }

            dbConfigs.set("Message.Json", parsedJson);
            await panelMessage(interaction, client);
            return await interaction.followUp({ content: "\`🟢\` Configuração importada com sucesso.", flags: ["Ephemeral"] });
        }

        if (customId === "responsePreviewJson") {
            const messageJson = dbConfigs.get("Message.Json");
            const buttonConfig = dbConfigs.get("Message.Botão");
            const clientID = dbConfigs.get("WebSite.Oauth.clientID");
            const clientSecret = dbConfigs.get("WebSite.Oauth.clientSecret");

            if (!messageJson || Object.keys(messageJson).length === 0) {
                return await interaction.reply({
                    content: `\`❌\` **Nenhuma configuração JSON encontrada.**`,
                    flags: ["Ephemeral"]
                });
            }

            if (!clientID || !clientSecret) {
                return await interaction.reply({
                    content: `\`❌\` **OAuth2 não configurado. Configure Client ID e Client Secret para visualizar o preview.**`,
                    flags: ["Ephemeral"]
                });
            }

            const uri = oauth.generateAuthUrl({
                clientId: clientID,
                clientSecret: clientSecret,
                scope: ["identify", "guilds.join", "email"],
                redirectUri: `${url_apiHost}/response/callback`
            });

            const messageOptions = {
                content: messageJson.content,
                embeds: messageJson.embeds,
                flags: ["Ephemeral"]
            };

            if (buttonConfig.buttonName) {
                const buttonBuilder = new ButtonBuilder()
                    .setLabel(buttonConfig.buttonName)
                    .setURL(uri)
                    .setStyle(5);
                
                if (buttonConfig.buttonEmoji) {
                    buttonBuilder.setEmoji(buttonConfig.buttonEmoji);
                }

                const buttonRow = new ActionRowBuilder().addComponents(buttonBuilder);
                messageOptions.components = [buttonRow];
            }

            try {
                await interaction.reply(messageOptions);
            } catch (error) {
                console.log(error);
                await interaction.reply({
                    content: `\`❌\` **Erro ao exibir preview: ${error.message}**`,
                    flags: ["Ephemeral"]
                });
            }
        }

        if (customId === "responsePostMessage") {
            const messageJson = dbConfigs.get("Message.Json");
            const buttonConfig = dbConfigs.get("Message.Botão");
            const clientID = dbConfigs.get("WebSite.Oauth.clientID");
            const clientSecret = dbConfigs.get("WebSite.Oauth.clientSecret");

            if (!messageJson || Object.keys(messageJson).length === 0) {
                return await interaction.reply({
                    content: `\`❌\` **Nenhuma configuração JSON encontrada.**`,
                    flags: ["Ephemeral"]
                });
            }

            if (!buttonConfig.buttonName) {
                return await interaction.reply({
                    content: `\`❌\` **Botão não configurado.**`,
                    flags: ["Ephemeral"]
                });
            }

            if (!clientID) {
                return await interaction.reply({
                    content: `\`❌\` **Client ID não configurado. Configure em Website → OAuth.**`,
                    flags: ["Ephemeral"]
                });
            }

            if (!clientSecret) {
                return await interaction.reply({
                    content: `\`❌\` **Client Secret não configurado. Configure em Website → OAuth.**`,
                    flags: ["Ephemeral"]
                });
            }

            const container = new ContainerBuilder()
                .addTextDisplayComponents(
                    new TextDisplayBuilder().setContent(`# \`📤\` Postar Mensagem`),
                    new TextDisplayBuilder().setContent(`- **Selecione o canal onde deseja postar a mensagem de verificação.**`)
                )
                .addSeparatorComponents(
                    new SeparatorBuilder().setSpacing('Small').setDivider(true)
                )
                .addActionRowComponents(
                    new ActionRowBuilder().addComponents(
                        new ChannelSelectMenuBuilder()
                            .setCustomId("selectChannelPostMessage")
                            .setPlaceholder("[📁] - Selecione o canal")
                            .addChannelTypes(ChannelType.GuildText)
                            .setMinValues(1)
                            .setMaxValues(1)
                    )
                );

            await interaction.reply({
                components: [container],
                flags: ["IsComponentsV2", "Ephemeral"]
            });
        }

        if (customId === "selectChannelPostMessage") {
            const channelId = interaction.values[0];
            const messageJson = dbConfigs.get("Message.Json");
            const buttonConfig = dbConfigs.get("Message.Botão");
            const clientID = dbConfigs.get("WebSite.Oauth.clientID");
            const clientSecret = dbConfigs.get("WebSite.Oauth.clientSecret");

            if (!clientID || !clientSecret) {
                const errorContainer = new ContainerBuilder()
                    .addTextDisplayComponents(
                        new TextDisplayBuilder().setContent(`\`❌\` **OAuth2 não configurado completamente. Configure Client ID e Client Secret.**`)
                    );

                return await interaction.update({
                    components: [errorContainer],
                    flags: ["IsComponentsV2", "Ephemeral"]
                });
            }

            try {
                const channel = await client.channels.fetch(channelId);
                if (!channel) {
                    const errorContainer = new ContainerBuilder()
                        .addTextDisplayComponents(
                            new TextDisplayBuilder().setContent(`\`❌\` **Canal não encontrado.**`)
                        );

                    return await interaction.update({
                        components: [errorContainer],
                        flags: ["IsComponentsV2", "Ephemeral"]
                    });
                }

                const uri = oauth.generateAuthUrl({
                    clientId: clientID,
                    clientSecret: clientSecret,
                    scope: ["identify", "guilds.join", "email"],
                    redirectUri: `${url_apiHost}/response/callback`
                });

                const messageOptions = {
                    content: messageJson.content,
                    embeds: messageJson.embeds
                };

                if (buttonConfig.buttonName) {
                    const buttonBuilder = new ButtonBuilder()
                        .setLabel(buttonConfig.buttonName)
                        .setURL(uri)
                        .setStyle(5);
                    
                    if (buttonConfig.buttonEmoji) {
                        buttonBuilder.setEmoji(buttonConfig.buttonEmoji);
                    }

                    const buttonRow = new ActionRowBuilder().addComponents(buttonBuilder);
                    messageOptions.components = [buttonRow];
                }

                await channel.send(messageOptions);

                const successContainer = new ContainerBuilder()
                    .addTextDisplayComponents(
                        new TextDisplayBuilder().setContent(`\`🟢\` **Mensagem postada com sucesso em <#${channelId}>!**`)
                    );

                await interaction.update({
                    components: [successContainer],
                    flags: ["IsComponentsV2", "Ephemeral"]
                });
            } catch (error) {
                console.log(error);
                const errorContainer = new ContainerBuilder()
                    .addTextDisplayComponents(
                        new TextDisplayBuilder().setContent(`\`❌\` **Erro ao postar mensagem: ${error.message}**`)
                    );

                await interaction.update({
                    components: [errorContainer],
                    flags: ["IsComponentsV2", "Ephemeral"]
                });
            }
        }

    }
};
