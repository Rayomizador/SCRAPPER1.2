// index.js
const xlsx = require('xlsx');
const scraper = require('./scraper');

async function procesarArchivo(rutaArchivo) {
    console.log('⚙️ Leyendo archivo Excel...');
    const workbook = xlsx.readFile(rutaArchivo);
    const datosEntrada = xlsx.utils.sheet_to_json(workbook.Sheets[workbook.SheetNames[0]]);

    const guiasDHL = datosEntrada.filter(f => {
        const paqueteria = String(f['Paquetería'] || f['Paqueteria'] || '').toUpperCase();
        return paqueteria.includes('DHL') && (f['Guía'] || f['Guia']);
    });

    const detalleGuias = [];
    const resumenClientes = {};

    await scraper.iniciarNavegador();

    // Procesamos en lotes de 10
    for (let i = 0; i < guiasDHL.length; i += 10) {
        const bloque = guiasDHL.slice(i, i + 10);
        const idsParaUrl = bloque.map(f => String(f['Guía'] || f['Guia']).replace(/\s+/g, '')).join(',');
        
        console.log(`📦 Consultando guías ${i + 1} a ${Math.min(i + 10, guiasDHL.length)}...`);
        const resultadosScraping = await scraper.checarEstatusGuiaMasivo(idsParaUrl);

        bloque.forEach(fila => {
            const numGuia = String(fila['Guía'] || fila['Guia']).replace(/\s+/g, '').toLowerCase();
            const cliente = fila['Cliente'] || 'Sin Cliente';
            
            let utilizada = 'No';
            const resultadoDHL = resultadosScraping.find(r => r.guia === numGuia);

            // 🔄 CORREGIDO: Ahora simplemente le creemos al scraper si dice "con movimiento"
            if (resultadoDHL && resultadoDHL.estado === 'con movimiento') {
                utilizada = 'Sí';
            }

            // Guardamos el detalle
            detalleGuias.push({
                'Cliente': cliente,
                'Guía': numGuia.toUpperCase(),
                'Día Generada': fila['Día'] || fila['Dia'] || 'N/A',
                'Utilizada': utilizada
            });

            // Sumamos a las métricas del cliente
            if (!resumenClientes[cliente]) {
                resumenClientes[cliente] = { Cliente: cliente, Solicitadas: 0, Usadas: 0 };
            }
            resumenClientes[cliente].Solicitadas++;
            if (utilizada === 'Sí') resumenClientes[cliente].Usadas++;
        });

        await new Promise(r => setTimeout(r, 6000)); 
    }

    await scraper.cerrarNavegador();

    // Calculamos los pendientes y porcentajes
    const metricasFinales = Object.values(resumenClientes).map(r => ({
        'Cliente': r.Cliente,
        'Guías Solicitadas': r.Solicitadas,
        'Guías Usadas': r.Usadas,
        'Guías No Usadas': r.Solicitadas - r.Usadas,
        'Tasa de Uso (%)': r.Solicitadas > 0 ? ((r.Usadas / r.Solicitadas) * 100).toFixed(1) + '%' : '0.0%'
    }));

    // Generamos el archivo Excel limpio
    crearExcel(metricasFinales, detalleGuias);

    return metricasFinales;
}

function crearExcel(resumen, detalle) {
    const wb = xlsx.utils.book_new();
    
    const wsResumen = xlsx.utils.json_to_sheet(resumen);
    wsResumen['!cols'] = [{ wch: 30 }, { wch: 15 }, { wch: 15 }, { wch: 15 }, { wch: 15 }];
    
    const wsDetalle = xlsx.utils.json_to_sheet(detalle);
    wsDetalle['!cols'] = [{ wch: 30 }, { wch: 20 }, { wch: 15 }, { wch: 15 }];

    xlsx.utils.book_append_sheet(wb, wsResumen, 'Métricas por Cliente');
    xlsx.utils.book_append_sheet(wb, wsDetalle, 'Detalle de Guías');
    
    xlsx.writeFile(wb, 'reporte_métricas_dhl.xlsx');
    console.log('💾 Archivo reporte_métricas_dhl.xlsx generado con éxito.');
}

module.exports = { procesarArchivo };