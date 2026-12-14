# Make a new US Comedy Blender 2D Cutout project (Windows): powershell -ExecutionPolicy Bypass -File new_project.ps1 videos\my_comedy
param([Parameter(Mandatory=$true)][string]$Folder)
$ErrorActionPreference = 'Stop'
$ENG = Join-Path $PSScriptRoot '..\engine\blender2d' | Resolve-Path
New-Item -ItemType Directory -Force -Path $Folder | Out-Null
Copy-Item -Recurse -Force (Join-Path $ENG '*') $Folder -Exclude '__pycache__','*.blend1'
Push-Location $Folder
foreach ($d in 'vo','sfx','music','out','frames') { New-Item -ItemType Directory -Force -Path $d | Out-Null }
Pop-Location
Write-Host "Blender 2D Cutout project ready in $Folder (cutout_core.py, bx_gp.py, pixel_qc.py, tts_us.py, ai33sfx.py, music.py, mix_audio.py, assets\)."
