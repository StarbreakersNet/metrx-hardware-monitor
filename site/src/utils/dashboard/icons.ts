import {
  IconBoltFilled,
  IconCpu,
  IconGpu,
  IconMemory,
  IconTemperature,
  IconWaveSquare,
  IconWindmillFilled,
} from "@tabler/icons-vue";
import type { Component } from "vue";
import type { TileKey } from "@/utils/dashboard/samples";

interface TileIcons {
  metric: Component;
  part: Component;
}

export const TILE_ICONS: Record<TileKey, TileIcons> = {
  cpuTemperature: { metric: IconTemperature, part: IconCpu },
  gpuTemperature: { metric: IconTemperature, part: IconGpu },
  memory: { metric: IconMemory, part: IconMemory },
  cpuUsage: { metric: IconCpu, part: IconCpu },
  gpuUsage: { metric: IconGpu, part: IconGpu },
  gpuFan: { metric: IconWindmillFilled, part: IconGpu },
  videoMemory: { metric: IconMemory, part: IconGpu },
  gpuPower: { metric: IconBoltFilled, part: IconGpu },
  cpuClock: { metric: IconWaveSquare, part: IconCpu },
  gpuClock: { metric: IconWaveSquare, part: IconGpu },
};
