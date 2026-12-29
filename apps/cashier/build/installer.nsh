; la dezinstalare (nu și la actualizare) dispare și pornirea odată cu Windows
!macro customUnInstall
  ${ifNot} ${isUpdated}
    DeleteRegValue HKCU "Software\Microsoft\Windows\CurrentVersion\Run" "com.restoocean.casier"
    DeleteRegValue HKCU "Software\Microsoft\Windows\CurrentVersion\Explorer\StartupApproved\Run" "com.restoocean.casier"
  ${endIf}
!macroend
