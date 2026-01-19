require('dotenv').config();
const { Client, GatewayIntentBits, SlashCommandBuilder, REST, Routes } = require('discord.js');
const axios = require('axios');

const client = new Client({
  intents: [GatewayIntentBits.Guilds]
});

// Nitrado API設定
const api = axios.create({
  baseURL: 'https://api.nitrado.net',
  headers: {
    Authorization: `Bearer ${process.env.NITRADO_TOKEN}`
  }
});

// スラッシュコマンド登録
const commands = [
  new SlashCommandBuilder()
    .setName('ark')
    .setDescription('ARKサーバー操作')
    .addStringOption(option =>
      option.setName('action')
        .setDescription('操作内容')
        .setRequired(true)
        .addChoices(
          { name: 'status', value: 'status' },
          { name: 'start', value: 'start' },
          { name: 'stop', value: 'stop' },
          { name: 'restart', value: 'restart' }
        )
    )
].map(cmd => cmd.toJSON());

const rest = new REST({ version: '10' }).setToken(process.env.DISCORD_TOKEN);

(async () => {
  await rest.put(
    Routes.applicationCommands(process.env.CLIENT_ID),
    { body: commands }
  );
})();

client.once('ready', () => {
  console.log(`ログイン成功: ${client.user.tag}`);
});

client.on('interactionCreate', async interaction => {
  if (!interaction.isChatInputCommand()) return;

  if (interaction.commandName === 'ark') {
    const action = interaction.options.getString('action');
    const serviceId = process.env.SERVICE_ID;

    try {
      if (action === 'status') {
        const res = await api.get(`/services/${serviceId}/gameservers`);
        const status = res.data.data.gameserver.status;
        await interaction.reply(`現在のサーバー状態: **${status}**`);
      }

      if (action === 'start') {
        await api.post(`/services/${serviceId}/gameservers/restart`);
        await interaction.reply('ARKサーバーを起動しました');
      }

      if (action === 'stop') {
        await api.post(`/services/${serviceId}/gameservers/stop`);
        await interaction.reply('ARKサーバーを停止しました');
      }

      if (action === 'restart') {
        await api.post(`/services/${serviceId}/gameservers/restart`);
        await interaction.reply('ARKサーバーを再起動しました');
      }
    } catch (err) {
      console.error(err.response?.data || err);
      await interaction.reply('エラーが発生しました');
    }
  }
});

client.login(process.env.DISCORD_TOKEN);
