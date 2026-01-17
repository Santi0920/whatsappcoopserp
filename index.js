const express = require('express');
const {
    default: makeWASocket,
    useMultiFileAuthState,
    DisconnectReason
} = require('@whiskeysockets/baileys');
const Pino = require('pino');

const app = express();
app.use(express.json());

let sock; // socket global

async function startBot() {
    const { state, saveCreds } = await useMultiFileAuthState('./auth');

    sock = makeWASocket({
        auth: state,
        logger: Pino({ level: 'silent' }),
        printQRInTerminal: true,
    });

    sock.ev.on('creds.update', saveCreds);

    sock.ev.on('connection.update', (update) => {
        const { connection, lastDisconnect } = update;

        if (connection === 'open') {
            console.log('✅ WhatsApp conectado');
        }

        if (connection === 'close') {
            const statusCode = lastDisconnect?.error?.output?.statusCode;
            if (statusCode !== DisconnectReason.loggedOut) {
                startBot();
            }
        }
    });
}

startBot();


app.post('/send', async (req, res) => {
    try {
        const {
            phone,
            name,
            consecutivo,
            fecha,
            estado,
            aprobado_por,
            observaciones,
        } = req.body;

        if (!phone || !consecutivo || !estado) {
            return res.status(400).json({
                ok: false,
                message: 'Datos incompletos'
            });
        }

let titulo = 'ℹ️ *ACTUALIZACIÓN DE SU SOLICITUD*';
let emojiEstado = 'ℹ️';

if (estado === 'APROBADO') {
    titulo = '🎉 *SU SOLICITUD FUE APROBADA*';
    emojiEstado = '✅';
} else if (estado === 'CORREGIR') {
    titulo = '❌ *SU SOLICITUD FUE RECHAZADA(CORREGIR)*';
    emojiEstado = '❌';
}else{
    titulo = '*SU SOLICITUD CAMBIO A ESTADO:'+estado+'*';
    emojiEstado = 'ℹ️';
}

const mensaje = `
${titulo} ${emojiEstado}
Estimado/a ${name},
Le informamos que su solicitud ha sido procesada con el siguiente resultado:
🔢 *Consecutivo:* ${consecutivo}
📅 *Fecha:* ${fecha ?? 'N/A'}
📌 *Estado:* *${estado}*
👤 *Gestionado por:* ${aprobado_por ?? 'N/A'}
📝 *Observaciones:* ${observaciones ?? 'N/A'}
ℹ️ *Este es un mensaje generado automáticamente.*
`.trim();

        await sock.sendMessage(
            `${phone}@s.whatsapp.net`,
            { text: mensaje }
        );

        res.json({
            ok: true,
            message: 'Mensaje enviado correctamente'
        });

    } catch (error) {
        console.error(error);
        res.status(500).json({
            ok: false,
            error: 'Error enviando mensaje'
        });
    }
});


const PORT = 3001;
app.listen(PORT, () => {
    console.log(`🚀 API WhatsApp corriendo en http://localhost:${PORT}`);
});


