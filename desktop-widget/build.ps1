# Builds dist\NoorpathPlayer.exe (one file: Python, pywebview, the page, fonts and surah list)
# and copies it to public\downloads\ for the website.
#   pip install pywebview pyinstaller
#   powershell -File desktop-widget\build.ps1
$ErrorActionPreference = "Stop"
$here = $PSScriptRoot
$root = Split-Path $here

# The site's icon as a Windows .ico (one 256 px PNG frame; Windows scales it down).
Add-Type -AssemblyName System.Drawing
$icon = Join-Path $here "build\noorpath.ico"
New-Item -ItemType Directory -Force (Split-Path $icon) | Out-Null
$source = [System.Drawing.Image]::FromFile((Join-Path $root "public\icons\noorpath-512.png"))
$bitmap = New-Object System.Drawing.Bitmap 256, 256
$graphics = [System.Drawing.Graphics]::FromImage($bitmap)
$graphics.InterpolationMode = "HighQualityBicubic"
$graphics.DrawImage($source, 0, 0, 256, 256)
$graphics.Dispose(); $source.Dispose()
$stream = New-Object System.IO.MemoryStream
$bitmap.Save($stream, [System.Drawing.Imaging.ImageFormat]::Png); $bitmap.Dispose()
$png = $stream.ToArray()
$writer = New-Object System.IO.BinaryWriter ([System.IO.File]::Create($icon))
$writer.Write([uint16]0); $writer.Write([uint16]1); $writer.Write([uint16]1)
$writer.Write([byte]0); $writer.Write([byte]0); $writer.Write([byte]0); $writer.Write([byte]0)
$writer.Write([uint16]1); $writer.Write([uint16]32); $writer.Write([uint32]$png.Length); $writer.Write([uint32]22)
$writer.Write($png); $writer.Close()

Push-Location $here
try {
  python -m PyInstaller --noconfirm --clean --onefile --windowed --name NoorpathPlayer --icon $icon `
    --distpath dist --workpath build\pyinstaller --specpath build `
    --add-data "$here\widget.html;." --add-data "$here\chapters.json;." --add-data "$here\fonts;fonts" `
    noorpath_widget.pyw
  if ($LASTEXITCODE) { throw "PyInstaller failed" }
} finally { Pop-Location }

$downloads = Join-Path $root "public\downloads"
New-Item -ItemType Directory -Force $downloads | Out-Null
Copy-Item (Join-Path $here "dist\NoorpathPlayer.exe") $downloads -Force
Get-Item (Join-Path $downloads "NoorpathPlayer.exe") | Select-Object FullName, @{ n = "MB"; e = { [math]::Round($_.Length / 1MB, 1) } }
