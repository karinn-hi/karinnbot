const chalk = require('chalk').default;
const boxen = require('boxen').default;
const figlet = require('figlet');
const ora = require('ora').default;

async function showWelcomeMessage() {
    const spinner = ora({
        text: chalk.cyan('Iniciando Bot...'),
        spinner: 'dots',
        color: 'cyan'
    }).start();

    await new Promise(resolve => setTimeout(resolve, 2000));
    spinner.stop();

    figlet.text('KarinnBot', {
        font: 'Standard',
        horizontalLayout: 'default',
        verticalLayout: 'default',
        width: 80,
        whitespaceBreak: true
    }, function(err, data) {
        if (err) {
            console.log('Something went wrong...');
            console.dir(err);
            return;
        }
        const title = chalk.hex('#00FFFF')(data); // Cyan

        const content = `
${chalk.hex('#00CED1').bold('KarinnBot ACTIVADO ')}

${chalk.hex('#40E0D0')('Estado:')} ${chalk.hex('#20B2AA').bold('Operativo')}

${chalk.hex('#00FFFF').italic('"Tu asistente personal de WhatsApp."')}
        `;

        const boxedMessage = boxen(title + content, {
            padding: 1,
            margin: 1,
            borderStyle: 'double',
            borderColor: 'cyan',
            backgroundColor: '#001a1a' // Dark teal background
        });

        console.log(boxedMessage);
    });
}

module.exports = showWelcomeMessage; // Exportar la función