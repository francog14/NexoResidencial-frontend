# Regenera los íconos PNG a partir de los dos polígonos de la marca.
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing
foreach ($size in 192,512) {
    $bitmap = [Drawing.Bitmap]::new($size,$size)
    $g = [Drawing.Graphics]::FromImage($bitmap)
    $mint = [Drawing.SolidBrush]::new([Drawing.ColorTranslator]::FromHtml('#84ebcd'))
    try {
        $g.SmoothingMode = 'AntiAlias'
        $g.Clear([Drawing.ColorTranslator]::FromHtml('#07675e'))
        $g.ScaleTransform($size/64,$size/64)
        [Drawing.Point[]]$left = @('14,49','14,21','30,13','30,49','24,49','24,23','20,25','20,49') | ForEach-Object {
            $xy = $_.Split(',')
            [Drawing.Point]::new([int]$xy[0],[int]$xy[1])
        }
        [Drawing.Point[]]$right = @('34,49','34,23','50,31','50,49','44,49','44,35','40,33','40,49') | ForEach-Object {
            $xy = $_.Split(',')
            [Drawing.Point]::new([int]$xy[0],[int]$xy[1])
        }
        $g.FillPolygon([Drawing.Brushes]::White,$left)
        $g.FillPolygon($mint,$right)
        $bitmap.Save((Join-Path $PSScriptRoot "../public/nexo-$size.png"),[Drawing.Imaging.ImageFormat]::Png)
    } finally {
        $mint.Dispose()
        $g.Dispose()
        $bitmap.Dispose()
    }
}
