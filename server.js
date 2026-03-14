// server.js
require('dotenv').config();
const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const procesador = require('./index.js');

const app = express();
const PORT = process.env.PORT || 3000; 

// Carpeta temporal para los archivos que sube el usuario
const upload = multer({ dest: 'temp/' });

app.use(express.static(path.join(__dirname, 'public')));

// 1. Ruta para recibir el archivo y procesarlo
app.post('/api/procesar', upload.single('archivoExcel'), async (req, res) => {
    if (!req.file) {
        return res.status(400).json({ error: 'No se recibió ningún archivo.' });
    }

    const rutaTemp = req.file.path;
    console.log(`📥 Archivo recibido para procesar: ${req.file.originalname}`);

    try {
        // Mandamos el archivo al robot (index.js)
        const resultados = await procesador.procesarArchivo(rutaTemp);
        
        // Limpiamos el archivo temporal del servidor
        fs.unlinkSync(rutaTemp);

        // Devolvemos los datos procesados al Frontend
        res.json({ mensaje: 'Proceso completado', datos: resultados });
    } catch (error) {
        console.error('❌ Error procesando el archivo:', error);
        res.status(500).json({ error: 'Hubo un error interno al extraer los datos.' });
    }
});

// 2. Ruta para descargar el Excel final generado
app.get('/api/descargar', (req, res) => {
    const file = path.join(__dirname, 'reporte_métricas_dhl.xlsx');
    if (fs.existsSync(file)) {
        res.download(file, 'Métricas_Uso_DHL.xlsx');
    } else {
        res.status(404).send("El reporte no está disponible.");
    }
});

app.listen(PORT, () => {
    console.log(`🚀 Servidor listo. Abre http://localhost:${PORT} en tu navegador.`);
});