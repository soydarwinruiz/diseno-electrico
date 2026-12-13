# Prueba de extremo a extremo en un perfil de Windows desechable.
$ErrorActionPreference = 'Stop'
Set-Location "$PSScriptRoot\.."
$version = (Select-String -Path app\DisenoElectrico.html -Pattern "const APP_VERSION='([0-9.]+)'").Matches[0].Groups[1].Value
$setup = Join-Path $PWD "dist\DisenoElectrico-v$version-Instalador-x64.exe"
$app = Join-Path $env:LOCALAPPDATA 'Programs\DisenoElectrico'
$data = Join-Path $env:LOCALAPPDATA 'DisenoElectrico'
$exe = Join-Path $app 'DisenoElectrico.exe'
$pref = Join-Path $data 'no-actualizar.txt'
$log = Join-Path $data 'actualizacion-error.txt'
$menu = Join-Path ([Environment]::GetFolderPath('Programs')) 'Diseño Eléctrico'
$desktop = Join-Path ([Environment]::GetFolderPath('DesktopDirectory')) 'Diseño Eléctrico.lnk'
$flags = '/VERYSILENT /SUPPRESSMSGBOXES /NORESTART'
if (!$env:GITHUB_ACTIONS -or (Test-Path $app) -or (Test-Path $data) -or (Test-Path $menu) -or (Test-Path $desktop)) {
    throw 'Se requiere un perfil limpio de GitHub Actions.'
}
function Invoke-Checked([string]$File, [string]$Options = '') {
    $params = @{FilePath=$File; Wait=$true; PassThru=$true}
    if ($Options) { $params.ArgumentList = $Options }
    $process = Start-Process @params
    if ($process.ExitCode -ne 0) { throw "$File terminó con código $($process.ExitCode)" }
}

$env:DE_NO_LAUNCH = '1'
$env:DE_UPDATE_URL = 'http://127.0.0.1:9/latest'
Invoke-Checked $setup "$flags /ACTUALIZACIONES=no /TASKS=desktopicon"
foreach ($path in @($exe,$pref,$desktop,"$menu\Diseño Eléctrico.lnk","$menu\Configurar actualizaciones de Diseño Eléctrico.lnk")) {
    if (!(Test-Path $path)) { throw "No se instaló $path" }
}
Invoke-Checked $exe
if (Test-Path $log) { throw 'Se consultó la red con las actualizaciones desactivadas' }
if ((Get-Content "$data\version.txt") -ne $version) { throw 'La versión instalada no coincide' }
Set-Content "$data\prueba.elec.json" 'conservar'
Invoke-Checked $setup $flags
if (!(Test-Path $pref)) { throw 'La reinstalación perdió la preferencia' }
Invoke-Checked $setup "$flags /ACTUALIZACIONES=si"
if (Test-Path $pref) { throw 'No se activaron las actualizaciones' }
Invoke-Checked $exe
if (!(Test-Path $log)) { throw 'No se intentó buscar una actualización' }
Invoke-Checked "$app\unins000.exe" $flags
if ((Test-Path $exe) -or (Test-Path $desktop) -or (Test-Path "$menu\Diseño Eléctrico.lnk")) { throw 'Desinstalación incompleta' }
if ((Get-Content "$data\prueba.elec.json") -ne 'conservar') { throw 'Se eliminó un archivo de usuario' }
Write-Host 'Instalación, preferencias, actualización y desinstalación correctas.'
