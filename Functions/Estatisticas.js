const {
    ContainerBuilder,
    SectionBuilder,
    TextDisplayBuilder,
    ThumbnailBuilder,
    SeparatorBuilder
} = require('discord.js');
const { dbStats } = require('../Database');

function formatNumber(num) {
    return num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");
}

function getPeriodStats(data, period) {
    const now = Date.now();
    let startTime;
    
    switch(period) {
        case 'day':
            startTime = now - (24 * 60 * 60 * 1000);
            break;
        case 'week':
            startTime = now - (7 * 24 * 60 * 60 * 1000);
            break;
        case 'month':
            startTime = now - (30 * 24 * 60 * 60 * 1000);
            break;
        default:
            startTime = 0;
    }
    
    return data.filter(item => item.timestamp >= startTime);
}

function getHourlyStats(data) {
    const hourly = {};
    data.forEach(item => {
        const hour = new Date(item.timestamp).getHours();
        hourly[hour] = (hourly[hour] || 0) + 1;
    });
    return hourly;
}

function getTopIPs(data, limit = 5) {
    const ipCount = {};
    data.forEach(item => {
        ipCount[item.ip] = (ipCount[item.ip] || 0) + 1;
    });
    
    return Object.entries(ipCount)
        .sort((a, b) => b[1] - a[1])
        .slice(0, limit)
        .map(([ip, count]) => ({ ip, count }));
}

function createChart(data, maxValue, barLength = 20) {
    if (maxValue === 0) return "▁".repeat(barLength);
    
    const bars = [];
    for (let i = 0; i < barLength; i++) {
        const value = data[i] || 0;
        const height = Math.round((value / maxValue) * 8);
        const barChars = ['▁', '▂', '▃', '▄', '▅', '▆', '▇', '█'];
        bars.push(barChars[Math.min(height, 7)] || '▁');
    }
    return bars.join('');
}

function getPeakHours(data) {
    const hourly = getHourlyStats(data);
    const maxValue = Math.max(...Object.values(hourly), 1);
    const chartData = Array(24).fill(0);
    
    Object.entries(hourly).forEach(([hour, count]) => {
        chartData[parseInt(hour)] = count;
    });
    
    const peakHour = Object.entries(hourly).sort((a, b) => b[1] - a[1])[0];
    
    return {
        chart: createChart(chartData, maxValue),
        peakHour: peakHour ? `${peakHour[0]}:00` : "N/A",
        peakCount: peakHour ? peakHour[1] : 0
    };
}

async function showStats(interaction, client) {
    const verifications = dbStats.get("verifications") || [];
    const blocked = dbStats.get("blocked") || [];
    
    const totalVerifications = verifications.length;
    const totalBlocked = blocked.length;
    const totalAttempts = totalVerifications + totalBlocked;
    const successRate = totalAttempts > 0 ? ((totalVerifications / totalAttempts) * 100).toFixed(1) : 0;
    const failureRate = totalAttempts > 0 ? ((totalBlocked / totalAttempts) * 100).toFixed(1) : 0;
    
    const topIPs = getTopIPs(verifications, 5);
    const peakHours = getPeakHours(verifications);
    
    const ipList = topIPs.length > 0 
        ? topIPs.map((item, index) => `${index + 1}. \`${item.ip}\` - ${formatNumber(item.count)} Verificação${item.count !== 1 ? 'ões' : ''}`).join('\n')
        : 'Nenhum dado disponível';
    
    const container = new ContainerBuilder()
        .addSectionComponents(
            new SectionBuilder()
                .addTextDisplayComponents(
                    new TextDisplayBuilder().setContent(`# \`📊\` Estatísticas do Sistema OAuth2`),
                    new TextDisplayBuilder().setContent(`- **Total de tentativas:** \`${formatNumber(totalAttempts)}\``)
                )
                .setThumbnailAccessory(
                    new ThumbnailBuilder().setURL(client.user.displayAvatarURL({ dynamic: true }))
                )
        )
        .addSeparatorComponents(
            new SeparatorBuilder().setSpacing('Small').setDivider(true)
        )
        .addTextDisplayComponents(
            new TextDisplayBuilder().setContent(`- **Taxa de sucesso:**\n  - -# **Verificações bem-sucedidas:** \`${formatNumber(totalVerifications)}\` (\`${successRate}%\`)\n  - -# **Verificações bloqueadas:** \`${formatNumber(totalBlocked)}\` (\`${failureRate}%\`)`)
        )
        .addSeparatorComponents(
            new SeparatorBuilder().setSpacing('Small').setDivider(true)
        )
        .addTextDisplayComponents(
            new TextDisplayBuilder().setContent(`- **IPs mais comuns:**\n${ipList}`)
        )
        .addSeparatorComponents(
            new SeparatorBuilder().setSpacing('Small').setDivider(true)
        )
        .addTextDisplayComponents(
            new TextDisplayBuilder().setContent(`- **Horários de pico:**\n  - -# **Horário com mais verificações:** \`${peakHours.peakHour}\` (\`${formatNumber(peakHours.peakCount)}\` verificação${peakHours.peakCount !== 1 ? 'ões' : ''})`)
        );

    return container;
}

module.exports = { showStats };

