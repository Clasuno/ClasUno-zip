# Hace las imágenes que salen al compartir un enlace de ClasUno (1200 × 630, JPG) a partir de vista-previa.html.
# Usa Microsoft Edge sin ventana (viene con Windows). Ejecutar desde cualquier sitio:
#   powershell -ExecutionPolicy Bypass -File marca\vista-previa\hacer-imagenes.ps1
# Salen en web\assets\marca\compartir-<variante>.jpg
$ErrorActionPreference = 'Stop'
$aqui = Split-Path -Parent $MyInvocation.MyCommand.Path
$destino = Join-Path $aqui '..\..\web\assets\marca' | Resolve-Path
$edge = @("${env:ProgramFiles(x86)}\Microsoft\Edge\Application\msedge.exe", "$env:ProgramFiles\Microsoft\Edge\Application\msedge.exe") | Where-Object { Test-Path $_ } | Select-Object -First 1
if (-not $edge) { throw 'No encuentro Microsoft Edge.' }
Add-Type -AssemblyName System.Drawing
$html = (Resolve-Path (Join-Path $aqui 'vista-previa.html')).Path -replace '\\', '/'
$tmp = Join-Path $env:TEMP 'clasuno-vista-previa'; New-Item -ItemType Directory -Force $tmp | Out-Null
$jpeg = [System.Drawing.Imaging.ImageCodecInfo]::GetImageEncoders() | Where-Object { $_.MimeType -eq 'image/jpeg' }
$calidad = New-Object System.Drawing.Imaging.EncoderParameters 1
$calidad.Param[0] = New-Object System.Drawing.Imaging.EncoderParameter ([System.Drawing.Imaging.Encoder]::Quality), 88L
foreach ($v in 'general', 'kids', 'juegos', 'profes', 'grupos') {
  $png = Join-Path $tmp "$v.png"; if (Test-Path $png) { Remove-Item $png }
  $perfil = Join-Path $tmp "perfil-$v"
  $args = @('--headless=new', '--disable-gpu', '--hide-scrollbars', '--force-device-scale-factor=1', '--window-size=1200,630', '--virtual-time-budget=6000', "`"--user-data-dir=$perfil`"", "`"--screenshot=$png`"", "`"file:///$html#$v`"")
  Start-Process -FilePath $edge -ArgumentList $args -Wait -WindowStyle Hidden
  $t = 0; while (-not (Test-Path $png) -and $t -lt 40) { Start-Sleep -Milliseconds 250; $t++ }
  if (-not (Test-Path $png)) { throw "Edge no ha hecho la imagen $v" }
  $img = [System.Drawing.Image]::FromFile($png)
  $sal = Join-Path $destino "compartir-$v.jpg"
  $img.Save($sal, $jpeg, $calidad); $img.Dispose()
  "{0}  {1:N0} KB" -f $sal, ((Get-Item $sal).Length / 1KB)
}
