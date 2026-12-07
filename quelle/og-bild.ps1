# Erzeugt ein Vorschaubild (1200 x 630) fuer LinkedIn, Facebook, WhatsApp.
# Aufruf: powershell -File og-bild.ps1 -Out bild.jpg -Kicker "15. Januar 2027" -Titel "Albisgüetli-Tagung" -Zeile "Zürich"
param(
  [Parameter(Mandatory)][string]$Out,
  [string]$Kicker = "",
  [Parameter(Mandatory)][string]$Titel,
  [string]$Zeile = "",
  [string]$Foto = "$PSScriptRoot\assets\bilder\doris-valasek-portrait.jpg",
  [string]$Logo = "$PSScriptRoot\assets\bilder\pro-schweiz-logo.jpg"
)
Add-Type -AssemblyName System.Drawing
$W = 1200; $H = 630
$bmp = New-Object System.Drawing.Bitmap $W, $H
$g = [System.Drawing.Graphics]::FromImage($bmp)
$g.SmoothingMode = 'AntiAlias'; $g.InterpolationMode = 'HighQualityBicubic'; $g.TextRenderingHint = 'AntiAliasGridFit'

$navy = [System.Drawing.Color]::FromArgb(28, 39, 64)
$red  = [System.Drawing.Color]::FromArgb(200, 16, 46)
$mist = [System.Drawing.Color]::FromArgb(216, 220, 223)
$g.Clear($navy)

# Foto rechts auf hellgrauem Feld
$photoX = 780
$g.FillRectangle((New-Object System.Drawing.SolidBrush $mist), $photoX, 0, ($W - $photoX), $H)
if ($Foto -and (Test-Path $Foto)) {
  # Foto füllt die ganze Höhe; seitlich mittig zugeschnitten
  $img = [System.Drawing.Image]::FromFile($Foto)
  $tw = $W - $photoX
  $s = [math]::Max($tw / $img.Width, $H / $img.Height)
  $sw = [int]($tw / $s); $sh = [int]($H / $s)
  $sx = [int](($img.Width - $sw) / 2)
  $g.DrawImage($img, (New-Object System.Drawing.Rectangle $photoX, 0, $tw, $H), (New-Object System.Drawing.Rectangle $sx, 0, $sw, $sh), 'Pixel')
  $img.Dispose()
} else {
  # ohne Foto: grosses Schweizerkreuz als Motiv
  $g.FillRectangle((New-Object System.Drawing.SolidBrush $red), $photoX, 0, ($W - $photoX), $H)
  $cx = $photoX + ($W - $photoX) / 2; $cy = $H / 2; $a = 150; $b = 46
  $g.FillRectangle([System.Drawing.Brushes]::White, [int]($cx - $b), [int]($cy - $a), (2 * $b), (2 * $a))
  $g.FillRectangle([System.Drawing.Brushes]::White, [int]($cx - $a), [int]($cy - $b), (2 * $a), (2 * $b))
}
# roter Streifen als Trennung
$g.FillRectangle((New-Object System.Drawing.SolidBrush $red), ($photoX - 10), 0, 10, $H)

# Logo oben links auf weissem Feld
if (Test-Path $Logo) {
  $lg = [System.Drawing.Image]::FromFile($Logo)
  $lh = 56; $lw = [int]($lg.Width * $lh / $lg.Height)
  $g.FillRectangle([System.Drawing.Brushes]::White, 60, 50, ($lw + 24), ($lh + 20))
  $g.DrawImage($lg, 72, 60, $lw, $lh)
  $lg.Dispose()
}

$white = [System.Drawing.Brushes]::White
$soft  = New-Object System.Drawing.SolidBrush ([System.Drawing.Color]::FromArgb(205, 212, 226))
$fmt = New-Object System.Drawing.StringFormat
$fmt.Trimming = 'EllipsisWord'

$y = 180
if ($Kicker) {
  $fk = New-Object System.Drawing.Font 'Segoe UI', 24, ([System.Drawing.FontStyle]::Bold)
  $g.DrawString($Kicker.ToUpper(), $fk, (New-Object System.Drawing.SolidBrush ([System.Drawing.Color]::FromArgb(255, 120, 135))), 60, $y)
  $y += 50
}
# Titel: Schrift verkleinern, bis er in 3 Zeilen passt
$box = New-Object System.Drawing.RectangleF 60, $y, 680, 270
$size = 54
do {
  $ft = New-Object System.Drawing.Font 'Georgia', $size, ([System.Drawing.FontStyle]::Bold)
  $m = $g.MeasureString($Titel, $ft, 680)
  $size -= 2
} while ($m.Height -gt 230 -and $size -gt 28)
$g.DrawString($Titel, $ft, $white, $box, $fmt)
$y += [int]$m.Height + 18
if ($Zeile) {
  $fz = New-Object System.Drawing.Font 'Segoe UI', 24
  $g.DrawString($Zeile, $fz, $soft, (New-Object System.Drawing.RectangleF 60, $y, 680, 80), $fmt)
}
$ff = New-Object System.Drawing.Font 'Segoe UI', 20, ([System.Drawing.FontStyle]::Bold)
$g.DrawString("doris-valasek.ch", $ff, $soft, 60, 560)

$codec = [System.Drawing.Imaging.ImageCodecInfo]::GetImageEncoders() | Where-Object MimeType -eq 'image/jpeg'
$ep = New-Object System.Drawing.Imaging.EncoderParameters 1
$ep.Param[0] = New-Object System.Drawing.Imaging.EncoderParameter ([System.Drawing.Imaging.Encoder]::Quality), ([long]85)
$dir = Split-Path $Out; if ($dir -and -not (Test-Path $dir)) { New-Item -ItemType Directory -Force $dir | Out-Null }
$bmp.Save($Out, $codec, $ep)
$g.Dispose(); $bmp.Dispose()
"ok $Out"
