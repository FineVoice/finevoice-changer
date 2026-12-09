!macro customInstall
  # Visible copy with the preferred name; the original stays hidden because upgrades rely on it.
  CopyFiles /SILENT "$INSTDIR\${UNINSTALL_FILENAME}" "$INSTDIR\uninstall-finevoice-changer.exe"
  SetFileAttributes "$INSTDIR\${UNINSTALL_FILENAME}" HIDDEN
!macroend
