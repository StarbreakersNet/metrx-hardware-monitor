import naiveTheme from "./naive.dark.js";

export default {
  // Séries fusionnées : distinctes entre elles, y compris pour un daltonien, et loin des couleurs
  // d'état (orange, rouge), réservées aux seuils
  colors: ["#2bdddd", "#8e8cff", "#f28bc8", "#4a90e2", "#9db0b5"],
  backgroundColor: naiveTheme.common.popoverColor,
  textColor: naiveTheme.common.textColorBase,
  subtextColor: naiveTheme.common.textColor3,
  gridColor: naiveTheme.common.dividerColor + "99",
  borderColor: naiveTheme.common.borderColor,
  primaryColor: naiveTheme.common.primaryColor,
  infoColor: naiveTheme.common.infoColor,
  errorColor: naiveTheme.common.errorColor,
  successColor: naiveTheme.common.successColor,
  warningColor: naiveTheme.common.warningColor,
};
