; Compléments à l'installateur Windows de Tauri, pour le lancement au démarrage (voir
; src/autostart.rs). Tauri retire l'entrée « Run » de l'utilisateur, mais pas l'état que Windows
; garde à côté, ni l'entrée de tout l'ordinateur qu'écrivait Metrx jusqu'à la 2.1.0 quand il était
; lancé en administrateur.
;
; Rien n'est touché pendant une mise à jour ($UpdateMode).

!define RUN_KEY "Software\Microsoft\Windows\CurrentVersion\Run"
!define RUN_STATE_KEY "Software\Microsoft\Windows\CurrentVersion\Explorer\StartupApproved\Run"
!define RESTORE_AUTOSTART "RestoreAutostart"

; Entrée de tout l'ordinateur qui lance cette copie de Metrx, ou "" dans $0. Utilise aussi $1.
!macro ReadComputerAutostart
  ReadRegStr $0 HKLM "${RUN_KEY}" "${PRODUCTNAME}"
  StrLen $1 "$INSTDIR\${MAINBINARYNAME}.exe"
  StrCpy $1 $0 $1
  ${If} $1 != "$INSTDIR\${MAINBINARYNAME}.exe"
    StrCpy $0 ""
  ${EndIf}
!macroend

; Avant que Tauri retire l'entrée : la retient, pour que la réinstallation la remette. Effacé avec
; les réglages si l'utilisateur coche « Supprimer les données de l'application »
!macro NSIS_HOOK_PREUNINSTALL
  ${If} $UpdateMode <> 1
    !insertmacro ReadComputerAutostart
    ${If} $0 == ""
      ReadRegStr $0 HKCU "${RUN_KEY}" "${PRODUCTNAME}"
    ${EndIf}
    ${If} $0 != ""
      WriteRegDWORD SHCTX "${MANUPRODUCTKEY}" "${RESTORE_AUTOSTART}" 1
    ${EndIf}
  ${EndIf}
!macroend

!macro NSIS_HOOK_POSTUNINSTALL
  ${If} $UpdateMode <> 1
    DeleteRegValue HKCU "${RUN_STATE_KEY}" "${PRODUCTNAME}"

    ; Sans effet si le désinstallateur n'a pas les droits administrateur
    !insertmacro ReadComputerAutostart
    ${If} $0 != ""
      DeleteRegValue HKLM "${RUN_KEY}" "${PRODUCTNAME}"
    ${EndIf}

    ; Metrx a pu retirer l'entrée lui-même, sans son état
    ReadRegStr $0 HKLM "${RUN_KEY}" "${PRODUCTNAME}"
    ${If} $0 == ""
      DeleteRegValue HKLM "${RUN_STATE_KEY}" "${PRODUCTNAME}"
    ${EndIf}
  ${EndIf}
!macroend

!macro NSIS_HOOK_POSTINSTALL
  ReadRegDWORD $0 SHCTX "${MANUPRODUCTKEY}" "${RESTORE_AUTOSTART}"
  ${If} $0 = 1
    WriteRegStr HKCU "${RUN_KEY}" "${PRODUCTNAME}" "$\"$INSTDIR\${MAINBINARYNAME}.exe$\""
  ${EndIf}
  DeleteRegValue SHCTX "${MANUPRODUCTKEY}" "${RESTORE_AUTOSTART}"
!macroend
