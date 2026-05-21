const express = require("express");
const router = express.Router();
const discordOauth = require("discord-oauth2");
const { dbConfigs } = require("../Database");
const { url_apiHost } = require("../config.json");

const oauth = new discordOauth();

router.get("/response/login", async (req, res) => {
  try {
    const clientId = dbConfigs.get("WebSite.Oauth.clientID");
    const clientSecret = dbConfigs.get("WebSite.Oauth.clientSecret");

    if (!clientId || !clientSecret) {
      return res.status(500).json({ error: "OAuth2 não configurado" });
    }

    const state = require("crypto").randomBytes(16).toString("hex");
    
    const uri = oauth.generateAuthUrl({
      clientId: clientId,
      scope: ["identify", "guilds.join", "email"],
      redirectUri: `${url_apiHost}/response/callback`,
      state: state
    });

    res.redirect(uri);
  } catch (error) {
    res.status(500).json({ error: "Erro ao gerar URL de autenticação" });
  }
});

module.exports = router;

