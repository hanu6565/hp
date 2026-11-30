$ErrorActionPreference='Stop'
Add-Type -AssemblyName System.Drawing
$root=if($env:GMHP_ROOT){$env:GMHP_ROOT}else{Split-Path $PSScriptRoot -Parent}
$assets=Join-Path $root 'public\assets'
$source=Join-Path $assets 'wordmark.png'
$logo=[System.Drawing.Bitmap]::new($source)
$bg=[System.Drawing.Color]::FromArgb(245,239,226)
function New-Canvas([int]$w,[int]$h){
 $b=[System.Drawing.Bitmap]::new($w,$h,[System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
 $g=[System.Drawing.Graphics]::FromImage($b)
 $g.Clear($bg)
 $g.CompositingQuality=[System.Drawing.Drawing2D.CompositingQuality]::HighQuality
 $g.InterpolationMode=[System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
 $g.PixelOffsetMode=[System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
 return @($b,$g)
}
$pair=New-Canvas 1200 630;$og=$pair[0];$g=$pair[1]
$w=600;$h=[int][Math]::Round($w*$logo.Height/$logo.Width)
$g.DrawImage($logo,[System.Drawing.Rectangle]::new(300,[int]((630-$h)/2),$w,$h))
$g.Dispose();$og.Save((Join-Path $assets 'geum-makchang-og-v30.png'),[System.Drawing.Imaging.ImageFormat]::Png);$og.Dispose()
# Use the original logo's first glyph rather than inventing a new brand symbol.
$crop=[System.Drawing.Rectangle]::new(2,31,60,52)
if($logo.Width -lt 62 -or $logo.Height -lt 83){throw 'Unexpected original logo dimensions'}
foreach($size in @(16,32,64,180)){
 $pair=New-Canvas $size $size;$b=$pair[0];$g=$pair[1]
 $padding=[Math]::Max(2,[int][Math]::Round($size*.11))
 $dw=$size-2*$padding;$dh=[int][Math]::Round($dw*$crop.Height/$crop.Width)
 $dest=[System.Drawing.Rectangle]::new($padding,[int](($size-$dh)/2),$dw,$dh)
 $g.DrawImage($logo,$dest,$crop,[System.Drawing.GraphicsUnit]::Pixel)
 $g.Dispose()
 $name=if($size -eq 180){'apple-touch-icon-v30.png'}else{"favicon-$size-v30.png"}
 $b.Save((Join-Path $assets $name),[System.Drawing.Imaging.ImageFormat]::Png)
 if($size -eq 180){$b.Save((Join-Path $root 'public\apple-touch-icon.png'),[System.Drawing.Imaging.ImageFormat]::Png)}
 $b.Dispose()
}
$logo.Dispose()
$frames=@();foreach($s in @(16,32,64)){$frames+=,@([int]$s,[System.IO.File]::ReadAllBytes((Join-Path $assets "favicon-$s-v30.png")))}
$ms=[System.IO.MemoryStream]::new();$writer=[System.IO.BinaryWriter]::new($ms)
$writer.Write([uint16]0);$writer.Write([uint16]1);$writer.Write([uint16]$frames.Count)
$offset=6+16*$frames.Count
foreach($f in $frames){$writer.Write([byte]$f[0]);$writer.Write([byte]$f[0]);$writer.Write([byte]0);$writer.Write([byte]0);$writer.Write([uint16]1);$writer.Write([uint16]32);$writer.Write([uint32]$f[1].Length);$writer.Write([uint32]$offset);$offset+=$f[1].Length}
foreach($f in $frames){$writer.Write([byte[]]$f[1])}
$writer.Flush();[System.IO.File]::WriteAllBytes((Join-Path $root 'public\favicon.ico'),$ms.ToArray());$writer.Dispose();$ms.Dispose()
Get-Item -LiteralPath (Join-Path $assets 'geum-makchang-og-v30.png'),(Join-Path $assets 'favicon-16-v30.png'),(Join-Path $assets 'favicon-32-v30.png'),(Join-Path $assets 'favicon-64-v30.png'),(Join-Path $assets 'apple-touch-icon-v30.png'),(Join-Path $root 'public\favicon.ico') | Select-Object Name,Length | ConvertTo-Json
