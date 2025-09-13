const fs = require('fs').promises;
const path = require('path');
const _ = require('lodash');
const logger = require('../utils/logger');

const POLLS_FILE = path.join(__dirname, '..', 'polls.json');
let pollsData = {}; // Caché en memoria

// Cargar encuestas al iniciar
async function loadPolls() {
    try {
        const fileContent = await fs.readFile(POLLS_FILE, 'utf8');
        pollsData = JSON.parse(fileContent);
        logger.info('Encuestas activas cargadas desde polls.json');
    } catch (error) {
        if (error.code === 'ENOENT') {
            logger.warn('polls.json no encontrado. Se inicializará vacío.');
            pollsData = {};
        } else {
            logger.error('Error al cargar polls.json.', { err: error });
            pollsData = {};
        }
    }
}

// Guardar encuestas (con debounce para evitar escrituras excesivas)
const savePolls = _.debounce(async () => {
    try {
        await fs.writeFile(POLLS_FILE, JSON.stringify(pollsData, null, 2), 'utf8');
        logger.debug('Encuestas guardadas en polls.json');
    } catch (error) {
        logger.error('Error al guardar polls.json', { err: error });
    }
}, 1000);

function getPoll(groupId) {
    return pollsData[groupId] || null;
}

function createPoll(groupId, question, options, creator) {
    if (getPoll(groupId)) {
        return false; // Ya hay una encuesta activa
    }
    pollsData[groupId] = {
        question,
        options,
        creator,
        votes: {} // { userId: voteIndex }
    };
    savePolls();
    return true;
}

function addVote(groupId, userId, voteIndex) {
    const poll = getPoll(groupId);
    if (!poll || voteIndex < 0 || voteIndex >= poll.options.length) {
        return 'invalid_option';
    }
    poll.votes[userId] = voteIndex;
    savePolls();
    return 'success';
}

function closePoll(groupId) {
    if (!getPoll(groupId)) {
        return false;
    }
    delete pollsData[groupId];
    savePolls();
    return true;
}

// Cargar las encuestas al iniciar el módulo
loadPolls();

module.exports = {
    getPoll,
    createPoll,
    addVote,
    closePoll
};
