param([string]$Tag)
$ErrorActionPreference="Stop"
if($Tag -notmatch '^[a-z0-9]+$'){throw "Bad tag"}
$helper=Join-Path $HOME '.codex/plugins/cache/openai-curated-remote/audiogen/1.0.25/skills/generate-audio/scripts/save_track.py'
$metaPath="$PSScriptRoot/work/sound-in/$Tag.protected"
$secure=Get-Content -LiteralPath $metaPath | ConvertTo-SecureString
$items=[System.Net.NetworkCredential]::new("",$secure).Password | ConvertFrom-Json
$dest="$PSScriptRoot/work/audio/$Tag"
New-Item -ItemType Directory -Force -Path $dest | Out-Null
foreach($item in $items){
 if($item.name -notmatch '^(music|sound)-[\da-f.s-]+\.(wav|dat|latents)$'){throw 'Bad file name'}
 $path=Join-Path $dest $item.name
 if(!(Test-Path -LiteralPath $path)){
  $info=[System.Diagnostics.ProcessStartInfo]::new()
  $info.FileName=(Get-Command python -CommandType Application | Select-Object -First 1).Source
  $info.Arguments='-I "'+$helper+'"'
  $info.WorkingDirectory=$dest
  $info.CreateNoWindow=$true
  $info.UseShellExecute=$false
  $info.RedirectStandardInput=$true
  $info.RedirectStandardError=$true
  $info.RedirectStandardOutput=$true
  $p=[System.Diagnostics.Process]::Start($info)
  $p.StandardInput.WriteLine(($item|ConvertTo-Json -Depth 8 -Compress))
  $p.StandardInput.Close()
  $p.WaitForExit()
  if($p.ExitCode){throw "Sound save failed $Tag"}
 }
 if((Get-Item -LiteralPath $path).Length -ne $item.size){throw 'Wrong size'}
 Write-Output "$Tag $($item.mimeType) $($item.size)"
}
Remove-Item -LiteralPath $metaPath
