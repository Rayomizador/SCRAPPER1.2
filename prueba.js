// prueba.js
const scraper = require('./scraper');

async function ejecutarPrueba() {
    console.log("🚀 Iniciando prueba aislada del Scraper...");

    // Ponemos algunas guías reales de tus capturas de pantalla separadas por comas
    const guiasDePrueba = "9674673890,2906566110,3567447063";

    try {
        // 1. Encendemos el navegador
        await scraper.iniciarNavegador();

        // 2. Ejecutamos la consulta
        console.log(`📦 Consultando guías de prueba: ${guiasDePrueba}`);
        const resultados = await scraper.checarEstatusGuiaMasivo(guiasDePrueba);

        // 3. Mostramos los resultados en una tabla bonita en la terminal
        console.log("\n✅ RESULTADOS OBTENIDOS POR EL ROBOT:");
        if (resultados.length > 0) {
            console.table(resultados);
        } else {
            console.log("⚠️ El robot no encontró resultados. Revisa si DHL cambió su página o si hay un bloqueo.");
        }

    } catch (error) {
        console.error("\n❌ Error durante la ejecución de la prueba:", error);
    } finally {
        // 4. Apagamos el navegador siempre, pase lo que pase
        await scraper.cerrarNavegador();
        console.log("🏁 Prueba finalizada.");
    }
}

// Arrancamos la prueba
ejecutarPrueba();