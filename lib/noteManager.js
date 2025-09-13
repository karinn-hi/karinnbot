const fs = require('fs').promises;
const path = require('path');
const _ = require('lodash');
const logger = require('../utils/logger');

const NOTES_FILE = path.join(__dirname, '..', 'notes.json');
let notesData = {}; // Caché en memoria: { groupId: ['nota 1', 'nota 2'] }

// Cargar notas al iniciar
async function loadNotes() {
    try {
        const fileContent = await fs.readFile(NOTES_FILE, 'utf8');
        notesData = JSON.parse(fileContent);
        logger.info('Notas de grupo cargadas desde notes.json');
    } catch (error) {
        if (error.code === 'ENOENT') {
            logger.warn('notes.json no encontrado. Se inicializará vacío.');
            notesData = {};
        } else {
            logger.error('Error al cargar notes.json.', { err: error });
            notesData = {};
        }
    }
}

// Guardar notas (con debounce)
const saveNotes = _.debounce(async () => {
    try {
        await fs.writeFile(NOTES_FILE, JSON.stringify(notesData, null, 2), 'utf8');
        logger.debug('Notas guardadas en notes.json');
    } catch (error) {
        logger.error('Error al guardar notes.json', { err: error });
    }
}, 1500);

function getNotes(groupId) {
    return notesData[groupId] || [];
}

function addNote(groupId, noteText) {
    if (!notesData[groupId]) {
        notesData[groupId] = [];
    }
    notesData[groupId].push(noteText);
    saveNotes();
}

function deleteNote(groupId, noteIndex) {
    if (!notesData[groupId] || noteIndex < 0 || noteIndex >= notesData[groupId].length) {
        return false; // Índice inválido
    }
    notesData[groupId].splice(noteIndex, 1);
    saveNotes();
    return true;
}

// Cargar las notas al iniciar el módulo
loadNotes();

module.exports = {
    getNotes,
    addNote,
    deleteNote
};
