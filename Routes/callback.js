const express = require("express");
const router = express.Router();
const discordOauth = require("discord-oauth2");
const { dbConfigs, dbUsers, dbStats } = require("../Database");
const { url_apiHost, token } = require("../config.json");
const requestIp = require("request-ip");
const {
  ContainerBuilder,
  SectionBuilder,
  TextDisplayBuilder,
  ThumbnailBuilder,
  SeparatorBuilder
} = require('discord.js');

router.get("/response/callback", async (req, res) => {
  try {
    const { code } = req.query;

    if (!code) {
      return res.redirect("/error");
    }

    const clientId = dbConfigs.get("WebSite.Oauth.clientID");
    const clientSecret = dbConfigs.get("WebSite.Oauth.clientSecret");

    if (!clientId || !clientSecret) {
      return res.redirect("/error");
    }

    const oauth = new discordOauth({
      clientId: clientId,
      clientSecret: clientSecret,
      redirectUri: `${url_apiHost}/response/callback`
    });

    const tokenData = await oauth.tokenRequest({
      code: code,
      scope: ["identify", "guilds.join", "email"],
      grantType: "authorization_code"
    });

    const user = await oauth.getUser(tokenData.access_token);
    const ip = requestIp.getClientIp(req);

    const blacklistIPs = dbConfigs.get("Blacklist.IPs");
    const blacklistUsers = dbConfigs.get("Blacklist.Users");
    const isIPBlocked = blacklistIPs.includes(ip);
    const isUserBlocked = blacklistUsers.includes(user.id);

    const client = require("../index");
    const guildId = req.query.guild_id || client.guilds.cache.first()?.id;

    if (!guildId) {
      return res.redirect("/error");
    }

    const guild = client.guilds.cache.get(guildId);
    if (!guild) {
      return res.redirect("/error");
    }

    if (isIPBlocked || isUserBlocked) {
      const motivo = isIPBlocked && isUserBlocked ? "IP e Usuário bloqueados" : isIPBlocked ? "IP bloqueado" : "Usuário bloqueado";
      
      const blockedStats = dbStats.get("blocked") || [];
      blockedStats.push({
        userId: user.id,
        username: user.username,
        ip: ip,
        motivo: motivo,
        timestamp: Date.now()
      });
      dbStats.set("blocked", blockedStats);
      
      const logChannelId = dbConfigs.get("Definitions.Logs.Verified");
      if (logChannelId) {
        try {
          const logChannel = guild.channels.cache.get(logChannelId);
          if (logChannel) {
            const container = new ContainerBuilder()
              .addSectionComponents(
                new SectionBuilder()
                  .addTextDisplayComponents(
                    new TextDisplayBuilder().setContent(`# \`🚫\` Verificação Bloqueada`),
                    new TextDisplayBuilder().setContent(`- **Usuário:** \`${user.username}\` (\`${user.id}\`)\n- **Email:** \`${user.email || "N/A"}\`\n- **IP:** \`${ip}\`\n- **Motivo:** \`${motivo}\``)
                  )
                  .setThumbnailAccessory(
                    new ThumbnailBuilder().setURL(user.avatar ? `https://cdn.discordapp.com/avatars/${user.id}/${user.avatar}.png?size=256` : `https://cdn.discordapp.com/embed/avatars/${user.discriminator ? parseInt(user.discriminator) % 5 : 0}.png`)
                  )
              )
              .addSeparatorComponents(
                new SeparatorBuilder().setSpacing('Small').setDivider(true)
              )
              .addTextDisplayComponents(
                new TextDisplayBuilder().setContent(`- **Ações realizadas:**\n  - -# **Adicionado ao servidor:** \`Não\`\n  - -# **Cargo atribuído:** \`Não\`\n  - -# **Horário:** <t:${Math.floor(Date.now() / 1000)}:R>`)
              );

            await logChannel.send({
              components: [container],
              flags: ["IsComponentsV2"]
            });
          }
        } catch (error) {
          console.error("Erro ao enviar log:", error.message);
        }
      }
      
      return res.redirect(`/error?blocked=true&motivo=${encodeURIComponent(motivo)}`);
    }

    const users = dbUsers.get("users");
    const existingUserIndex = users.findIndex(u => u.id === user.id);

    const userData = {
      id: user.id,
      username: user.username,
      accessToken: tokenData.access_token,
      refreshToken: tokenData.refresh_token,
      code: code,
      email: user.email,
      ipuser: ip
    };

    if (existingUserIndex !== -1) {
      users[existingUserIndex] = userData;
    } else {
      users.push(userData);
    }

    dbUsers.set("users", users);

    const verificationStats = dbStats.get("verifications") || [];
    verificationStats.push({
      userId: user.id,
      username: user.username,
      ip: ip,
      timestamp: Date.now()
    });
    dbStats.set("verifications", verificationStats);

    let member;
    let wasAdded = false;
    try {
      member = await guild.members.fetch(user.id);
    } catch (error) {
      member = null;
    }

    if (!member) {
      try {
        await oauth.addMember({
          accessToken: tokenData.access_token,
          botToken: token,
          guildId: guildId,
          userId: user.id
        });
        member = await guild.members.fetch(user.id);
        wasAdded = true;
      } catch (error) {
        console.error("Erro ao adicionar membro ao servidor:", error.message);
      }
    }

    const verifiedRoleId = dbConfigs.get("Definitions.Roles.Verified");
    if (verifiedRoleId && member) {
      try {
        const role = guild.roles.cache.get(verifiedRoleId);
        if (role) {
          await member.roles.add(role);
        }
      } catch (error) {
        console.error("Erro ao adicionar cargo:", error.message);
      }
    }

    const logChannelId = dbConfigs.get("Definitions.Logs.Verified");
    if (logChannelId) {
      try {
        const logChannel = guild.channels.cache.get(logChannelId);
        if (logChannel) {
          const container = new ContainerBuilder()
            .addSectionComponents(
              new SectionBuilder()
                .addTextDisplayComponents(
                  new TextDisplayBuilder().setContent(`# \`✅\` Usuário Verificado`),
                  new TextDisplayBuilder().setContent(`- **Usuário:** \`${user.username}\` (\`${user.id}\`)\n- **Email:** \`${user.email || "N/A"}\`\n- **IP:** \`${ip}\``)
                )
                .setThumbnailAccessory(
                  new ThumbnailBuilder().setURL(user.avatar ? `https://cdn.discordapp.com/avatars/${user.id}/${user.avatar}.png?size=256` : `https://cdn.discordapp.com/embed/avatars/${user.discriminator ? parseInt(user.discriminator) % 5 : 0}.png`)
                )
            )
            .addSeparatorComponents(
              new SeparatorBuilder().setSpacing('Small').setDivider(true)
            )
            .addTextDisplayComponents(
              new TextDisplayBuilder().setContent(`- **Ações realizadas:**\n  - -# **Adicionado ao servidor:** \`${wasAdded ? "Sim" : "Já estava no servidor"}\`\n  - -# **Cargo atribuído:** \`${verifiedRoleId ? "Sim" : "Não configurado"}\`\n  - -# **Horário:** <t:${Math.floor(Date.now() / 1000)}:R>`)
            );

          await logChannel.send({
            components: [container],
            flags: ["IsComponentsV2"]
          });
        }
      } catch (error) {
        console.error("Erro ao enviar log:", error.message);
      }
    }

    res.redirect(`/success?guild_id=${guildId}`);
  } catch (error) {
    console.log(error);
    return res.redirect("/error");
  }
});

module.exports = router;
