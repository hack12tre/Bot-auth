const {
  Client,
  GatewayIntentBits,
  Collection,
  Partials
} = require('discord.js');
const axios = require('axios');
const { token } = require('./config.json');
const evento = require('./handler/Events');
const colors = require('colors');
const express = require("express");
const app = express();

console.clear();
const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.MessageContent,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.GuildMembers,
    GatewayIntentBits.GuildVoiceStates,
    GatewayIntentBits.GuildPresences,
    GatewayIntentBits.GuildMessageReactions,
    GatewayIntentBits.GuildMessageTyping,
    GatewayIntentBits.DirectMessages,
    GatewayIntentBits.DirectMessageReactions,
    GatewayIntentBits.DirectMessageTyping,
    GatewayIntentBits.AutoModerationExecution,
  ],
  partials: [Partials.Message, Partials.Channel],
});

module.exports = client;

client.slashCommands = new Collection();

evento.run(client);
require('./handler/index')(client);

(async () => {
  try {
    const data = {
      description: "**Esta source foi desenvolvida por Meliodas",
    };
    await axios.patch(
      "https://discord.com/api/v10/applications/@me",
      data,
      {
        headers: {
          Authorization: `Bot ${token}`,
          'Content-Type': 'application/json',
        },
      }
    );
  } catch (error) {
    console.error('Erro ao atualizar a descrição do bot:', error);
  };
})();

const login = require("./Routes/login");
app.use("/", login);

const callback = require("./Routes/callback");
app.use("/", callback);

const success = require("./Routes/success");
app.use("/", success);

const error = require("./Routes/error");
app.use("/", error);

try {
  app.listen({
    host: "0.0.0.0",
    port: process.env.PORT ? Number(process.env.PORT) : 8080
  });
} finally { };

client.login(token).catch((err) => {
  if(err?.message?.includes("intent")) return console.log(`${colors.yellow(`[ WARNING ] -> `)} Para que seja possivel prosseguir, ative as Intents do Bot.`);
  if(err?.message?.includes("invalid")) return console.log(`${colors.yellow(`[ WARNING ] -> `)} Token Invalido, Troque ou atualize seu token para que seja possivel utilizar.`);
});