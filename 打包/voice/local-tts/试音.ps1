param(
 [ValidateSet('jack','zhou','both')][string]$Role='both',
 [string]$Text,
 [ValidateSet('kokoro','qwen')][string]$Engine='kokoro'
)
$ErrorActionPreference='Stop'
$root=(Resolve-Path "$PSScriptRoot/../../work/voice15").Path
$oldpath=$env:PYTHONPATH
$oldutf=$env:PYTHONUTF8
try {
 $env:PYTHONUTF8='1'
 if($Engine -eq 'kokoro'){
   $python=(Get-Command pdftoppm).Source.Split('dependencies')[0]+'dependencies/python/python.exe'
   $env:PYTHONPATH="$root/lib"
 }else{
   $python="$root/qenv/Scripts/python.exe"
   $env:PYTHONPATH=''
 }
 $voiceArgs=@('-X','utf8',"$PSScriptRoot/local_voice.py",$Engine)
 if($Role -ne 'both'){
   if(-not $Text){$Text=Read-Host '输入一条中文台词'}
   if(-not $Text.Trim()){throw '没有输入台词'}
   $voiceArgs+=@('--test',$Role,'--text',$Text)
 }elseif($Text){throw '使用自定义台词时请指定 -Role jack 或 -Role zhou'}
 & $python @voiceArgs
 if($LASTEXITCODE){throw '本地合成失败'}
 Get-ChildItem -LiteralPath "$PSScriptRoot/../../../发行版/固定声线试听" -Recurse -Filter '*.wav'|Select-Object -ExpandProperty FullName
}finally{
 $env:PYTHONPATH=$oldpath
 $env:PYTHONUTF8=$oldutf
}
