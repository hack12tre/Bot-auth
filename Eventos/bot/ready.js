const { ActivityType } = require("discord.js");
const colors = require("colors");
const axios = require("axios");
const { dbConfigs } = require("../../Database/index");

module.exports = {
  name: "clientReady",
  run: async (client) => {
    console.clear();
    console.log(`${colors.green(`[ + Sucess ]`)} ${client.user.tag} Is clientReady!`);
    console.log(`${colors.blue(`[ + Credits ]`)} @Meliodas who commands!`);

    if (!dbConfigs.get("WebSite.Oauth.clientID")) {
      dbConfigs.set("WebSite.Oauth.clientID", client.user.id);
      console.log(`${colors.green(`[ + Sucess ]`)} O ID do cliente OAuth2 foi definido como o ID do bot.`);
    }

    const presence = {
      activities: [
        {
          name: '@MELIODAS / TUPAC / TUPAC  ',
          type: ActivityType.Streaming,
          url: 'https://www.twitch.tv/discord',
        },
      ],
      status: 'online',
    };
    try {
      await client.user.setPresence(presence);
    } catch (err) {
      console.error(`${colors.red(`[ ERROR ] ->`)} Não foi possível definir o status do bot: ${err}`);
    }

  },
};