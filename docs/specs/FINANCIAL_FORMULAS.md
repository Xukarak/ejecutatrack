# FINANCIAL_FORMULAS.md — Modelo Financiero de EjecutaTrack

Este documento es la **fuente única de verdad** para todos los cálculos financieros y de avance de EjecutaTrack. Cierra las ambigüedades del `PRODUCT_REQUIREMENTS.md` y define las fórmulas exactas, el orden de cálculo, el manejo de redondeo y casos límite, con un **ejemplo numérico validado de extremo a extremo**.

> **Responsable de validación:** las fórmulas tributarias (IVA sobre AIU, retenciones, estampillas) deben ser confirmadas por un contador con experiencia en contratación de obra antes del cierre del Hito 5. Las reglas aquí descritas reflejan la parametrización acordada con el Product Owner.

---

## 0. Reglas Transversales (Obligatorias)

1. **Precisión decimal:** ningún cálculo usa el `number` nativo de JavaScript. Toda operación financiera se hace con una librería de decimales (`decimal.js` / `dinero.js`), ver `ARCHITECTURE.md` §1.1.
2. **Redondeo:** se opera a precisión completa y **solo se redondea al presentar**:
   * Montos monetarios: 2 decimales, redondeo *half-up* (medio hacia arriba).
   * Porcentajes mostrados: 2 decimales.
   * El peso porcentual y los acumulados se conservan a precisión completa internamente para evitar arrastre de error.
3. **División por cero:** todo cociente valida el denominador. Si el denominador es `0`, el resultado se reporta como `0` (o `N/A` en UI), nunca `NaN`/`Infinity`.
4. **Tolerancia de cuadre:** la suma de pesos porcentuales debe dar 100% con tolerancia de `±0.01%` (`PRODUCT_REQUIREMENTS.md` §4).

---

## 1. Nomenclatura

| Símbolo | Significado | Origen |
| :--- | :--- | :--- |
| `Qc_i` | Cantidad contratada del ítem *i* | `contract_items.quantity` |
| `Vu_i` | Valor unitario del ítem *i* | `contract_items.unit_value` |
| `Qe_i` | Cantidad ejecutada acumulada del ítem *i* | `Σ progress_reports.quantity` |
| `Qp_i` | Cantidad programada acumulada a la fecha del ítem *i* | `Σ schedule_entries.planned_quantity` con `period_end ≤ hoy` |
| `VTP` | Valor Total del Presupuesto | calculado |
| `VEF` | Valor Ejecutado Físico | calculado |
| `VPF` | Valor Programado a la Fecha | calculado |
| `CRA` | Costo Real Acumulado | `Σ cost_records.value` |

---

## 2. Presupuesto

```
Valor Total del Ítem (VT_i) = Qc_i × Vu_i
Valor Total del Presupuesto (VTP) = Σ VT_i
Peso Porcentual del Ítem (Pp_i) = VT_i / VTP        (fracción 0–1; ×100 para %)
```

* **Caso límite:** si `VTP = 0`, todos los pesos = 0.
* **Validación:** `Σ Pp_i = 1` (100%) con tolerancia ±0.01%.

---

## 3. Avance Físico (Real)

```
Valor Ejecutado del Ítem (VE_i) = Qe_i × Vu_i
Valor Ejecutado Físico (VEF)    = Σ VE_i
Avance del Ítem (%)             = Qe_i / Qc_i × 100
Avance Físico General (%)       = Σ (Qe_i/Qc_i × Pp_i) × 100
```

> **Identidad útil (optimización):** el avance ponderado equivale a `VEF / VTP × 100`. Ambas formas deben dar el mismo resultado; sirve como *check* cruzado en pruebas unitarias.

* **Excedente:** si `Qe_i > Qc_i`, se permite grabar pero se marca alerta "Mayor Cantidad Ejecutada". El avance del ítem puede superar 100%.

---

## 4. Avance Programado (Planeado) y Desviación

```
Cantidad Programada a la Fecha (Qp_i) = Σ planned_quantity (period_end ≤ hoy)
Valor Programado a la Fecha (VPF)     = Σ (Qp_i × Vu_i)
Avance Programado General (%)         = VPF / VTP × 100
Desviación de Cronograma (%)          = Avance Físico General (%) − Avance Programado General (%)
```

* **Interpretación:** Desviación `> 0` = adelanto; `< 0` = atraso; `= 0` = en cronograma.

---

## 5. AIU e IVA

Los tres componentes del AIU los **ingresa el usuario** (`tax_settings`). El IVA es **19% por defecto (editable)** y se calcula **sobre la Utilidad del AIU**, NO sobre el valor total.

```
Administración (valor) = aiu_administracion_pct/100 × VEF
Imprevistos (valor)    = aiu_imprevistos_pct/100   × VEF
Utilidad del AIU (UAIU)= aiu_utilidad_pct/100      × VEF
IVA                    = iva_pct/100 × UAIU         (= 19% × UAIU por defecto)
```

> **⚠️ Supuesto clave a validar con contador:** la base del AIU se toma aquí como el **Valor Ejecutado Físico** (valor facturable acumulado), modelo simple y suficiente para el control gerencial del MVP. Si en el contrato real los precios unitarios ya **incluyen** el AIU, la base rigurosa sería el costo directo desagregado: `Costo Directo = VEF / (1 + a + i + u)` y la Utilidad = `u × Costo Directo`. Esta variante se evaluará tras validación contable; el MVP usa la base sobre VEF.

* `UAIU` es la **base imponible del IVA** y es un concepto distinto de la "Utilidad Bruta" real (§7).

---

## 6. Deducciones Variables (Lista Configurable)

El usuario administra una lista (`contract_deductions`); cada entrada tiene `name`, `percentage` y `base` (`valor_ejecutado` por defecto, o `utilidad`).

```
Para cada deducción d:
  base_d  = VEF          si d.base = 'valor_ejecutado'
          = UAIU         si d.base = 'utilidad'
  monto_d = d.percentage/100 × base_d

Total Deducciones de Lista = Σ monto_d
```

* **Lista vacía:** `Total Deducciones de Lista = 0`.
* Ejemplos típicos de entradas: *Retención en la fuente*, *Retención de ICA*, *Estampilla Pro-Cultura*, *Pro-Desarrollo*, *Pro-Deporte*.

---

## 7. Rentabilidad (KPIs del Dashboard)

```
Utilidad Bruta Estimada   = VEF − CRA
Deducciones Estimadas      = Total Deducciones de Lista + IVA
Utilidad Neta Estimada     = Utilidad Bruta Estimada − Deducciones Estimadas
Margen de Rentabilidad (%) = Utilidad Neta Estimada / VEF × 100      (0 si VEF = 0)
```

### Semáforo de salud financiera
| Color | Condición (sugerida, parametrizable) |
| :--- | :--- |
| 🟢 Verde | Margen ≥ 10% |
| 🟡 Amarillo | 0% ≤ Margen < 10% |
| 🔴 Rojo | Margen < 0% (pérdida) |

---

## 8. Ejemplo Numérico Validado (End-to-End)

**Contrato con 3 ítems** (valores en COP):

| Ítem | Qc | Vu | VT_i = Qc×Vu | Pp_i |
| :--- | ---: | ---: | ---: | ---: |
| 1 | 100 | 50 000 | 5 000 000 | 33.3333% |
| 2 | 200 | 30 000 | 6 000 000 | 40.0000% |
| 3 | 50 | 80 000 | 4 000 000 | 26.6667% |
| **VTP** | | | **15 000 000** | **100%** |

**Avance real ejecutado:**

| Ítem | Qe | Avance %=Qe/Qc | VE_i = Qe×Vu |
| :--- | ---: | ---: | ---: |
| 1 | 60 | 60.00% | 3 000 000 |
| 2 | 100 | 50.00% | 3 000 000 |
| 3 | 20 | 40.00% | 1 600 000 |
| **VEF** | | | **7 600 000** |

* **Avance Físico General** = 7 600 000 / 15 000 000 × 100 = **50.6667%**
  *(check ponderado: 0.60×0.3333 + 0.50×0.40 + 0.40×0.2667 = 0.5067 ✓)*

**Programado a la fecha:** Qp = {70, 90, 30} → VPF = 70×50 000 + 90×30 000 + 30×80 000 = 3 500 000 + 2 700 000 + 2 400 000 = **8 600 000**
* **Avance Programado General** = 8 600 000 / 15 000 000 × 100 = **57.3333%**
* **Desviación de Cronograma** = 50.6667% − 57.3333% = **−6.6667%** → 🔴 atraso

**Costos reales:** `CRA = 5 200 000`
* **Utilidad Bruta** = 7 600 000 − 5 200 000 = **2 400 000**

**AIU (ingresado por usuario):** A = 5%, I = 3%, U = 5%
* Utilidad del AIU (UAIU) = 5% × 7 600 000 = **380 000**
* **IVA** = 19% × 380 000 = **72 200**

**Deducciones (lista, base = valor_ejecutado):**

| Deducción | % | Monto = % × VEF |
| :--- | ---: | ---: |
| Retención en la fuente | 2.50% | 190 000 |
| Retención de ICA | 0.70% | 53 200 |
| Estampilla Pro-Cultura | 1.00% | 76 000 |
| Estampilla Pro-Desarrollo | 2.00% | 152 000 |
| **Total Lista** | | **471 200** |

**Cierre:**
```
Deducciones Estimadas = 471 200 + 72 200 (IVA) = 543 400
Utilidad Neta Estimada = 2 400 000 − 543 400  = 1 856 600
Margen de Rentabilidad = 1 856 600 / 7 600 000 × 100 = 24.43%   → 🟢 Verde
```

Este ejemplo debe usarse como **caso de prueba de integración** del dashboard (ver `TEST_STRATEGY.md` §1-D).

---

## 9. Contratos de Funciones Puras (para Pruebas Unitarias)

Cobertura objetivo: **100%** (`TEST_STRATEGY.md` §2). Firmas sugeridas (los montos viajan como `Decimal`/string, no `number`):

| Función | Entrada | Salida |
| :--- | :--- | :--- |
| `calcularPesoPorcentual(items)` | lista de `{qc, vu}` | `Pp_i[]` (suma = 1 ± 0.0001) |
| `calcularAvanceItem(qe, qc)` | cantidades | `%` (0 si `qc=0`) |
| `calcularAvanceGeneral(items)` | `{qe, qc, vu}[]` | `%` |
| `calcularProgramadoALaFecha(entries, hoy)` | programación | `VPF`, `%` |
| `calcularUAIU(vef, aiuUtilidadPct)` | base + % | `UAIU` |
| `calcularIVA(uaiu, ivaPct)` | base + % | `IVA` |
| `calcularDeducciones(vef, uaiu, lista)` | bases + lista | `{detalle[], total}` |
| `calcularUtilidadNeta(vef, cra, iva, totalDeducciones)` | montos | `{bruta, neta, margen}` |

**Casos límite obligatorios a cubrir:** entrada vacía → 0; `qc = 0` → sin división por cero; lista de deducciones vacía → 0; `vef = 0` → margen 0; cantidad ejecutada > contratada → avance > 100% sin romper cálculos.
