# Saca en SQL la lista de zonas de web/assets/datos.js (ciudades y barrios de toda España), para public.zones.
# Usa Microsoft Edge sin ventana (viene con Windows). Ejecutar desde la carpeta del proyecto:
#   powershell -ExecutionPolicy Bypass -File supabase\zonas-sql.ps1
# Escribe supabase\zonas-nuevas.sql: pásaselo a Bruno para que lo ejecute en Supabase (SQL Editor).
# Hace falta cada vez que se añaden zonas en datos.js; si no, los profes de esas zonas no pueden guardar su ficha.
$ErrorActionPreference = 'Stop'
$aqui = Split-Path -Parent $MyInvocation.MyCommand.Path
$edge = @("${env:ProgramFiles(x86)}\Microsoft\Edge\Application\msedge.exe", "$env:ProgramFiles\Microsoft\Edge\Application\msedge.exe") | Where-Object { Test-Path $_ } | Select-Object -First 1
if (-not $edge) { throw 'No encuentro Microsoft Edge.' }
$url = 'file:///' + ((Join-Path $aqui 'zonas-sql.html') -replace '\\', '/')
$tmp = Join-Path $env:TEMP 'clasuno-zonas-dom.html'
Start-Process -FilePath $edge -ArgumentList @('--headless=new', '--disable-gpu', '--allow-file-access-from-files', '--virtual-time-budget=3000', '--dump-dom', $url) -RedirectStandardOutput $tmp -NoNewWindow -Wait
$dom = [IO.File]::ReadAllText($tmp, [Text.Encoding]::UTF8)
$m = [regex]::Match($dom, '<pre id="sql">([\s\S]*?)</pre>')
if (-not $m.Success -or $m.Groups[1].Value -notmatch 'insert into') { throw 'Edge no ha sacado el SQL' }
$sql = "alter table public.zones add column if not exists ciudad text;`n" + [Net.WebUtility]::HtmlDecode($m.Groups[1].Value) + "`n"
$dest = Join-Path $aqui 'zonas-nuevas.sql'
[IO.File]::WriteAllText($dest, $sql, (New-Object Text.UTF8Encoding($false)))
Write-Host "Hecho: $dest"