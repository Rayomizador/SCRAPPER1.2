// scraper.js
const puppeteer = require('puppeteer');
let browser, page;

async function iniciarNavegador() {
    // 🔄 CORRECCIÓN CRÍTICA: Regresamos a headless: false y restauramos los argumentos anti-bot.
    // Si lo ocultamos, DHL nos bloquea. Es mejor ver la ventana un momento pero que funcione al 100%.
    browser = await puppeteer.launch({ 
        headless: false, 
        defaultViewport: null,
        args: ['--start-maximized', '--disable-blink-features=AutomationControlled']
    });
    page = await browser.newPage();
    
    // Disfraz de usuario real
    await page.setUserAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36');
}

async function checarEstatusGuiaMasivo(bloqueGuias) {
    try {
        await page.goto(`https://www.dhl.com/mx-es/home/rastreo.html?tracking-id=${bloqueGuias}&submit=1`, { waitUntil: 'networkidle2', timeout: 45000 });
        
        try {
            const cookieBtn = '#onetrust-accept-btn-handler'; 
            await page.waitForSelector(cookieBtn, { visible: true, timeout: 5000 });
            await page.click(cookieBtn);
        } catch (e) { /* Ignoramos cookies si no salen */ }

        // 🔄 RESTAURADO: Le damos sus 8 segundos de gracia para que carguen todas las tarjetas
        await new Promise(r => setTimeout(r, 8000));

        return await page.evaluate((guias) => {
            // El taladro del Shadow DOM que sabemos que funciona
            function extraer(el) {
                let t = '';
                if (el.nodeType === 3) return el.textContent + ' ';
                if (el.shadowRoot) t += extraer(el.shadowRoot);
                el.childNodes.forEach(h => t += extraer(h));
                return t;
            }
            
            const txt = extraer(document.body).replace(/\s+/g, ' ').toLowerCase();
            
            // Las frases exactas de tu captura de pantalla original
            const frasesMovimiento = [
                'envío entregado',
                'envío arribado a una estación dhl',
                'envío ha salido de una estación dhl',
                'en ruta con un mensajero',
                'espera de ser recolectado',
                'envío recogido',
                'despacho de aduanas'
            ];

            return guias.split(',').map(g => {
                const guiaLimpia = g.trim().toLowerCase();
                if (!guiaLimpia) return null;

                const idx = txt.indexOf(guiaLimpia);
                
                // Si la guía no está en el texto gigante, no hay movimiento
                if (idx === -1) return { guia: guiaLimpia, estado: 'sin movimiento' };
                
                // Analizamos un pedazo de texto amplio (200 caracteres) buscando nuestras frases
                const fragmento = txt.substring(idx, idx + 200);
                const tieneMovimiento = frasesMovimiento.some(frase => fragmento.includes(frase));
                
                return { 
                    guia: guiaLimpia, 
                    estado: tieneMovimiento ? 'con movimiento' : 'sin movimiento' 
                };
            }).filter(r => r !== null);
        }, bloqueGuias);
    } catch (e) { 
        console.error("❌ Error en scraper:", e.message);
        return []; 
    }
}

async function cerrarNavegador() { 
    if (browser) await browser.close(); 
}

module.exports = { iniciarNavegador, checarEstatusGuiaMasivo, cerrarNavegador };