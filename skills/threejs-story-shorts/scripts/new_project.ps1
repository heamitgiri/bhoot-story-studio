# Make a new video project from the studio engine (Windows):  powershell -ExecutionPolicy Bypass -File new_project.ps1 videos\meri_kahani
param([Parameter(Mandatory=$true)][string]$Folder)
$ErrorActionPreference = 'Stop'
$ENG = Join-Path $PSScriptRoot '..\engine\studio' | Resolve-Path
New-Item -ItemType Directory -Force -Path $Folder | Out-Null
Copy-Item -Recurse -Force (Join-Path $ENG '*') $Folder -Exclude 'node_modules','out'
Push-Location $Folder
foreach ($d in 'vo','sfx','out','parts','cast','fonts','music') { New-Item -ItemType Directory -Force -Path $d | Out-Null }
if (Test-Path (Join-Path $ENG 'node_modules')) { Copy-Item -Recurse -Force (Join-Path $ENG 'node_modules') . } else { npm install --silent --no-audit --no-fund }
if (-not (Test-Path 'fonts\Caption.ttf') -and -not (Test-Path 'fonts\Graphik-Black.ttf')) {
  try { Invoke-WebRequest -UseBasicParsing 'https://github.com/google/fonts/raw/main/ofl/poppins/Poppins-Black.ttf' -OutFile 'fonts\Caption.ttf' } catch { Write-Host "caption font download failed: put any bold .ttf at fonts\Caption.ttf" } }
Copy-Item (Join-Path $PSScriptRoot '..\data\plan_template.json') 'plan.json'
Pop-Location
Write-Host "Project ready in $Folder (plan.json, script.example.json, src\). Next: research -> plan.json -> freshness.py -> character sheet."
