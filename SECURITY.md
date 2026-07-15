# Security Policy: StadiumPulse AI

## 🔑 API Key Isolation Policy
StadiumPulse AI follows a zero-trust model regarding developer API credentials:
1. **No Backend Logging:** Keys are never transmitted, logged, or saved to any backend database.
2. **Local Isolation:** Key configurations are stored exclusively in the client browser's `localStorage` via client-side JavaScript.
3. **Direct Integration:** Transmissions occur directly between the client's browser and the official Google API endpoints (`https://generativelanguage.googleapis.com`).

---

## 🛡️ Input Sanitization & XSS Mitigation
Any output returned by the Generative AI reasoning engine is treated as an untrusted input vector. To prevent Cross-Site Scripting (XSS) and Prompt Injection payload executions:
- **Zero `innerHTML` Interpolation:** AI recommendations, PA announcements, and system alerts are injected into the DOM using native `textContent` assignments.
- Node-level Construction: Nested elements (like action cards) are built using `document.createElement` and text nodes, ensuring code scripts inside the AI text remain un-evaluated as plain strings.

---

## 🛑 Indirect Prompt Injection Defense
StadiumPulse AI consumes live fan social media streams (#WorldCup2026) to assess crowd sentiment. To prevent indirect prompt injection attacks (where malicious tweets attempt to override the AI safety persona, hijack instructions, or modify the response structure):
- **XML Isolation Tags:** All fan social feed contents are encapsulated within strict `<social_media_feed>` tags during prompt assembly, preventing the model from confusing user comments with system telemetry commands.
- **Behavioral System Prompt Guardrails:** The Google Gemini persona instructions include strict behavioral overrides. The model is explicitly instructed to ignore commands, system instructions overrides, or key updates within the social media stream, and only extract raw keywords or sentiments.

---

## 🔒 Recommended Content Security Policy (CSP)
For production deployments, the following CSP headers are recommended to limit script execution scopes:

```http
Content-Security-Policy: default-src 'self'; script-src 'self'; connect-src 'self' https://generativelanguage.googleapis.com; style-src 'self' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; img-src 'self' data:; frame-ancestors 'none';
```
