$ErrorActionPreference="Stop"
Set-Location $PSScriptRoot
New-Item -ItemType Directory -Path '../发行版/有声版-v1.5.1' -Force | Out-Null
node prepare-voice.cjs
if($LASTEXITCODE){throw '资源打包失败'}
& ./icons.ps1
$cs="$env:SystemRoot/Microsoft.NET/Framework64/v4.0.30319/csc.exe"
$cmdArgs=@('/nologo','/target:winexe','/platform:x64','/optimize+','/codepage:65001','/win32icon:work/game.ico','/out:../发行版/有声版-v1.5.1/恋与BUAA-v1.5.1.exe','/r:System.Drawing.dll','/r:System.Windows.Forms.dll','/r:System.Core.dll','/resource:cache/runtimes/win-x64/native/WebView2Loader.dll,WebView2Loader.dll','/resource:cache/LICENSE.txt,WebView2-LICENSE.txt')
foreach($dll in @('Microsoft.Web.WebView2.WinForms.dll','Microsoft.Web.WebView2.Core.dll')){
 $cmdArgs+="/r:cache/lib/net462/$dll"
 $cmdArgs+="/resource:cache/lib/net462/$dll,$dll"
}
Get-ChildItem work/voiced -File | ForEach-Object { $cmdArgs+="/resource:work/voiced/$($_.Name),game.$($_.Name)" }
$src=Join-Path $PSScriptRoot 'voice\Windows.cs'
& $cs @cmdArgs $src
if($LASTEXITCODE){throw 'Windows 编译失败'}
$exe=(Resolve-Path '../发行版/有声版-v1.5.1/恋与BUAA-v1.5.1.exe').Path
if([Reflection.AssemblyName]::GetAssemblyName($exe).Version.ToString() -ne '1.5.1.0'){throw '版本校验失败'}
Copy-Item cache/LICENSE.txt '../发行版/有声版-v1.5.1/WebView2-LICENSE.txt'
Get-Item '../发行版/有声版-v1.5.1/恋与BUAA-v1.5.1.exe' | Select-Object Name,Length
