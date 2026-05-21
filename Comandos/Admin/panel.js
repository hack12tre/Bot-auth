const {
    ApplicationCommandType,
    ContainerBuilder
} = require('discord.js');
const { owners } = require("../../config.json");
const { panel } = require("../../Functions/Panel");
const { dbConfigs } = require("../../Database");

module.exports = {
    name: "panel",
    description: "[💻] Painel de configuração do sistema",
    type: ApplicationCommandType.ChatInput,

    run: async (client, interaction) => {
        if (!owners.includes(interaction.user.id) && !dbConfigs.get("Perms").includes(interaction.user.id)) {
            interaction.reply({ content: "\`🔴\` Faltam Permissões.", flags: ["Ephemeral"] });
            return;
        }

        panel(interaction, client)
    }
}