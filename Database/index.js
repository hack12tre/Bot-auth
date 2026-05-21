const { JsonDatabase } = require("wio.db");
const crypto = require("crypto");

const dbConfigs = new JsonDatabase({
  databasePath: "./Database/dbConfigs.json"
});

const dbUsers = new JsonDatabase({
  databasePath: "./Database/dbUsers.json"
});

const dbStats = new JsonDatabase({
  databasePath: "./Database/dbStats.json"
});

if (!dbStats.get("verifications")) {
  dbStats.set("verifications", []);
}

if (!dbStats.get("blocked")) {
  dbStats.set("blocked", []);
}

module.exports = {
  dbConfigs,
  dbUsers,
  dbStats,
};