# Prepara en app/assets las imágenes de origen para «npm run iconos» (@capacitor/assets):
# icono de la tienda, icono adaptable de Android (primer plano + fondo) y pantalla de arranque.
# El logo se dibuja con la misma geometría que marca/clasuno-icono.svg (la «C» y el punto rojo tomate).
# Uso: powershell -ExecutionPolicy Bypass -File app/scripts/imagenes-app.ps1
Add-Type -AssemblyName System.Drawing
$raiz = Split-Path -Parent (Split-Path -Parent $PSScriptRoot)
$dest = Join-Path $raiz 'app\assets'
New-Item -ItemType Directory -Force $dest | Out-Null
$fondo = [Drawing.ColorTranslator]::FromHtml('#0B0C0E')

function Pintar-Logo($g, [float]$cx, [float]$cy, [float]$escala) {
  # En el SVG (120×120): arco de centro (60,60), radio 30, trazo 20; punto en (88,60) de radio 11
  $g.SmoothingMode = 'AntiAlias'
  $pen = New-Object Drawing.Pen ([Drawing.ColorTranslator]::FromHtml('#F2F3F5')), (20 * $escala)
  $pen.StartCap = 'Flat'; $pen.EndCap = 'Flat'
  $r = 30 * $escala
  $ox = $cx - 60 * $escala; $oy = $cy - 60 * $escala
  $g.DrawArc($pen, $ox + (60 * $escala) - $r, $oy + (60 * $escala) - $r, 2 * $r, 2 * $r, 55.5, 249)
  $punto = New-Object Drawing.SolidBrush ([Drawing.ColorTranslator]::FromHtml('#D2492F'))
  $pr = 11 * $escala
  $g.FillEllipse($punto, $ox + 88 * $escala - $pr, $oy + 60 * $escala - $pr, 2 * $pr, 2 * $pr)
  $pen.Dispose(); $punto.Dispose()
}
function Nueva($w, $h, $color, $ruta, [float]$escala) {
  $bmp = New-Object Drawing.Bitmap $w, $h
  $g = [Drawing.Graphics]::FromImage($bmp)
  if ($color) { $g.Clear($color) } else { $g.Clear([Drawing.Color]::Transparent) }
  if ($escala -gt 0) { Pintar-Logo $g ($w / 2) ($h / 2) $escala }
  $bmp.Save($ruta, [Drawing.Imaging.ImageFormat]::Png); $g.Dispose(); $bmp.Dispose()
  Write-Host "  $([IO.Path]::GetFileName($ruta))"
}
# Icono de la tienda: el mismo que ya usa la marca (cuadrado, sin transparencia, como pide Apple)
Copy-Item (Join-Path $raiz 'marca\clasuno-icono-cuadrado-1024.png') (Join-Path $dest 'icon-only.png') -Force; Write-Host '  icon-only.png'
# Android adaptable: el sistema recorta un círculo o «squircle»; el logo va dentro del 60 % central
Nueva 1024 1024 $null (Join-Path $dest 'icon-foreground.png') 6.4
Nueva 1024 1024 $fondo (Join-Path $dest 'icon-background.png') 0
# Pantalla de arranque (2732×2732, se recorta según la pantalla): fondo oscuro y el logo en el centro
Nueva 2732 2732 $fondo (Join-Path $dest 'splash.png') 5.2
Nueva 2732 2732 $fondo (Join-Path $dest 'splash-dark.png') 5.2
Write-Host 'Listo. Ahora: cd app; npm run iconos'
