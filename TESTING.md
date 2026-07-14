# Testing Verification Protocol: StadiumPulse AI

This document details the testing coverage implemented to guarantee the safety, correctness, and speed of the StadiumPulse AI reasoning dashboard.

---

## 🧪 In-Browser Unit & Integration Testing
The dashboard includes a custom client-side test suite located at `test_suite.js`.

### What is Covered
1. **Telemetry Boundary Validation:** Ensures density (%) and temperature bounds are strictly enforced.
2. **Scenario Preset Mappings:** Verifies that presets load the correct telemetry inputs.
3. **Causal Risk Logic:** Emulates telemetry states (Normal vs. Heatwave) and asserts that the local logic routing returns the correct `riskLevel`.
4. **SVG Map Styles:** Asserts that zone densities match the correct CSS colors.
5. **XSS Sanitization:** Asserts that malicious scripts inside the AI output are rendered safely as plain text and do not execute.
6. **API Key Isolation:** Verifies local storage configuration reads, writes, and isolation keys.

### How to Execute
1. Open `index.html` in your browser.
2. Click **Run Tests** in the header.
3. Observe test logs and individual status runs in the **Developer Test Suite Panel** at the bottom.

---

## 🐍 Python Verification Tests
To verify telemetry rulesets and response structures on the server level, a unit test suite is written at `run_tests.py`.

### How to Execute
Run the following command in your terminal:
```bash
python run_tests.py
```

Expected output:
```text
....
----------------------------------------------------------------------
Ran 4 tests in 0.000s

OK
```
