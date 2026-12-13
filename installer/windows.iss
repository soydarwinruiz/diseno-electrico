#ifndef Version
  #error Falta el argumento /DVersion
#endif

[Setup]
AppId=soydarwinruiz.DisenoElectrico
AppName=Diseño Eléctrico
AppVersion={#Version}
AppPublisher=Darwin Ruiz
AppPublisherURL=https://github.com/soydarwinruiz/diseno-electrico
AppUpdatesURL=https://github.com/soydarwinruiz/diseno-electrico/releases/latest
DefaultDirName={localappdata}\Programs\DisenoElectrico
DefaultGroupName=Diseño Eléctrico
PrivilegesRequired=lowest
ArchitecturesAllowed=x64compatible
MinVersion=10.0
DisableDirPage=yes
DisableProgramGroupPage=yes
DisableWelcomePage=no
WizardStyle=modern
SetupIconFile=icon.ico
UninstallDisplayIcon={app}\icon.ico
OutputDir=..\dist
OutputBaseFilename=DisenoElectrico-v{#Version}-Instalador-x64
VersionInfoVersion={#Version}.0
Compression=lzma2
SolidCompression=yes

[Languages]
Name: "spanish"; MessagesFile: "compiler:Languages\Spanish.isl"

[Tasks]
Name: "desktopicon"; Description: "Crear un acceso directo en el escritorio"; GroupDescription: "Accesos directos"; Flags: unchecked

[Files]
Source: "..\dist\DisenoElectrico.exe"; DestDir: "{app}"; Flags: ignoreversion
Source: "icon.ico"; DestDir: "{app}"; Flags: ignoreversion

[Icons]
Name: "{group}\Diseño Eléctrico"; Filename: "{app}\DisenoElectrico.exe"; IconFilename: "{app}\icon.ico"
Name: "{group}\Configurar actualizaciones de Diseño Eléctrico"; Filename: "{app}\DisenoElectrico.exe"; Parameters: "--actualizaciones"; IconFilename: "{app}\icon.ico"
Name: "{userdesktop}\Diseño Eléctrico"; Filename: "{app}\DisenoElectrico.exe"; IconFilename: "{app}\icon.ico"; Tasks: desktopicon

[Run]
Filename: "{app}\DisenoElectrico.exe"; Description: "Abrir Diseño Eléctrico"; Flags: nowait postinstall skipifsilent

[Code]
var
  Updates: TInputOptionWizardPage;

procedure InitializeWizard;
var
  Choice: String;
begin
  Updates := CreateInputOptionPage(wpWelcome, 'Actualizaciones de la aplicación',
    'Elija si quiere recibir las versiones nuevas al abrir el programa.',
    'Si activa esta opción, el programa consultará GitHub y descargará las novedades en segundo plano. Comprobará la huella SHA-256 y usará la versión nueva en la siguiente apertura.' + #13#10#13#10 +
    'Puede cambiar esta opción en Inicio, en «Configurar actualizaciones de Diseño Eléctrico». También puede buscar versiones desde Ayuda. Puede trabajar sin conexión.',
    False, False);
  Updates.Add('Recibir actualizaciones automáticas al abrir Diseño Eléctrico');
  Choice := Lowercase(ExpandConstant('{param:ACTUALIZACIONES|conservar}'));
  if Choice = 'conservar' then
    Updates.Values[0] := not FileExists(ExpandConstant('{localappdata}\DisenoElectrico\no-actualizar.txt'))
  else
    Updates.Values[0] := Choice = 'si';
end;

procedure CurStepChanged(CurStep: TSetupStep);
var
  Args: String;
  Code: Integer;
begin
  if CurStep = ssPostInstall then
  begin
    if Updates.Values[0] then
      Args := '--auto=si'
    else
      Args := '--auto=no';
    if not Exec(ExpandConstant('{app}\DisenoElectrico.exe'), Args, '', SW_HIDE, ewWaitUntilTerminated, Code) or (Code <> 0) then
      RaiseException('No se pudo guardar la configuración de actualizaciones.');
  end;
end;
