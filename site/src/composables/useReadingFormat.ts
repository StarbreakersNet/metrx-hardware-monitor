import { useSite } from "@/composables/useSite";
import { SAMPLES, type TileKey } from "@/utils/dashboard/samples";
import { formatNumber } from "@/utils/typography";

export function useReadingFormat() {
  const { locale, text } = useSite();

  function formatValue(key: TileKey, value: number) {
    return formatNumber(value, SAMPLES[key].decimals, locale);
  }

  function unitOf(key: TileKey) {
    const { unit } = SAMPLES[key];
    return unit === "gigabytes" ? text.units.gigabytes : unit;
  }

  return { formatValue, unitOf };
}
