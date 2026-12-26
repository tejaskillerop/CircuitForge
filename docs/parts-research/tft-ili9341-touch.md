# 2.8" ILI9341 TFT Touch Display (`tft-ili9341-touch`)

- **Part ID:** `tft-ili9341-touch`
- **Status:** `new-added`
- **Datasheet / Reference:** QDtech / TJCTM24028-SPI 2.4"/2.8" 240×320 TFT LCD with `ILI9341` + `XPT2046` Resistive Touch Controller
- **Sources:**
  - LCDWiki 2.8" SPI ILI9341 Documentation: http://www.lcdwiki.com/2.8inch_SPI_Module_ILI9341_SKU:MSP2807

## Physical Body & Dimensions
- **Body Shape:** Iconic red solder-mask PCB (`86 × 50 mm`) with 4 corner mounting holes, thick black-bezel glass active TFT viewport (`240 × 320` simulated UI graphics), bottom metal SD cage silhouette on reverse, and top/bottom `14-pin` main display + resistive touch `2.54 mm` header.

## Pin Count & Order
- **Pin Count:** `14`
- **Pin Order:** `vcc, gnd, cs, reset, dc, mosi, sck, led, miso, t_clk, t_cs, t_din, t_do, t_irq`
- **Header Order:** Matches exact 14-pin LCDWiki/MSP2807 layout (`1 VCC .. 9 SDO(MISO)`, `10 T_CLK .. 14 T_IRQ`).

## Markings & Polarity
- `VCC` `3.3V–5V` (J1 regulator bypass jumper), **3.3V SPI logic**! Simplified display/touch simulation model renders configurable message & live status.
