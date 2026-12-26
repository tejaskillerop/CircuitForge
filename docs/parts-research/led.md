# 5mm Light Emitting Diode (`led`)

- **Part ID:** `led`
- **Status:** `existing-improved`
- **Datasheet / Reference:** Vishay TLHR5400 / Kingbright WP7113 5mm (T-1¾) Round Diffused LED
- **Sources:**
  - Vishay TLHR5400 Datasheet: https://www.vishay.com/docs/83012/tlhg5400.pdf

## Physical Body & Dimensions
- **Body Shape:** Dome-topped epoxy lens (`5.0 mm` diameter, `8.7 mm` tall) with `5.8 mm` flared bottom flange collar; **cathode side has a flattened bevel on the lower rim**; internal anvil/post cup structure (`post` on cathode, slender wire bond on anode) visible inside translucent lens.
- **Leads:** Two bottom leads; **Anode (`+`) lead is longer**, **Cathode (`-`) is shorter** under the flat bezel edge.

## Pin Count & Order
- **Pin Count:** `2`
- **Pin Order:** `anode, cathode`
- **Spacing:** `2.54 mm` (`x=22, y=76` and `x=44, y=76`).

## Markings & Polarity
- Forward voltages (`Vf`): Red/Amber `~2.0V`, Green `~2.2V`, Blue/White `~3.0V`. Recommended `If = 20 mA`, overload/burnout above `~35–40 mA`.

## Uncertainties & Simplifications
- Diode piecewise-linear MNA model matches datasheet nominal `Vf` and series dynamic resistance.
