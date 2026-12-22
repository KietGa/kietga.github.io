# Makes the small cover images in img/thumb from the first image of each game.
# Only makes missing ones. Add -Force to remake them all.
# Run from the project folder:  powershell -ExecutionPolicy Bypass -File tools\make-thumbs.ps1
param([switch]$Force)
$ErrorActionPreference = "Stop"

Add-Type -AssemblyName System.Drawing
$root = Split-Path $PSScriptRoot -Parent
$outDir = Join-Path $root 'img\thumb'
New-Item -ItemType Directory -Force $outDir | Out-Null

# Let Node read games.js so there is only one place that knows its format.
$script = "const w={};new Function('window',require('fs').readFileSync(process.argv[1],'utf8'))(w);for(const g of w.KIGA_GAMES)console.log(g.id+'|'+g.images[0])"
$lines = & node -e $script (Join-Path $root 'data\games.js')

$codec = [System.Drawing.Imaging.ImageCodecInfo]::GetImageEncoders() | Where-Object { $_.MimeType -eq 'image/jpeg' }
$quality = New-Object System.Drawing.Imaging.EncoderParameters 1
$quality.Param[0] = New-Object System.Drawing.Imaging.EncoderParameter ([System.Drawing.Imaging.Encoder]::Quality, [long]82)

$made = 0
foreach ($line in $lines) {
    $id, $source = $line -split '\|', 2
    $target = Join-Path $outDir "$id.jpg"
    if ((Test-Path -LiteralPath $target) -and -not $Force) { continue }

    $image = [System.Drawing.Image]::FromFile((Join-Path $root $source))
    $scale = [Math]::Min(1.0, 640.0 / [Math]::Max($image.Width, $image.Height))
    $width = [int]($image.Width * $scale)
    $height = [int]($image.Height * $scale)
    $small = New-Object System.Drawing.Bitmap $width, $height
    $canvas = [System.Drawing.Graphics]::FromImage($small)
    $canvas.Clear([System.Drawing.Color]::FromArgb(27, 27, 32))
    $canvas.InterpolationMode = 'HighQualityBicubic'
    $canvas.PixelOffsetMode = 'HighQuality'
    $canvas.DrawImage($image, 0, 0, $width, $height)
    $small.Save($target, $codec, $quality)
    $canvas.Dispose(); $small.Dispose(); $image.Dispose()
    $made++
}
Write-Output "$made covers made in img\thumb"
