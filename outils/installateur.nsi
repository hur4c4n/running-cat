; Installateur de Chat-fusée : dans le dossier de l'utilisateur, sans droits d'administrateur
Unicode true
!include LogicLib.nsh
Name "Chat-fusée"
OutFile "..\sortie\Chat-fusee-installer.exe"
Icon "..\icone.ico"
UninstallIcon "..\icone.ico"
RequestExecutionLevel user
InstallDir "$LOCALAPPDATA\Programs\Chat-fusee"
SetCompressor /SOLID lzma
LoadLanguageFile "${NSISDIR}\Contrib\Language files\French.nlf"
Page instfiles
UninstPage uninstConfirm
UninstPage instfiles
AutoCloseWindow true
!define CLE "Software\Microsoft\Windows\CurrentVersion\Uninstall\Chat-fusee"
Section
  ClearErrors
  ${If} ${FileExists} "$INSTDIR\Chat-fusee.exe"
    Delete "$INSTDIR\Chat-fusee.exe"
    ${If} ${Errors}
      MessageBox MB_OK|MB_ICONEXCLAMATION "Ferme d'abord Chat-fusée, puis relance l'installation." /SD IDOK
      Abort
    ${EndIf}
  ${EndIf}
  SetOutPath "$INSTDIR"
  File /r "..\sortie\win-unpacked\*.*"
  WriteUninstaller "$INSTDIR\Desinstaller.exe"
  CreateShortcut "$DESKTOP\Chat-fusée.lnk" "$INSTDIR\Chat-fusee.exe"
  CreateShortcut "$SMPROGRAMS\Chat-fusée.lnk" "$INSTDIR\Chat-fusee.exe"
  WriteRegStr HKCU "${CLE}" "DisplayName" "Chat-fusée"
  WriteRegStr HKCU "${CLE}" "DisplayIcon" "$INSTDIR\Chat-fusee.exe"
  WriteRegStr HKCU "${CLE}" "UninstallString" '"$INSTDIR\Desinstaller.exe"'
  WriteRegDWORD HKCU "${CLE}" "NoModify" 1
  WriteRegDWORD HKCU "${CLE}" "NoRepair" 1
SectionEnd
Function .onInstSuccess
  IfSilent +2
  Exec '"$INSTDIR\Chat-fusee.exe"'
FunctionEnd
Section "Uninstall"
  Delete "$DESKTOP\Chat-fusée.lnk"
  Delete "$SMPROGRAMS\Chat-fusée.lnk"
  RMDir /r "$LOCALAPPDATA\Programs\Chat-fusee"
  DeleteRegKey HKCU "${CLE}"
  DeleteRegValue HKCU "Software\Microsoft\DirectX\UserGpuPreferences" "$LOCALAPPDATA\Programs\Chat-fusee\Chat-fusee.exe"
SectionEnd
