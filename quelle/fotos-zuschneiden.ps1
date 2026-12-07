# Schneidet die retuschierten Fotos (seit 05.12.2026; Originale im Ordner "Doris Valasek Fotoshoting") fuer die Website zu (JPG; die WebP-Fassung erzeugt build.mjs).
# Aufruf: powershell -ExecutionPolicy Bypass -File fotos-zuschneiden.ps1 [-Nur name]
# Jede Zeile in fotos-auswahl.json: datei, ziel, breite, seitenverhaeltnis (b/h), cx (Bildmitte 0..1), oben (0..1), anteil (Breite des Ausschnitts 0..1)
param([string]$Quelle = 'C:\Users\norma\Meine Ablage\Flyingsales_Norman\03 Kunden\Doris Valasek\Doris fots retouchiert', [string]$Nur = '')
Add-Type -AssemblyName System.Drawing
$ziel = Join-Path $PSScriptRoot 'assets\bilder'
$enc = [System.Drawing.Imaging.ImageCodecInfo]::GetImageEncoders() | Where-Object { $_.MimeType -eq 'image/jpeg' }
$par = New-Object System.Drawing.Imaging.EncoderParameters 1
$par.Param[0] = New-Object System.Drawing.Imaging.EncoderParameter ([System.Drawing.Imaging.Encoder]::Quality), ([long]88)
$jobs = Get-Content (Join-Path $PSScriptRoot 'fotos-auswahl.json') -Raw -Encoding UTF8 | ConvertFrom-Json
foreach ($j in $jobs) {
  if ($Nur -and $j.ziel -notlike "*$Nur*") { continue }
  $img = [System.Drawing.Image]::FromFile((Join-Path $Quelle $j.datei))
  $cw = [int]($img.Width * $j.anteil); $ch = [int]($cw / $j.verhaeltnis)
  if ($ch -gt $img.Height) { $ch = $img.Height; $cw = [int]($ch * $j.verhaeltnis) }
  $x = [int]($img.Width * $j.cx - $cw / 2); $x = [Math]::Max(0, [Math]::Min($x, $img.Width - $cw))
  $y = [int]($img.Height * $j.oben); $y = [Math]::Max(0, [Math]::Min($y, $img.Height - $ch))
  $w = [int]$j.breite; $h = [int][Math]::Round($w / $j.verhaeltnis)
  $bmp = New-Object System.Drawing.Bitmap $w, $h
  $g = [System.Drawing.Graphics]::FromImage($bmp); $g.InterpolationMode = 'HighQualityBicubic'; $g.PixelOffsetMode = 'HighQuality'
  $g.DrawImage($img, (New-Object System.Drawing.Rectangle 0, 0, $w, $h), (New-Object System.Drawing.Rectangle $x, $y, $cw, $ch), 'Pixel')
  $bmp.Save((Join-Path $ziel $j.ziel), $enc, $par)
  Write-Output ("{0} -> {1} ({2}x{3})" -f $j.datei, $j.ziel, $w, $h)
  $g.Dispose(); $bmp.Dispose(); $img.Dispose()
}
