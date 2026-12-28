/**
 * Paramètres affichés dans la page « Paramètres ».
 *
 * Les textes sont traduits à l'affichage : `key` désigne la catégorie (`settings.categories.*`)
 * ou le réglage (`settings.items.*.label`, `.description` et `.info` si `info: true`).
 * Les options utilisent `labelKey` (traduit) ou `label` (affiché tel quel).
 * `disabled` reçoit le store utilisateur et dit si un autre réglage rend celui-ci sans effet.
 */
/** Fréquences proposées pour les sondes et pour les courbes */
const FREQUENCY_OPTIONS = [
  { label: "500 ms", value: 500 },
  { label: "1 s", value: 1000 },
  { label: "2 s", value: 2000 },
  { label: "3 s", value: 3000 },
  { label: "4 s", value: 4000 },
  { label: "5 s", value: 5000 },
  { label: "10 s", value: 10000 },
  { label: "20 s", value: 20000 },
  { label: "30 s", value: 30000 },
  { label: "1 min", value: 60000 },
];

export default [
  {
    type: "categ",
    key: "general",
    icon: "adjustments-horizontal",
    children: [
      {
        type: "select",
        icon: "language",
        key: "language",
        options: [
          { labelKey: "settings.items.language.system", value: "system" },
          { label: "Français", value: "fr" },
          { label: "English", value: "en" },
        ],
        storePath: ["desktop", "language"],
      },
      {
        type: "switch",
        icon: "power",
        key: "startOnLogin",
        storePath: ["desktop", "startOnLogin"],
      },
      {
        type: "switch",
        icon: "minimize",
        key: "startMinimized",
        storePath: ["desktop", "startMinimized"],
      },
    ],
  },
  {
    type: "categ",
    key: "appearance",
    icon: "palette",
    children: [
      {
        type: "choice",
        icon: "palette-filled",
        key: "theme",
        options: [
          { labelKey: "settings.items.theme.dark", value: "dark", icon: "moon-filled" },
          { labelKey: "settings.items.theme.light", value: "light", icon: "sun-filled" },
          { labelKey: "settings.items.theme.system", value: "system", icon: "device-desktop" },
        ],
        storePath: ["settings", "theme"],
      },
      {
        type: "switch",
        icon: "layout-sidebar-left-collapse-filled",
        key: "showSideMenu",
        storePath: ["settings", "showSideMenu"],
      },
      {
        type: "switch",
        icon: "tag",
        key: "showMenuLabels",
        storePath: ["settings", "showMenuLabels"],
      },
    ],
  },
  {
    type: "categ",
    key: "charts",
    icon: "chart-line",
    preview: true,
    children: [
      {
        type: "number",
        icon: "table-filled",
        key: "chartColumns",
        storePath: ["settings", "chartColumns"],
      },
      {
        type: "switch",
        icon: "layout-dashboard-filled",
        key: "chartDashboard",
        info: true,
        storePath: ["settings", "chartDashboard"],
      },
      {
        type: "number",
        icon: "ruler-measure-2",
        key: "chartHeight",
        min: 5,
        max: 50,
        disabled: ({ settings }) => settings.chartDashboard,
        storePath: ["settings", "chartHeight"],
      },
      {
        type: "switch",
        icon: "heading",
        key: "showChartTitle",
        storePath: ["settings", "showChartTitle"],
      },
      {
        type: "switch",
        icon: "chart-area-filled",
        key: "showXLabel",
        storePath: ["settings", "showXLabel"],
      },
      {
        type: "switch",
        icon: "crosshair",
        key: "chartCursorSync",
        storePath: ["settings", "chartCursorSync"],
      },
      {
        type: "switch",
        icon: "player-play-filled",
        key: "chartAnimation",
        info: true,
        storePath: ["settings", "chartAnimation"],
      },
    ],
  },
  {
    type: "categ",
    key: "metrics",
    icon: "metronome",
    preview: true,
    children: [
      {
        type: "select",
        icon: "metronome",
        key: "nodeFrequency",
        options: FREQUENCY_OPTIONS,
        storePath: ["settings", "nodeFrequency"],
      },
      {
        type: "select",
        icon: "chart-line",
        key: "chartFrequency",
        info: true,
        options: FREQUENCY_OPTIONS,
        storePath: ["settings", "chartFrequency"],
      },
      {
        type: "number",
        icon: "arrow-autofit-width-filled",
        key: "chartBufferSize",
        max: 30,
        storePath: ["settings", "chartBufferSize"],
      },
    ],
  },
  {
    type: "categ",
    key: "update",
    icon: "refresh",
    children: [
      {
        type: "switch",
        icon: "refresh",
        key: "autoUpdate",
        storePath: ["settings", "autoUpdate"],
      },
      {
        type: "choice",
        icon: "git-branch",
        key: "updateChannel",
        options: [
          // « latest » : valeur enregistrée chez les utilisateurs, à garder pour ne pas perdre leur choix
          { label: "Stable", value: "latest" },
          { label: "Beta", value: "beta" },
          { label: "Alpha", value: "alpha" },
        ],
        storePath: ["settings", "updateChannel"],
      },
    ],
  },
];
