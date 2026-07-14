# StadiumPulse AI — Smart Stadiums & Tournament Operations

**GenAI-powered crowd control and heat index reasoning layer for stadium operations control rooms.**

Developed for **FIFA World Cup 2026** venues, StadiumPulse AI continuously monitors multi-signal telemetry (crowd density, gate inflow rates, ambient heat index, decibels, social sentiments, hydration infrastructure, shade) to predict and mitigate high-hazard situations before they occur. It utilizes **Google Gemini (Gemini 2.5 Flash)** to generate real-time operational action cards and multilingual PA announcements.

---

## 🏗️ Architecture & Data Flow

```mermaid
flowchart TD
    subgraph Controls ["Input Controllers"]
        Presets[Preset Scenarios]
        Sensors[Live Sliders: Density, Heat, Flow]
        Dropdowns[Hydration & Shade Settings]
    end

    subgraph Client ["Client Interface (HTML5 + CSS + JavaScript)"]
        UI[Operational Dashboard]
        Map[Interactive SVG Stadium Map]
        LocalStore[(Secure LocalStorage: Keys)]
    end

    subgraph GenAI ["GenAI Reasoning Layer"]
        Model[Google Gemini 2.5 Flash API]
    end

    Controls -->|Modify State| UI
    UI -->|Render Density Classes| Map
    UI -->|Check API Credentials| LocalStore
    
    UI -->|Grounded Telemetry Prompt| Model
    Model -->|Structured JSON Action Plan| UI
    
    UI -->|Render Alerts| AlertFeed[Live System Stream]
    UI -->|Render Cards| Recommendations[AI Action Cards]
    UI -->|Render Announcements| PABoard[Multilingual PA Board]
```

---

## 💡 Why GenAI over Traditional Rule-Based Systems?

An if/else rule-based system cannot:
1. **Infer Compounding Interactions:** Heat waves are dangerous, but rule-based systems struggle to reason about how 42°C heat triggers fan migrations into shade concourses, causing critical density bottlenecks near gates.
2. **Translate & Customize Announcements:** Rules cannot draft context-appropriate natural-language announcements based on the specific languages spoken by fans in a congested zone.
3. **Graceful Schema Enforcement:** By utilizing Gemini's native `responseSchema` parameters, StadiumPulse AI guarantees a structured JSON layout that seamlessly updates safety components without parsing failures.

---

## 🌟 Unique Advanced Features

1. **Dynamic Egress Path Visualizer:** Blinking neon-cyan dashed lines flow dynamically from congested concourses (>75%) to the nearest safe gate to direct exit routes.
2. **Social & Noise Sentiment Monitor:** A live crowd vibe panel containing a graphic decibel meter and a simulated social media stream. Simulated tweets are read directly by Gemini to assist reasoning.
3. **AI Staff & Medic Dispatcher:** S1, S2 (Staff) and M1, M2 (Medics) displayed as circular map badges glide smoothly (via CSS transitions) directly to critical risk zones when dispatched by AI recommendation logic.
4. **Interactive SVG Zone Map:** Stadium quadrants change colors in real time based on density (Normal <50%, Elevated 50-75%, Congested 75-90%, Critical >90%).
5. **Security (Zero Hardcoded Keys):** API keys are saved securely in browser-level `localStorage` and sent only to the official Google Vertex AI endpoints.
6. **Accessibility (WCAG 2.1 AA):**
   - High-contrast colors.
   - Screen-reader compatible announcement logs via `aria-live="assertive"`.
   - Complete keyboard navigability (`:focus-visible` outlines, focus triggers, and skip navigation links).
7. **Robust Test Coverage:**
   - In-browser unit tests verifying state logic, sanitizations, and preset mappings.
   - Python unit testing suite demonstrating server-side validation configurations.

---

## 🚀 Setup & Launch Instructions

### Requirements
- A modern web browser.
- (Optional) A Gemini API Key from Google AI Studio.

### How to Run Locally
1. Clone this repository:
   ```bash
   git clone <repo-url>
   cd c4
   ```
2. Simply double-click the `index.html` file or serve it using any local server:
   ```bash
   # If you have python installed
   python -m http.server 8000
   ```
   Open `http://localhost:8000` in your web browser.

3. Configure API Credentials:
   - Click the **API Credentials** button in the header.
   - Enter your Gemini API Key and click **Save Settings**.
   - If no key is provided, the application runs on deterministic **Simulated AI Mode** for offline evaluation.

---

## 🧪 Running the Tests

- **In-Browser Tests:** Click the **Run Tests** button in the header or toggle the **Developer Test Suite Panel** at the bottom to execute the client unit tests.
- **Python Integration Tests:** Run the following command in your terminal:
  ```bash
  python run_tests.py
  ```
