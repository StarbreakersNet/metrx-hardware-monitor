/**
 * Les broches au bord droit d'un graphique : la courbe arrive dessus comme une piste sur une puce.
 * Elles montrent la valeur actuelle sur l'échelle du graphique, une colonne par série, et celles
 * qui dépassent un seuil prennent sa couleur.
 */
export const PIN_WIDTH = 12;
export const PIN_GAP = 7;
export const PIN_COLUMN_GAP = 3;

const PIN_PITCH = 11;

function getPinColor(value, { warning, danger }, colors, serieColor) {
  if (Number.isFinite(danger) && value >= danger) {
    return colors.danger;
  }
  if (Number.isFinite(warning) && value >= warning) {
    return colors.warning;
  }
  return serieColor;
}

export const pinsPlugin = {
  id: "pins",

  afterDatasetsDraw(chart, args, { colors, thresholds }) {
    const { ctx, chartArea, scales } = chart;
    const height = chartArea.bottom - chartArea.top;
    const count = Math.max(5, Math.min(20, Math.round(height / PIN_PITCH)));
    const pitch = height / count;
    const pinHeight = pitch * 0.64;
    const range = scales.y.max - scales.y.min;

    ctx.save();
    chart.data.datasets.forEach((dataset, index) => {
      const value = dataset.data[0]?.y;
      const known = Number.isFinite(value) && range > 0;
      const ratio = known ? Math.min(1, Math.max(0, (value - scales.y.min) / range)) : 0;
      const lit = ratio > 0 ? Math.max(1, Math.round(ratio * count)) : 0;
      const x = chartArea.right + PIN_GAP + index * (PIN_WIDTH + PIN_COLUMN_GAP);

      // La piste relie la courbe à ses broches
      if (known && index === 0) {
        const y = scales.y.getPixelForValue(value);

        ctx.strokeStyle = dataset.borderColor;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(chartArea.right, y);
        ctx.lineTo(x, y);
        ctx.stroke();
      }

      for (let pin = 0; pin < count; pin++) {
        // La dernière broche allumée a toujours la couleur de la valeur affichée
        const pinValue = pin === lit - 1 ? value : scales.y.min + ((pin + 0.5) / count) * range;

        ctx.fillStyle =
          pin < lit ? getPinColor(pinValue, thresholds, colors, dataset.borderColor) : colors.off;
        ctx.beginPath();
        ctx.roundRect(
          x,
          chartArea.bottom - (pin + 1) * pitch + (pitch - pinHeight) / 2,
          PIN_WIDTH,
          pinHeight,
          2
        );
        ctx.fill();
      }
    });
    ctx.restore();
  },
};
