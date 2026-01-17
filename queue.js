let queue = [];
let processing = false;

const DELAY_MS = 3000; // ⏱️ 3 segundos entre mensajes

async function processQueue(sock) {
    if (processing || queue.length === 0) return;

    processing = true;

    const job = queue.shift();

    try {
        await sock.sendMessage(job.to, { text: job.message });
        console.log('📤 Mensaje enviado a', job.to);
    } catch (err) {
        console.error('❌ Error enviando mensaje:', err.message);
    }

    setTimeout(() => {
        processing = false;
        processQueue(sock);
    }, DELAY_MS);
}

function addToQueue(sock, to, message) {
    queue.push({ to, message });
    processQueue(sock);
}

module.exports = { addToQueue };
