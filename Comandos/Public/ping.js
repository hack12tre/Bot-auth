const { ApplicationCommandType } = require("discord.js");
const { owner } = require("../../config.json");

module.exports = {
    name: "ping",
    description: "[👤] Verifica o ping do bot!",
    type: ApplicationCommandType.ChatInput,

    run: async (client, interaction) => {
        interaction.reply({ content: `\`🏓\` Pong! ${client.ws.ping}ms`, flags: "Ephemeral" });
    }
}