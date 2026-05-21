const express = require("express");
const router = express.Router();
const fs = require("fs");
const path = require("path");
const { obfuscate } = require("../Functions/obfuscate");

let cachedObfuscatedHtml = null;

router.get("/error", async (req, res) => {
  try {
    const { blocked, motivo } = req.query;
    const htmlPath = path.resolve(__dirname, "../public/error.html");
    
    if (!fs.existsSync(htmlPath)) {
      return res.status(500).send(`
        <!DOCTYPE html>
        <html>
        <head><title>Erro</title></head>
        <body><h1>Erro: Arquivo não encontrado</h1></body>
        </html>
      `);
    }
    
    let htmlContent = fs.readFileSync(htmlPath, "utf8");
    
    if (!htmlContent.includes('data-cfasync="false"')) {
      htmlContent = htmlContent.replace(
        '<head>',
        '<head>\n    <meta name="cf-2fa-verify" content="false">'
      );
      htmlContent = htmlContent.replace(
        '<html',
        '<html data-cfasync="false"'
      );
    }
    
    if (blocked === "true" && motivo) {
      const motivoDecoded = decodeURIComponent(motivo);
      htmlContent = htmlContent.replace(
        '<h2>Erro na Verificação</h2>',
        `<h2>Verificação Bloqueada</h2>`
      );
      htmlContent = htmlContent.replace(
        '<p>Ocorreu um erro ao processar sua verificação. Por favor, tente novamente mais tarde.</p>',
        `<p>Sua verificação foi bloqueada pelo sistema.<br><strong>Motivo:</strong> ${motivoDecoded}</p>`
      );
      htmlContent = htmlContent.replace(
        /<a href="\/" class="button">Tentar Novamente<\/a>/g,
        ''
      );
    } else {
      htmlContent = htmlContent.replace(
        'href="/" class="button"',
        'href="/response/login" class="button"'
      );
    }

    try {
      const obfuscatedHtml = await obfuscate(htmlContent);
      
      const isValidHtml = obfuscatedHtml && 
                          obfuscatedHtml.trim().length > htmlContent.length * 0.5 && 
                          obfuscatedHtml.includes('<body') && 
                          obfuscatedHtml.includes('</html>');
      
      if (isValidHtml) {
        res.setHeader("Content-Type", "text/html; charset=utf-8");
        res.setHeader("X-Rocket-Loader", "false");
        res.send(obfuscatedHtml);
      } else {
        res.setHeader("Content-Type", "text/html; charset=utf-8");
        res.setHeader("X-Rocket-Loader", "false");
        res.send(htmlContent);
      }
    } catch (obfuscateError) {
      res.setHeader("Content-Type", "text/html; charset=utf-8");
      res.setHeader("X-Rocket-Loader", "false");
      res.send(htmlContent);
    }
  } catch (error) {
    try {
      const htmlPath = path.resolve(__dirname, "../public/error.html");
      let htmlContent = fs.readFileSync(htmlPath, "utf8");
      htmlContent = htmlContent.replace(
        'href="/" class="button"',
        'href="/response/login" class="button"'
      );
      res.setHeader("Content-Type", "text/html; charset=utf-8");
      res.send(htmlContent);
    } catch (fallbackError) {
      res.status(500).send(`
        <!DOCTYPE html>
        <html>
        <head><title>Erro</title></head>
        <body><h1>Erro ao carregar página</h1><p>${fallbackError.message}</p></body>
        </html>
      `);
    }
  }
});

module.exports = router;

