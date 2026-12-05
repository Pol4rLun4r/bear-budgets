$ErrorActionPreference = 'Stop'

if (-not (Get-Command winget -ErrorAction SilentlyContinue)) {
  throw 'winget não foi encontrado. Instale o App Installer pela Microsoft Store e execute este script novamente.'
}

function Install-WingetPackage {
  param(
    [Parameter(Mandatory = $true)]
    [string] $PackageId,
    [string[]] $AdditionalArguments = @()
  )

  Write-Host "Instalando $PackageId..."
  & winget install --id $PackageId --exact --accept-package-agreements --accept-source-agreements @AdditionalArguments
  if ($LASTEXITCODE -ne 0) {
    throw "A instalação de $PackageId falhou (winget exit code $LASTEXITCODE)."
  }
}

if (-not (Get-Command nvm -ErrorAction SilentlyContinue)) {
  Install-WingetPackage -PackageId 'CoreyButler.NVMforWindows'
} else {
  Write-Host 'NVM for Windows já está instalado.'
}

$pythonAvailable = $false
if (Get-Command py -ErrorAction SilentlyContinue) {
  & py -3 -c 'import sys; print(sys.version)' 2>$null
  $pythonAvailable = $LASTEXITCODE -eq 0
}

if (-not $pythonAvailable) {
  Install-WingetPackage -PackageId 'Python.Python.3.11'
} else {
  Write-Host 'Python 3 já está disponível pelo launcher py.'
}

$vswherePath = Join-Path ${env:ProgramFiles(x86)} 'Microsoft Visual Studio\Installer\vswhere.exe'
$cppBuildToolsAvailable = $false
if (Test-Path $vswherePath) {
  $installationPath = & $vswherePath -latest -products '*' -requires Microsoft.VisualStudio.Component.VC.Tools.x86.x64 -property installationPath
  $cppBuildToolsAvailable = -not [string]::IsNullOrWhiteSpace($installationPath)
}

if (-not $cppBuildToolsAvailable) {
  Install-WingetPackage `
    -PackageId 'Microsoft.VisualStudio.2022.BuildTools' `
    -AdditionalArguments @(
      '--override',
      '--wait --quiet --add Microsoft.VisualStudio.Workload.VCTools --includeRecommended --norestart'
    )
} else {
  Write-Host 'Visual Studio Build Tools com compilador C++ já está instalado.'
}

Write-Host ''
Write-Host 'Preparação concluída. Feche e reabra o terminal e, na pasta do projeto, execute:'
Write-Host '  nvm install 22'
Write-Host '  nvm use 22'
Write-Host '  node -v'
Write-Host '  py -3 --version'
Write-Host '  npm ci'
