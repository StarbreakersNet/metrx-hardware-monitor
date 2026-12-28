const PLATFORMS = {
  windows: { name: "Windows", icon: "brand-windows" },
  macos: { name: "macOS", icon: "brand-apple" },
  linux: { name: "Linux", icon: "device-desktop" },
};

export function getPlatformName(platform) {
  return PLATFORMS[platform]?.name ?? platform;
}

export function getPlatformIcon(platform) {
  return PLATFORMS[platform]?.icon ?? "device-desktop";
}
