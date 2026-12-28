$ErrorActionPreference='Stop'
Set-Location $PSScriptRoot
Add-Type -AssemblyName System.Drawing
# Draw a native app icon at each pixel density.
$iconData = @()
foreach ($size in @(16,24,32,48,64,128,256,512)) {
 $b=[Drawing.Bitmap]::new($size,$size)
 $g=[Drawing.Graphics]::FromImage($b)
 $g.SmoothingMode='AntiAlias'
 $g.ScaleTransform(($size/256.0),($size/256.0))
 $r=[Drawing.Rectangle]::new(0,0,256,256)
 $paint=[Drawing.Drawing2D.LinearGradientBrush]::new($r,[Drawing.ColorTranslator]::FromHtml('#324C78'),[Drawing.ColorTranslator]::FromHtml('#81BAD3'),65)
 $path=[Drawing.Drawing2D.GraphicsPath]::new()
 $path.AddArc(0,0,100,100,180,90);$path.AddArc(156,0,100,100,270,90);$path.AddArc(156,156,100,100,0,90);$path.AddArc(0,156,100,100,90,90);$path.CloseFigure()
 $g.FillPath($paint,$path)
 $w=[Drawing.Brushes]::White
 $o=[Drawing.SolidBrush]::new([Drawing.ColorTranslator]::FromHtml('#FFAC65'))
 $g.FillPolygon($o,[Drawing.Point[]]@('84,74','187,49','187,81','84,106'))
 $g.FillRectangle($w,84,96,13,82);$g.FillRectangle($w,174,73,13,79)
 $g.FillEllipse($w,38,157,59,45);$g.FillEllipse($w,128,132,59,45)
 $g.FillPolygon($w,[Drawing.Point[]]@('55,47','60,67','77,73','60,78','55,98','50,78','33,73','50,67'))
 $g.FillPolygon($o,[Drawing.Point[]]@('198,162','205,183','223,190','205,196','198,219','191,196','173,190','191,183'))
 $m=[IO.MemoryStream]::new()
 $b.Save($m,[Drawing.Imaging.ImageFormat]::Png)
 if($size -eq 512){[IO.File]::WriteAllBytes("$PSScriptRoot/work/res/drawable-nodpi/icon.png",$m.ToArray())}
 else{$iconData+=,@($size,$m.ToArray())}
 $g.Dispose();$b.Dispose();$m.Dispose();$paint.Dispose();$o.Dispose();$path.Dispose()
}
$file=[IO.BinaryWriter]::new([IO.File]::Create("$PSScriptRoot/work/game.ico"))
$file.Write([uint16]0);$file.Write([uint16]1);$file.Write([uint16]$iconData.Count)
$pos=6+16*$iconData.Count
foreach($img in $iconData){
 $file.Write([byte]($img[0]%256));$file.Write([byte]($img[0]%256));$file.Write([uint16]0);$file.Write([uint16]1);$file.Write([uint16]32)
 $file.Write([int]$img[1].Length);$file.Write([int]$pos);$pos+=$img[1].Length
}
foreach($img in $iconData){$file.Write([byte[]]$img[1])};$file.Close()
