const axios = require('axios');
const { load } = require('cheerio');

async function obfuscate(html) {
  if (!html || typeof html !== 'string' || html.trim().length < 100) {
    return html;
  }

  const originalLength = html.length;

  try {
    const data = new URLSearchParams();
    data.append('cmd', 'obfuscate');
    data.append('icode', `${html}`);
    data.append('remove-script', 'y');
    data.append('remove-comment', 'y');
    data.append('ocode', '');

    const response = await axios.post('https://www.phpkobo.com/html-obfuscator', data, {
      headers: {
        'accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8',
        'accept-language': 'pt-BR,pt;q=0.6',
        'cache-control': 'max-age=0',
        'content-type': 'application/x-www-form-urlencoded',
        'priority': 'u=0, i',
        'sec-ch-ua': '"Not/A)Brand";v="8", "Chromium";v="126", "Brave";v="126"',
        'sec-ch-ua-mobile': '?0',
        'sec-ch-ua-platform': '"Windows"',
        'sec-fetch-dest': 'document',
        'sec-fetch-mode': 'navigate',
        'sec-fetch-site': 'same-origin',
        'sec-fetch-user': '?1',
        'sec-gpc': '1',
        'upgrade-insecure-requests': '1',
        'Referer': 'https://www.phpkobo.com/html-obfuscator',
        'Referrer-Policy': 'strict-origin-when-cross-origin'
      },
      timeout: 10000
    });

    if (!response || !response.data) {
      return html;
    }

    const code = response.data;
    if (typeof code !== 'string' || code.trim().length < 100) {
      return html;
    }

    const $ = load(code);
    const textareaValue = $('textarea[name="ocode"]').val();

    if (!textareaValue || typeof textareaValue !== 'string' || textareaValue.trim().length < originalLength * 0.3) {
      return html;
    }

    const obfuscated = textareaValue.replace(/<!--[\s\S]*?-->/, `<!-- ( https://discord.gg/visionario | by Visionários  ) -->`);
    
    if (!obfuscated || obfuscated.trim().length < originalLength * 0.3) {
      return html;
    }

    if (!obfuscated.includes('<body') && !obfuscated.includes('<BODY') && !obfuscated.includes('<Body')) {
      return html;
    }

    if (!obfuscated.includes('</html>') && !obfuscated.includes('</HTML>')) {
      return html;
    }

    return obfuscated;
  } catch (error) {
    return html;
  }
}

module.exports = { obfuscate };

