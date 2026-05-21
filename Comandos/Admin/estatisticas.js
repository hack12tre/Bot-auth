const {
    ApplicationCommandType
} = require('discord.js');
const { owners } = require("../../config.json");
const { dbConfigs } = require("../../Database");
const { showStats } = require("../../Functions/Estatisticas");

module.exports = {
    name: "estatisticas",
    description: "[📊] Estatísticas e analytics do sistema OAuth2",
    type: ApplicationCommandType.ChatInput,

    run: async (client, interaction) => {
        if (!owners.includes(interaction.user.id) && !dbConfigs.get("Perms").includes(interaction.user.id)) {
            return interaction.reply({ content: "\`🔴\` Faltam Permissões.", flags: ["Ephemeral"] });
        }

        const container = await showStats(interaction, client);
        
        await interaction.reply({
            components: [container],
            flags: ["IsComponentsV2", "Ephemeral"]
        });
    }
};

