; Safe one-time migration from unsigned v1.0.0 ("Videep Solar Systems") to VIDEEP SOLAR
; Prevents electron-builder's uninstallOldVersion from copying/executing the old unsigned
; v1.0.0 uninstaller (which Windows Smart App Control blocks as Un_J.exe).

!macro customInit
  ReadRegStr $R0 HKCU "${UNINSTALL_REGISTRY_KEY}" "DisplayVersion"
  ${If} $R0 == "1.0.0"
    DeleteRegValue HKCU "${UNINSTALL_REGISTRY_KEY}" "UninstallString"
    DeleteRegValue HKCU "${UNINSTALL_REGISTRY_KEY}" "QuietUninstallString"
  ${EndIf}

  ReadRegStr $R1 HKLM "${UNINSTALL_REGISTRY_KEY}" "DisplayVersion"
  ${If} $R1 == "1.0.0"
    DeleteRegValue HKLM "${UNINSTALL_REGISTRY_KEY}" "UninstallString"
    DeleteRegValue HKLM "${UNINSTALL_REGISTRY_KEY}" "QuietUninstallString"
  ${EndIf}
!macroend

!macro customInstall
  ; Clean up leftover v1.0.0 executable/uninstaller/shortcuts from the previous productName
  ; without touching %APPDATA% userData.
  Delete "$INSTDIR\Videep Solar Systems.exe"
  Delete "$INSTDIR\Uninstall Videep Solar Systems.exe"
  Delete "$DESKTOP\Videep Solar Systems.lnk"
  RMDir /r "$SMPROGRAMS\Videep Solar Systems"
!macroend
