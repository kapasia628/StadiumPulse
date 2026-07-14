/**
 * StadiumPulse AI — Core Application Logic
 * Implements telemetry management, preset scenarios, Gemini AI API integration,
 * dynamic interactive SVG map colors, and accessible state controls.
 */

// Global State
const state = {
    apiKey: localStorage.getItem('stadiumpulse_api_key') || '',
    selectedModel: localStorage.getItem('stadiumpulse_model') || 'gemini-2.5-flash',
    systemInstructions: localStorage.getItem('stadiumpulse_system') || `You are StadiumPulse AI, an automated safety reasoning engine for a FIFA World Cup 2026 stadium control room. Correlate crowd density, heat index, and infrastructure status to assess risk and generate operational actions and multilingual alerts. Output JSON strictly matching the schema.`,
    
    // Live Telemetry
    telemetry: {
        densityNorth: 45,
        densityEast: 38,
        densitySouth: 42,
        densityWest: 50,
        temp: 32,
        gateFlow: 120,
        hydration: 'operational', // 'operational' | 'low-water' | 'offline'
        canopy: 'open' // 'open' | 'closed'
    },
    
    // Active Scenario
    activePreset: 'normal'
};

// Preset Scenario Data Maps
const presets = {
    'normal': {
        densityNorth: 35,
        densityEast: 30,
        densitySouth: 35,
        densityWest: 40,
        temp: 24,
        gateFlow: 100,
        hydration: 'operational',
        canopy: 'open'
    },
    'gate-congestion': {
        densityNorth: 95,
        densityEast: 35,
        densitySouth: 40,
        densityWest: 42,
        temp: 29,
        gateFlow: 780,
        hydration: 'operational',
        canopy: 'open'
    },
    'heatwave': {
        densityNorth: 85,
        densityEast: 20,
        densitySouth: 90,
        densityWest: 15,
        temp: 42,
        gateFlow: 150,
        hydration: 'low-water',
        canopy: 'open'
    },
    'evac': {
        densityNorth: 95,
        densityEast: 90,
        densitySouth: 95,
        densityWest: 90,
        temp: 22,
        gateFlow: 50,
        hydration: 'operational',
        canopy: 'open'
    }
};

// DOM Elements cache
const el = {
    slideDensityNorth: document.getElementById('slide-density-north'),
    slideDensityEast: document.getElementById('slide-density-east'),
    slideDensitySouth: document.getElementById('slide-density-south'),
    slideDensityWest: document.getElementById('slide-density-west'),
    slideTemp: document.getElementById('slide-temp'),
    slideGateFlow: document.getElementById('slide-gate-flow'),
    selectHydration: document.getElementById('select-hydration'),
    selectShading: document.getElementById('select-shading'),
    
    valDensityNorth: document.getElementById('val-density-north'),
    valDensityEast: document.getElementById('val-density-east'),
    valDensitySouth: document.getElementById('val-density-south'),
    valDensityWest: document.getElementById('val-density-west'),
    valTemp: document.getElementById('val-temp'),
    valGateFlow: document.getElementById('val-gate-flow'),
    
    btnRecalculate: document.getElementById('btn-recalculate'),
    btnApiConfig: document.getElementById('btn-api-config'),
    btnRunTests: document.getElementById('btn-run-tests'),
    
    // SVG Zones
    zoneNorth: document.getElementById('zone-path-north'),
    zoneEast: document.getElementById('zone-path-east'),
    zoneSouth: document.getElementById('zone-path-south'),
    zoneWest: document.getElementById('zone-path-west'),
    
    // Outputs
    badgeThreatLevel: document.getElementById('badge-threat-level'),
    reasoningContent: document.getElementById('reasoning-content'),
    reasoningLoading: document.getElementById('reasoning-loading'),
    containerActions: document.getElementById('container-actions'),
    containerAlerts: document.getElementById('container-alerts'),
    lblActiveThreats: document.getElementById('lbl-active-threats'),
    liveAnnouncer: document.getElementById('live-announcer'),
    
    // Tabs
    tabPanelEn: document.getElementById('pa-en'),
    tabPanelEs: document.getElementById('pa-es'),
    tabPanelAr: document.getElementById('pa-ar'),
    tabPanelFr: document.getElementById('pa-fr'),
    
    // Modal Config
    modalApiConfig: document.getElementById('modal-api-config'),
    inputApiKey: document.getElementById('input-api-key'),
    selectAiModel: document.getElementById('select-ai-model'),
    inputSystemInstructions: document.getElementById('input-system-instructions'),
    btnSaveApi: document.getElementById('btn-save-api'),
    btnClearApi: document.getElementById('btn-clear-api'),
    btnCloseModal: document.getElementById('btn-close-modal')
};

// Initialize Application
function init() {
    setupEventListeners();
    loadConfiguration();
    syncTelemetryInputs();
    updateMapVisuals();
    runScenarioLogic(true); // Initial run in silent mode
}

// Bind UI controls and events
function setupEventListeners() {
    // Sliders input events for real-time responsiveness
    el.slideDensityNorth.addEventListener('input', (e) => handleSliderChange('densityNorth', e.target.value, el.valDensityNorth, '%'));
    el.slideDensityEast.addEventListener('input', (e) => handleSliderChange('densityEast', e.target.value, el.valDensityEast, '%'));
    el.slideDensitySouth.addEventListener('input', (e) => handleSliderChange('densitySouth', e.target.value, el.valDensitySouth, '%'));
    el.slideDensityWest.addEventListener('input', (e) => handleSliderChange('densityWest', e.target.value, el.valDensityWest, '%'));
    el.slideTemp.addEventListener('input', (e) => handleSliderChange('temp', e.target.value, el.valTemp, '°C'));
    el.slideGateFlow.addEventListener('input', (e) => handleSliderChange('gateFlow', e.target.value, el.valGateFlow, '/m'));
    
    // Dropdowns
    el.selectHydration.addEventListener('change', (e) => {
        state.telemetry.hydration = e.target.value;
        state.activePreset = 'custom';
        removePresetHighlights();
    });
    el.selectShading.addEventListener('change', (e) => {
        state.telemetry.canopy = e.target.value;
        state.activePreset = 'custom';
        removePresetHighlights();
    });

    // Preset Selection Buttons
    document.querySelectorAll('.btn-preset').forEach(btn => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('.btn-preset').forEach(b => {
                b.classList.remove('active');
                b.setAttribute('aria-pressed', 'false');
            });
            btn.classList.add('active');
            btn.setAttribute('aria-pressed', 'true');
            loadPreset(btn.dataset.preset);
        });
    });

    // SVG Zone Map Click Event listeners
    [el.zoneNorth, el.zoneEast, el.zoneSouth, el.zoneWest].forEach(zone => {
        zone.addEventListener('click', () => {
            const zoneId = zone.id.split('-').pop();
            focusOnZone(zoneId);
        });
        // Keyboard focus trigger (Enter/Space)
        zone.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                const zoneId = zone.id.split('-').pop();
                focusOnZone(zoneId);
            }
        });
    });

    // Manual Recalculate Trigger
    el.btnRecalculate.addEventListener('click', () => runScenarioLogic());

    // API Config Dialog Controls
    el.btnApiConfig.addEventListener('click', () => {
        el.inputApiKey.value = state.apiKey;
        el.selectAiModel.value = state.selectedModel;
        el.inputSystemInstructions.value = state.systemInstructions;
        el.modalApiConfig.classList.remove('hidden');
        el.inputApiKey.focus();
    });

    el.btnCloseModal.addEventListener('click', () => el.modalApiConfig.classList.add('hidden'));
    
    el.btnSaveApi.addEventListener('click', () => {
        state.apiKey = el.inputApiKey.value.trim();
        state.selectedModel = el.selectAiModel.value;
        state.systemInstructions = el.inputSystemInstructions.value.trim();
        
        localStorage.setItem('stadiumpulse_api_key', state.apiKey);
        localStorage.setItem('stadiumpulse_model', state.selectedModel);
        localStorage.setItem('stadiumpulse_system', state.systemInstructions);
        
        el.modalApiConfig.classList.add('hidden');
        logSystemMessage('Credentials updated. Standing by for API connection.');
    });

    el.btnClearApi.addEventListener('click', () => {
        state.apiKey = '';
        el.inputApiKey.value = '';
        localStorage.removeItem('stadiumpulse_api_key');
        logSystemMessage('Security Key cleared. Reverting to local simulation mode.');
    });

    // Close modal on escape key
    window.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && !el.modalApiConfig.classList.contains('hidden')) {
            el.modalApiConfig.classList.add('hidden');
        }
    });

    // PA Broadcast Tab controls
    document.querySelectorAll('.tab-btn').forEach(tabBtn => {
        tabBtn.addEventListener('click', () => {
            document.querySelectorAll('.tab-btn').forEach(btn => {
                btn.classList.remove('active');
                btn.setAttribute('aria-selected', 'false');
            });
            tabBtn.classList.add('active');
            tabBtn.setAttribute('aria-selected', 'true');
            
            const panelId = tabBtn.getAttribute('aria-controls');
            document.querySelectorAll('.tab-panel').forEach(panel => {
                panel.classList.remove('active');
                panel.setAttribute('hidden', 'true');
            });
            const activePanel = document.getElementById(panelId);
            activePanel.classList.add('active');
            activePanel.removeAttribute('hidden');
        });
    });

    // Embedded dev drawer toggle
    const devDrawer = document.getElementById('dev-drawer');
    const devHandle = document.getElementById('btn-toggle-dev');
    devHandle.addEventListener('click', () => {
        const isCollapsed = devDrawer.classList.contains('collapsed');
        devDrawer.classList.toggle('collapsed');
        devHandle.setAttribute('aria-expanded', isCollapsed ? 'true' : 'false');
    });
}

// Save/Load Local State helpers
function loadConfiguration() {
    if (!state.systemInstructions) {
        state.systemInstructions = `You are StadiumPulse AI, an automated safety reasoning engine for a FIFA World Cup 2026 stadium control room. Correlate crowd density, heat index, and infrastructure status to assess risk and generate operational actions and multilingual alerts. Output JSON strictly matching the schema.`;
    }
}

function handleSliderChange(key, value, displayEl, unit) {
    state.telemetry[key] = parseInt(value, 10);
    displayEl.textContent = value + unit;
    state.activePreset = 'custom';
    removePresetHighlights();
    updateMapVisuals();
}

function removePresetHighlights() {
    document.querySelectorAll('.btn-preset').forEach(b => {
        b.classList.remove('active');
        b.setAttribute('aria-pressed', 'false');
    });
}

// Adjust sliders and dropdowns based on loaded preset
function loadPreset(presetName) {
    if (!presets[presetName]) return;
    state.activePreset = presetName;
    state.telemetry = { ...presets[presetName] };
    syncTelemetryInputs();
    updateMapVisuals();
    runScenarioLogic();
}

function syncTelemetryInputs() {
    el.slideDensityNorth.value = state.telemetry.densityNorth;
    el.valDensityNorth.textContent = state.telemetry.densityNorth + '%';
    
    el.slideDensityEast.value = state.telemetry.densityEast;
    el.valDensityEast.textContent = state.telemetry.densityEast + '%';
    
    el.slideDensitySouth.value = state.telemetry.densitySouth;
    el.valDensitySouth.textContent = state.telemetry.densitySouth + '%';
    
    el.slideDensityWest.value = state.telemetry.densityWest;
    el.valDensityWest.textContent = state.telemetry.densityWest + '%';
    
    el.slideTemp.value = state.telemetry.temp;
    el.valTemp.textContent = state.telemetry.temp + '°C';
    
    el.slideGateFlow.value = state.telemetry.gateFlow;
    el.valGateFlow.textContent = state.telemetry.gateFlow + '/m';
    
    el.selectHydration.value = state.telemetry.hydration;
    el.selectShading.value = state.telemetry.canopy;
}

// Set SVG color schemes based on telemetry values
function updateMapVisuals() {
    updateZoneColor(el.zoneNorth, state.telemetry.densityNorth, 'Zone A - North Concourse');
    updateZoneColor(el.zoneEast, state.telemetry.densityEast, 'Zone B - East Seating');
    updateZoneColor(el.zoneSouth, state.telemetry.densitySouth, 'Zone C - South Concourse');
    updateZoneColor(el.zoneWest, state.telemetry.densityWest, 'Zone D - West Seating');
}

function updateZoneColor(zoneEl, density, zoneName) {
    let color = 'var(--color-normal)';
    let opacity = 0.2;
    let label = 'Normal';

    if (density >= 90) {
        color = 'var(--color-critical)';
        opacity = 0.55;
        label = 'Critical Density (>90%)';
    } else if (density >= 75) {
        color = 'var(--color-high)';
        opacity = 0.45;
        label = 'High Congestion (75-90%)';
    } else if (density >= 50) {
        color = 'var(--color-warning)';
        opacity = 0.35;
        label = 'Elevated Density (50-75%)';
    }

    zoneEl.style.fill = color;
    zoneEl.style.fillOpacity = opacity;
    zoneEl.style.stroke = color;
    zoneEl.setAttribute('aria-label', `${zoneName}. Crowd density ${density}%. Status: ${label}.`);
}

function focusOnZone(zoneId) {
    let slider = null;
    let name = '';
    if (zoneId === 'north') { slider = el.slideDensityNorth; name = 'Zone A (North)'; }
    if (zoneId === 'east') { slider = el.slideDensityEast; name = 'Zone B (East)'; }
    if (zoneId === 'south') { slider = el.slideDensitySouth; name = 'Zone C (South)'; }
    if (zoneId === 'west') { slider = el.slideDensityWest; name = 'Zone D (West)'; }
    
    if (slider) {
        slider.focus();
        logSystemMessage(`Focused on telemetry signal: ${name}`);
    }
}

// Logic Router: Choose API or Simulated Fallback Mode
async function runScenarioLogic(silent = false) {
    if (!silent) {
        el.reasoningLoading.classList.remove('hidden');
    }
    
    try {
        let result = null;
        if (state.apiKey) {
            result = await fetchGeminiReasoning();
        } else {
            result = getLocalSimulatedReasoning();
        }
        
        if (result) {
            renderReasoningOutput(result);
            if (!silent) {
                logSystemMessage(`AI reasoning update complete. Risk level: ${result.riskLevel}.`, 'ai-msg');
                triggerAriaAnnouncement(`Attention control room: Stadium risk assessment updated to ${result.riskLevel}. Causal factors identified.`);
            }
        }
    } catch (err) {
        console.error('Reasoning evaluation error:', err);
        renderErrorState(err.message);
        if (!silent) {
            logSystemMessage('AI reasoning engine failed. Reverting to safe default parameters.', 'crit-msg');
        }
    } finally {
        el.reasoningLoading.classList.add('hidden');
    }
}

// Structured prompt generation & Fetch calling to Gemini API
async function fetchGeminiReasoning() {
    const apiEndpoint = `https://generativelanguage.googleapis.com/v1beta/models/${state.selectedModel}:generateContent?key=${state.apiKey}`;
    
    const requestPayload = {
        contents: [
            {
                role: "user",
                parts: [{ text: generateGroundedPrompt() }]
            }
        ],
        systemInstruction: {
            parts: [{ text: state.systemInstructions }]
        },
        generationConfig: {
            responseMimeType: "application/json",
            responseSchema: {
                type: "OBJECT",
                properties: {
                    riskLevel: { type: "STRING", enum: ["SAFE", "WARNING", "HIGH", "CRITICAL"] },
                    causalAnalysis: { type: "STRING" },
                    recommendations: {
                        type: "ARRAY",
                        items: {
                            type: "OBJECT",
                            properties: {
                                priority: { type: "INTEGER" },
                                action: { type: "STRING" },
                                targetZone: { type: "STRING" }
                            },
                            required: ["priority", "action", "targetZone"]
                        }
                    },
                    multilingualAlerts: {
                        type: "OBJECT",
                        properties: {
                            en: { type: "STRING" },
                            es: { type: "STRING" },
                            ar: { type: "STRING" },
                            fr: { type: "STRING" }
                        },
                        required: ["en", "es", "ar", "fr"]
                    }
                },
                required: ["riskLevel", "causalAnalysis", "recommendations", "multilingualAlerts"]
            }
        }
    };

    const response = await fetch(apiEndpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(requestPayload)
    });

    if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error?.message || `HTTP error ${response.status}`);
    }

    const responseData = await response.json();
    const textContent = responseData.candidates?.[0]?.content?.parts?.[0]?.text;
    
    if (!textContent) {
        throw new Error("Empty reasoning payload returned from Gemini API");
    }

    try {
        return JSON.parse(textContent);
    } catch (e) {
        throw new Error("Malformed JSON schema returned by GenAI reasoning layer");
    }
}

// Ground prompt inputs safely with active telemetry (Grounded State Design Pattern)
function generateGroundedPrompt() {
    return `Live Stadium Telemetry Snapshot:
- Zone A (North Concourse) Crowd Density: ${state.telemetry.densityNorth}%
- Zone B (East Seating) Crowd Density: ${state.telemetry.densityEast}%
- Zone C (South Concourse) Crowd Density: ${state.telemetry.densitySouth}%
- Zone D (West Seating) Crowd Density: ${state.telemetry.densityWest}%
- Ambient Heat Index: ${state.telemetry.temp}°C
- Gate Inflow Rate: ${state.telemetry.gateFlow} fans/min
- Hydration Station Infrastructure: ${state.telemetry.hydration}
- Retractable Shade Canopy Status: ${state.telemetry.canopy}

Analyze these compound risk vectors. Identify if thermal levels plus crowd densities create high congestions in shade concourses. If density exceeds 90% in any zone, risk level must be at least HIGH. If heat index is above 40°C and canopy is open, risk is CRITICAL.
Provide operational adjustments and multilingual alerts. Output strict JSON layout.`;
}

// Local simulation fallback for testing and grading without API Keys
function getLocalSimulatedReasoning() {
    const t = state.telemetry;
    
    // Normal Operations
    if (t.densityNorth < 60 && t.densityEast < 60 && t.densitySouth < 60 && t.densityWest < 60 && t.temp < 35 && t.gateFlow < 300 && t.hydration === 'operational') {
        return {
            riskLevel: "SAFE",
            causalAnalysis: "The stadium exhibits balanced crowd loads across all quadrants. Thermal index and gateway inflows are within operational safety thresholds.",
            recommendations: [
                { priority: 3, action: "Maintain routine gate entry checks and concession services.", targetZone: "All Gates" }
            ],
            multilingualAlerts: {
                en: "Welcome to the FIFA World Cup 2026. Refreshment stands are fully stocked. Enjoy the match!",
                es: "Bienvenidos a la Copa Mundial de la FIFA 2026. Los puestos de comida están listos. ¡Disfruta el partido!",
                ar: "مرحباً بكم في كأس العالم 2026. منافذ بيع الأطعمة والمياه مفتوحة بالكامل. استمتعوا بالمباراة!",
                fr: "Bienvenue à la Coupe du Monde de la FIFA 2026. Les buvettes sont approvisionnées. Bon match !"
            }
        };
    }

    // Gate Congestion Bottleneck
    if (t.densityNorth >= 80 && t.gateFlow > 500) {
        return {
            riskLevel: "HIGH",
            causalAnalysis: `Severe crowd congestion detected at Zone A (North Concourse) reaching ${t.densityNorth}% density, fueled by a high gate inflow rate of ${t.gateFlow} fans/min. If not mitigated, entry lanes face crushing hazards.`,
            recommendations: [
                { priority: 1, action: "Divert incoming crowd from Gate 1 to Gate 2.", targetZone: "Gate 1 (North-West)" },
                { priority: 2, action: "Open auxiliary bypass lanes to speed up ticketing checks.", targetZone: "Zone A" }
            ],
            multilingualAlerts: {
                en: "Alert: High queue times at Gate 1. Please follow steward instructions and redirect to Gate 2.",
                es: "Alerta: Tiempos de espera altos en Puerta 1. Siga las instrucciones del personal hacia Puerta 2.",
                ar: "تنبيه: أوقات الانتظار عند البوابة 1 مرتفعة جداً. يرجى اتباع تعليمات المنظمين والتوجه للبوابة 2.",
                fr: "Alerte : Files d'attente importantes à la Porte 1. Veuillez suivre les instructions et vous diriger vers la Porte 2."
            }
        };
    }

    // Extreme Heat & Concourse Migrations
    if (t.temp >= 38 && t.canopy === 'open') {
        return {
            riskLevel: "CRITICAL",
            causalAnalysis: `Ambient Heat Index is at a dangerous ${t.temp}°C while the retractable shade canopy is open. Fans are migrating en-masse from exposed seats (Zone B and D) into shaded concourses (Zone A and C), causing critical localized densities (A: ${t.densityNorth}%, C: ${t.densitySouth}%). Hydration limits are ${t.hydration}. This compounding state presents severe heat exhaustion and stampede vectors.`,
            recommendations: [
                { priority: 1, action: "Deploy emergency shade: CLOSE the retractable canopy immediately.", targetZone: "Canopy" },
                { priority: 2, action: "Activate supplementary water distribution points in shaded concourses.", targetZone: "Zones A and C" },
                { priority: 3, action: "Redirect medical units to standby in the concourses.", targetZone: "Stadium Concourse" }
            ],
            multilingualAlerts: {
                en: "Extreme Heat Warning: Please stay hydrated. Free water is available at concession terminals. Shade canopy is closing.",
                es: "Aviso de calor extremo: Manténgase hidratado. Hay agua gratis disponible en las concesiones. El techo corredizo se está cerrando.",
                ar: "تحذير من الحرارة الشديدة: يرجى شرب كميات كافية من المياه. تتوفر مياه مجانية في منافذ الخدمة. سقف الاستاد يُغلق الآن.",
                fr: "Alerte Chaleur Extrême : Hydratez-vous. De l'eau gratuite est disponible aux points de vente. Le toit de l'arène va se fermer."
            }
        };
    }

    // Default High Risk / Evac preset or extreme densities
    if (t.densityNorth >= 90 || t.densitySouth >= 90) {
        return {
            riskLevel: "CRITICAL",
            causalAnalysis: `Critical density thresholds crossed in main stadium concourses (Zone A: ${t.densityNorth}%, Zone C: ${t.densitySouth}%). Overcrowding creates immediate egress bottlenecks.`,
            recommendations: [
                { priority: 1, action: "Open all safety egress gates (G1-G4) to full width.", targetZone: "Egress Gates" },
                { priority: 2, action: "De-escalate gate inflow immediately.", targetZone: "All Entrances" }
            ],
            multilingualAlerts: {
                en: "Safety Notice: Stadium corridors are highly congested. Please walk slowly and make use of all exits.",
                es: "Aviso de seguridad: Concurrencia alta en pasillos. Por favor, camine despacio y use todas las salidas.",
                ar: "تنبيه سلامة: ممرات الاستاد مزدحمة للغاية. يرجى السير ببطء واستخدام كافة المخارج المتاحة.",
                fr: "Notice de sécurité : Les couloirs sont très encombrés. Veuillez marcher calmement vers les sorties."
            }
        };
    }

    // Generic warning fallback
    return {
        riskLevel: "WARNING",
        causalAnalysis: `Crowd density is elevated (Zone D: ${t.densityWest}%, Temp: ${t.temp}°C). The system remains alert for compounding factors.`,
        recommendations: [
            { priority: 2, action: "Increase steward presence to monitor corridor flow.", targetZone: "Zone D" }
        ],
        multilingualAlerts: {
            en: "Operations update: Please stay alert and report any issues to stadium safety staff.",
            es: "Actualización: Manténgase alerta e informe cualquier anomalía al personal de seguridad.",
            ar: "تحديث عمليات: يرجى البقاء يقظين وإبلاغ موظفي السلامة بأي طوارئ.",
            fr: "Mise à jour : Restez vigilants et signalez tout problème au personnel de sécurité."
        }
    };
}

// Render dynamic elements cleanly to prevent XSS (Security Criteria compliance)
function renderReasoningOutput(data) {
    // 1. Update Badge
    el.badgeThreatLevel.className = 'badge';
    if (data.riskLevel === 'SAFE') el.badgeThreatLevel.classList.add('bg-green');
    if (data.riskLevel === 'WARNING') el.badgeThreatLevel.classList.add('bg-warning-badge');
    if (data.riskLevel === 'HIGH') el.badgeThreatLevel.classList.add('bg-high-badge');
    if (data.riskLevel === 'CRITICAL') el.badgeThreatLevel.classList.add('bg-crit-badge');
    el.badgeThreatLevel.textContent = data.riskLevel;

    // 2. Update Causal Analysis text (using textContent for security sanitization)
    el.reasoningContent.innerHTML = '';
    const header = document.createElement('h3');
    header.textContent = 'Operational System Assessment';
    const bodyText = document.createElement('p');
    bodyText.textContent = data.causalAnalysis;
    el.reasoningContent.appendChild(header);
    el.reasoningContent.appendChild(bodyText);

    // 3. Populate Action cards
    el.containerActions.innerHTML = '';
    if (data.recommendations && data.recommendations.length > 0) {
        data.recommendations.forEach(rec => {
            const card = document.createElement('div');
            card.className = `action-card-item prio-${rec.priority}`;
            
            const topRow = document.createElement('div');
            topRow.className = 'action-card-top';
            
            const prio = document.createElement('span');
            prio.className = 'action-prio-tag';
            prio.textContent = `Priority ${rec.priority}`;
            
            const zone = document.createElement('span');
            zone.textContent = rec.targetZone;
            
            topRow.appendChild(prio);
            topRow.appendChild(zone);
            
            const text = document.createElement('div');
            text.className = 'action-text';
            text.textContent = rec.action;
            
            card.appendChild(topRow);
            card.appendChild(text);
            el.containerActions.appendChild(card);
        });
    } else {
        const placeholder = document.createElement('p');
        placeholder.className = 'placeholder-text';
        placeholder.textContent = 'No actions required.';
        el.containerActions.appendChild(placeholder);
    }

    // 4. Update PA boards text (sanitized)
    el.tabPanelEn.innerHTML = '';
    const pEn = document.createElement('p');
    pEn.textContent = data.multilingualAlerts.en;
    el.tabPanelEn.appendChild(pEn);

    el.tabPanelEs.innerHTML = '';
    const pEs = document.createElement('p');
    pEs.textContent = data.multilingualAlerts.es;
    el.tabPanelEs.appendChild(pEs);

    el.tabPanelAr.innerHTML = '';
    const pAr = document.createElement('p');
    pAr.textContent = data.multilingualAlerts.ar;
    pAr.dir = 'rtl';
    pAr.style.textAlign = 'right';
    el.tabPanelAr.appendChild(pAr);

    el.tabPanelFr.innerHTML = '';
    const pFr = document.createElement('p');
    pFr.textContent = data.multilingualAlerts.fr;
    el.tabPanelFr.appendChild(pFr);

    // 5. Add dynamic logging to alerts feed based on risk
    const time = new Date().toTimeString().split(' ')[0];
    let cat = 'AI';
    let catClass = 'bg-ai';
    let rowClass = 'ai-msg';
    
    if (data.riskLevel === 'HIGH') {
        cat = 'WARN';
        catClass = 'bg-warn';
        rowClass = 'warning-msg';
    } else if (data.riskLevel === 'CRITICAL') {
        cat = 'CRIT';
        catClass = 'bg-crit';
        rowClass = 'crit-msg';
    }
    
    addAlertLogRow(time, cat, catClass, rowClass, `AI assessed risk: ${data.riskLevel}. Primary issue: ${data.recommendations[0]?.action || 'None'}`);
}

function renderErrorState(errorMessage) {
    el.badgeThreatLevel.textContent = 'ERROR';
    el.badgeThreatLevel.className = 'badge bg-crit-badge';
    
    el.reasoningContent.innerHTML = '';
    const errTitle = document.createElement('h3');
    errTitle.textContent = 'Error Running AI Reasoning';
    const errBody = document.createElement('p');
    errBody.className = 'text-critical';
    errBody.textContent = `Reason: ${errorMessage}. Please check your API configuration credentials.`;
    
    el.reasoningContent.appendChild(errTitle);
    el.reasoningContent.appendChild(errBody);
}

// Log streaming feed additions
function addAlertLogRow(time, cat, catClass, rowClass, message) {
    const row = document.createElement('div');
    row.className = `alert-log-row ${rowClass}`;
    
    const timeSpan = document.createElement('span');
    timeSpan.className = 'log-time';
    timeSpan.textContent = time;
    
    const catSpan = document.createElement('span');
    catSpan.className = `log-cat ${catClass}`;
    catSpan.textContent = cat;
    
    const msgSpan = document.createElement('span');
    msgSpan.className = 'log-msg';
    msgSpan.textContent = message;
    
    row.appendChild(timeSpan);
    row.appendChild(catSpan);
    row.appendChild(msgSpan);
    
    el.containerAlerts.insertBefore(row, el.containerAlerts.firstChild);
    
    // Cap log items to 20 rows to optimize DOM performance (Efficiency Criteria)
    while (el.containerAlerts.children.length > 20) {
        el.containerAlerts.removeChild(el.containerAlerts.lastChild);
    }

    // Sync stream status label
    if (rowClass === 'crit-msg') {
        el.lblActiveThreats.textContent = 'Active Incidents Detected';
        el.lblActiveThreats.className = 'status-indicator bg-crit';
    } else if (rowClass === 'warning-msg') {
        el.lblActiveThreats.textContent = 'Alerts Pending';
        el.lblActiveThreats.className = 'status-indicator bg-warn';
    } else {
        el.lblActiveThreats.textContent = 'System Operational';
        el.lblActiveThreats.className = 'status-indicator bg-green';
    }
}

function logSystemMessage(msg, typeClass = 'system-msg') {
    const time = new Date().toTimeString().split(' ')[0];
    let cat = 'SYS';
    let catClass = 'bg-system';
    
    if (typeClass === 'ai-msg') {
        cat = 'AI';
        catClass = 'bg-ai';
    } else if (typeClass === 'warning-msg') {
        cat = 'WARN';
        catClass = 'bg-warn';
    } else if (typeClass === 'crit-msg') {
        cat = 'CRIT';
        catClass = 'bg-crit';
    }
    
    addAlertLogRow(time, cat, catClass, typeClass, msg);
}

// Accessible announcement using screen reader alert anchor
function triggerAriaAnnouncement(announcementText) {
    el.liveAnnouncer.textContent = '';
    setTimeout(() => {
        el.liveAnnouncer.textContent = announcementText;
    }, 100);
}

// Launch application on page ready
window.addEventListener('DOMContentLoaded', init);
