/** Options du menu principal (libellés traduits avec `t` de vue-i18n) */
export default t => {
  return [
    {
      label: t("menu.home"),
      key: "home",
      appIcon: "home-filled",
    },
    {
      label: t("menu.nodes"),
      key: "nodes",
      appIcon: "table-filled",
    },
    {
      label: t("menu.probes"),
      key: "probes",
      appIcon: "device-heart-monitor-filled",
    },
    {
      label: t("menu.settings"),
      key: "settings",
      appIcon: "settings-filled",
    },
    {
      label: t("menu.about"),
      key: "about",
      appIcon: "info-circle-filled",
    },
  ];
};
