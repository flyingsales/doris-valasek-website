# Erzeugt das Favicon-Set (PNG): Schweizer Kreuz, quadratisch, offizielle Proportionen
# (Kreuz 20/32 der Flaeche, Balken 6/32), Rot #FF0000 wie in der Bundes-Vorgabe.
# Kleine Groessen werden auf ganze Pixel gerundet, damit das Kreuz scharf bleibt.
# Aufruf: powershell -ExecutionPolicy Bypass -File favicon-erzeugen.ps1
Add-Type -AssemblyName System.Drawing
$ziel = Join-Path $PSScriptRoot 'assets'
function Zeichne([int]$g, [string]$datei) {
  $bmp = New-Object System.Drawing.Bitmap $g, $g
  $gr = [System.Drawing.Graphics]::FromImage($bmp)
  $gr.SmoothingMode = 'None'
  $gr.Clear([System.Drawing.Color]::FromArgb(255, 255, 0, 0))
  # Balkenbreite mit gleicher Paritaet wie $g (zentriert auf ganze Pixel), moeglichst nahe an 6/32
  $exakt = $g * 6 / 32
  $f0 = [int][Math]::Floor($exakt)
  $b = $f0; if ((($g - $b) % 2) -ne 0) { if (($exakt - $f0) -ge 0.5 -or $g -le 16) { $b = $f0 + 1 } else { $b = $f0 - 1 } }
  $l = [int][Math]::Round($g * 20 / 32); if ((($g - $l) % 2) -ne 0) { $l = $l + 1 }
  $weiss = [System.Drawing.Brushes]::White
  $gr.FillRectangle($weiss, [int](($g - $l) / 2), [int](($g - $b) / 2), $l, $b)
  $gr.FillRectangle($weiss, [int](($g - $b) / 2), [int](($g - $l) / 2), $b, $l)
  $bmp.Save((Join-Path $ziel $datei), [System.Drawing.Imaging.ImageFormat]::Png)
  Write-Output "$datei : Balken $b px, Kreuz $l px"
  $gr.Dispose(); $bmp.Dispose()
}
Zeichne 512 'icon-512.png'
Zeichne 192 'icon-192.png'
Zeichne 180 'apple-touch-icon.png'
Zeichne 48 'favicon-48.png'
Zeichne 32 'favicon-32.png'
Zeichne 16 'favicon-16.png'
