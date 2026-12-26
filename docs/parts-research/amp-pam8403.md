# PAM8403 3W+3W Stereo Class-D Audio Amplifier (`amp-pam8403`)
- **Part ID:** `amp-pam8403`
- **Model Quality:** `Simplified`
- **Datasheet / Reference:** Diodes Inc. PAM8403 Dual 3W Filterless Class-D Stereo Audio Amp (`2.5V–5.5V`, `4Ω–8Ω` Load)
- **Sources:**
  - PAM8403 Datasheet: https://www.diodes.com/assets/Datasheets/PAM8403.pdf
## Physical Body & Dimensions
- 21 × 18 mm red/green stereo mini amp PCB with PAM8403 SOIC-16, input header (`VCC, GND, LIN, RIN`), and BTL speaker pads (`L+, L-, R+, R-`).
## Pin Count & Order
- **Pin Count:** `8`
- **Pin Order:** `vcc, gnd, lin, rin, l_pos, l_neg, r_pos, r_neg`
## Uncertainty & Model Notes
- Strictly `<= 5.5V` (`6V` kills IC immediately). Bridge-tied load (`L-/R-` must NEVER connect to `GND`!). Checked cleanly in Checker.
