import { Client, GatewayIntentBits, REST, Routes, SlashCommandBuilder, PermissionFlagsBits, InteractionContextType, MessageFlags } from 'discord.js';
import { WOMClient, Metric} from '@wise-old-man/utils';
import fs from 'node:fs';


const wom = new WOMClient({ userAgent: '@noxus1010' });

const CONFIG_PATH = './groups.json';

const groupConfig = new Map(
  fs.existsSync(CONFIG_PATH)
    ? Object.entries(JSON.parse(fs.readFileSync(CONFIG_PATH, 'utf8')))
    : []
);

function saveConfig() {
  fs.writeFileSync(CONFIG_PATH, JSON.stringify(Object.fromEntries(groupConfig), null, 2));
}

const commands = [
  new SlashCommandBuilder()
    .setName('stats')
    .setDescription('Get a player\'s total level')
    .addStringOption(o => o.setName('username').setDescription('OSRS username').setRequired(true)),
  new SlashCommandBuilder()
    .setName('setgroup')
    .setDescription('Link a Wise Old Man group to this server')
    .addIntegerOption(o => o.setName('group_id').setDescription('WOM group ID').setRequired(true))
    .addStringOption(o => o.setName('verification_code').setDescription('Group verification code').setRequired(true))
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild) // admins only
    .setContexts(InteractionContextType.Guild),                    // no DMs
  new SlashCommandBuilder()
    .setName('createcompetition')
    .setDescription('Create a new competition')
    .addStringOption(o => o.setName('title').setDescription('Competition title').setRequired(true))
    .addStringOption(o => o.setName('skill').setDescription('Competition skill').setRequired(true).addChoices(
        { name: 'Attack', value: Metric.ATTACK },
        { name: 'Strength', value: Metric.STRENGTH },
        { name: 'Defence', value: Metric.DEFENCE },
        { name: 'Ranged', value: Metric.RANGED },
        { name: 'Prayer', value: Metric.PRAYER },
        { name: 'Runecrafting', value: Metric.RUNECRAFTING },
        { name: 'Construction', value: Metric.CONSTRUCTION },
        { name: 'Hitpoints', value: Metric.HITPOINTS },
        { name: 'Agility', value: Metric.AGILITY },
        { name: 'Herblore', value: Metric.HERBLORE },
        { name: 'Thieving', value: Metric.THIEVING },
        { name: 'Crafting', value: Metric.CRAFTING },
        { name: 'Fletching', value: Metric.FLETCHING },
        { name: 'Slayer', value: Metric.SLAYER },
        { name: 'Hunter', value: Metric.HUNTER },
        { name: 'Mining', value: Metric.MINING },
        { name: 'Smithing', value: Metric.SMITHING },
        { name: 'Fishing', value: Metric.FISHING },
        { name: 'Cooking', value: Metric.COOKING },
        { name: 'Firemaking', value: Metric.FIREMAKING },
        { name: 'Woodcutting', value: Metric.WOODCUTTING },
        { name: 'Farming', value: Metric.FARMING },
        { name: 'Sailing', value: Metric.SAILING },
    ))
    .addIntegerOption(o => o.setName('starts_in_hours').setDescription('Hours from now until start').setRequired(true).setMinValue(1))
    .addIntegerOption(o => o.setName('duration_days').setDescription('How long it runs').setRequired(true).setMinValue(1).setMaxValue(90))
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild) // admins only
    .setContexts(InteractionContextType.Guild),                    // no DMs
].map(c => c.toJSON());

// Register commands to your test server (updates instantly)
const rest = new REST().setToken(process.env.DISCORD_TOKEN);
await rest.put(
  Routes.applicationGuildCommands(process.env.CLIENT_ID, process.env.GUILD_ID),
  { body: commands },
);

const client = new Client({ intents: [GatewayIntentBits.Guilds] });

client.once('clientReady', c => console.log(`Logged in as ${c.user.tag}`));

client.on('interactionCreate', async interaction => {
  if (!interaction.isChatInputCommand()) return;
  try {
    if (interaction.commandName === 'setgroup') {

        groupConfig.set(interaction.guildId, {
            groupId: interaction.options.getInteger('group_id'),
            verificationCode: interaction.options.getString('verification_code'),
        });
        saveConfig();
        await interaction.reply({ content: 'Group linked.', flags: MessageFlags.Ephemeral });
    }

    if (interaction.commandName === 'createcompetition') {
        console.log('Creating competition...');
        console.log('loading guild info');
        const cfg = groupConfig.get(interaction.guildId);
        if (!cfg) {
            console.log('failed to load guild info');
            return interaction.reply({ content: 'No group set. Use /setgroup first.', flags: MessageFlags.Ephemeral });
        }
        console.log('guild info loaded');
        await interaction.deferReply();
        const hours = interaction.options.getInteger('starts_in_hours');
        const days = interaction.options.getInteger('duration_days');

        const startsAt = new Date(Date.now() + hours * 3600_000);
        const endsAt = new Date(startsAt.getTime() + days * 86400_000);

        console.log('Creating competition with title:', interaction.options.getString('title'));
        console.log(' skill:', interaction.options.getString('skill'));
        console.log(' starts at:', startsAt);
        console.log(' ends at:', endsAt);
        const competition = await wom.competitions.createCompetition({
            title: interaction.options.getString('title'),
            metrics: [interaction.options.getString('skill')],
            startsAt: startsAt.toISOString(),
            endsAt: endsAt.toISOString(),
            groupId: cfg.groupId,
            groupVerificationCode: cfg.verificationCode,
        });
        console.log('Competition created: ', competition);
        await interaction.editReply(`Competition created: ${competition.competition.title}, verification code: ${competition.verificationCode}`);
    }

    if (interaction.commandName === 'stats') {
        await interaction.deferReply();
        const username = interaction.options.getString('username');
        try {
        const player = await wom.players.getPlayerDetails(username);
        await interaction.editReply(
            `${player.displayName}: total level ${player.latestSnapshot.data.skills.overall.level}`
        );
        } catch {
        await interaction.editReply(`Couldn't find a tracked player called "${username}".`);
        }
    }
  } catch (err) {
    console.error(err);
    const msg = { content: 'Something went wrong running that command.', flags: MessageFlags.Ephemeral };
    if (interaction.deferred || interaction.replied) {
      await interaction.followUp(msg).catch(() => {});
    } else {
      await interaction.reply(msg).catch(() => {});
    }
  }

});

client.login(process.env.DISCORD_TOKEN);