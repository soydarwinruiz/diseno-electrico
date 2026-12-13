$ErrorActionPreference = 'Stop'
Set-Location "$PSScriptRoot\.."
$version = (Select-String -Path app\DisenoElectrico.html -Pattern "const APP_VERSION='([0-9.]+)'").Matches[0].Groups[1].Value
$compiler = Join-Path ${env:ProgramFiles(x86)} 'Inno Setup 6\ISCC.exe'
if (!(Test-Path $compiler)) {
    $compiler = (Get-Command ISCC.exe -ErrorAction Stop).Source
}
& $compiler "/DVersion=$version" installer\windows.iss
if ($LASTEXITCODE -ne 0) { throw 'Error al compilar el instalador' }
