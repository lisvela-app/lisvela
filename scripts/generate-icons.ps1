Add-Type -AssemblyName System.Drawing
$brand = Join-Path $PSScriptRoot '..\public\brand'
function New-LisvelaIcon([int]$size, [string]$name, [bool]$maskable) {
  $bitmap = [Drawing.Bitmap]::new($size, $size)
  $graphics = [Drawing.Graphics]::FromImage($bitmap)
  $graphics.SmoothingMode = [Drawing.Drawing2D.SmoothingMode]::AntiAlias
  $graphics.ScaleTransform($size / 180.0, $size / 180.0)
  $brush = [Drawing.SolidBrush]::new([Drawing.ColorTranslator]::FromHtml('#10756e'))
  $pen = [Drawing.Pen]::new([Drawing.Color]::White, 14)
  $pen.StartCap = [Drawing.Drawing2D.LineCap]::Round
  $pen.EndCap = [Drawing.Drawing2D.LineCap]::Round
  $pen.LineJoin = [Drawing.Drawing2D.LineJoin]::Round
  if ($maskable) {
    $graphics.FillRectangle($brush, 0, 0, 180, 180)
    $graphics.TranslateTransform(25, 25)
    $graphics.ScaleTransform(0.72, 0.72)
  } else {
    $path = [Drawing.Drawing2D.GraphicsPath]::new()
    $path.AddArc(0, 0, 82, 82, 180, 90)
    $path.AddArc(98, 0, 82, 82, 270, 90)
    $path.AddArc(98, 98, 82, 82, 0, 90)
    $path.AddArc(0, 98, 82, 82, 90, 90)
    $path.CloseFigure()
    $graphics.FillPath($brush, $path)
    $path.Dispose()
  }
  $graphics.DrawLine($pen, 42, 53, 114, 53)
  $graphics.DrawLine($pen, 42, 90, 136, 90)
  $graphics.DrawLines($pen, [Drawing.Point[]]@([Drawing.Point]::new(111,67),[Drawing.Point]::new(136,90),[Drawing.Point]::new(111,113)))
  $graphics.DrawLine($pen, 42, 126, 86, 126)
  $bitmap.Save((Join-Path $brand $name), [Drawing.Imaging.ImageFormat]::Png)
  $pen.Dispose(); $brush.Dispose(); $graphics.Dispose(); $bitmap.Dispose()
}
New-LisvelaIcon 192 'icon-192.png' $false
New-LisvelaIcon 512 'icon-512.png' $false
New-LisvelaIcon 512 'maskable-512.png' $true