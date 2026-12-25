import naiveTheme from "./naive.light.js";

export default {
  // Séries fusionnées : distinctes entre elles, y compris pour un daltonien, et loin des couleurs
  // d'état (orange, rouge), réservées aux seuils
  colors: ["#007a80", "#8a6bf0", "#b0307e", "#3a6fd0", "#50646a"],
  backgroundColor: naiveTheme.common.popoverColor,
  textColor: naiveTheme.common.textColorBase,
  subtextColor: naiveTheme.common.textColor3,
  gridColor: naiveTheme.common.dividerColor,
  borderColor: naiveTheme.common.borderColor,
  primaryColor: naiveTheme.common.primaryColor,
  infoColor: naiveTheme.common.infoColor,
  errorColor: naiveTheme.common.errorColor,
  successColor: naiveTheme.common.successColor,
  warningColor: naiveTheme.common.warningColor,
};
